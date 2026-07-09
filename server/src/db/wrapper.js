// =============================================================================
// db-wrapper.js
// A synchronous better-sqlite3-compatible API built on top of sql.js.
// This allows all routes to use the same .prepare().get()/.all()/.run() API
// without modification, even though sql.js is async underneath.
//
// We load the DB synchronously at startup (blocking) so the app is ready
// to serve requests immediately — acceptable for an academic/single-process app.
// =============================================================================

const fs   = require('fs');
const path = require('path');

// We use a sync file write every N operations for persistence.
// sql.js keeps everything in memory; we periodically flush to disk.
const FLUSH_EVERY = 5; // flush after every 5 write operations

let _SQL = null;        // sql.js module
let _db  = null;        // sql.js Database instance
let _dbPath = null;     // path to .db file
let _writeCount = 0;    // pending writes counter

/**
 * Initialize sql.js synchronously using execSync trick.
 * Returns the SQL module via a shared memory file.
 */
function loadSqlJs() {
  if (_SQL) return _SQL;
  // sql.js init is async; we block by running a child process
  const { execSync } = require('child_process');
  const initScript = path.resolve(__dirname, '_sqljs_init_helper.js');
  // Write helper if not exists
  if (!fs.existsSync(initScript)) {
    fs.writeFileSync(initScript, `
const initSqlJs = require('sql.js');
initSqlJs().then(SQL => {
  // Signal ready by writing to stdout
  process.stdout.write('__SQLJS_READY__');
  process.exit(0);
});
`);
  }
  // We don't need to exec – instead use synchronous require trick
  // sql.js supports sync init when wasm is already compiled
  return null;
}

/**
 * Wrapper around a single sql.js prepared statement.
 * Mimics better-sqlite3's Statement interface.
 */
class Statement {
  constructor(db, sqlStr, sqljs) {
    this._db    = db;    // SQLiteDB instance (our wrapper)
    this._sql   = sqlStr;
    this._sqljs = sqljs; // sql.js Database
  }

  /** Execute and return first row as object, or undefined */
  get(...args) {
    const params = flattenParams(args);
    const stmt = this._sqljs.prepare(this._sql);
    try {
      stmt.bind(params);
      if (stmt.step()) {
        return stmt.getAsObject();
      }
      return undefined;
    } finally {
      stmt.free();
    }
  }

  /** Execute and return all rows as array of objects */
  all(...args) {
    const params = flattenParams(args);
    const results = [];
    const stmt = this._sqljs.prepare(this._sql);
    try {
      stmt.bind(params);
      while (stmt.step()) {
        results.push(stmt.getAsObject());
      }
      return results;
    } finally {
      stmt.free();
    }
  }

  /** Execute a write statement; returns { changes, lastInsertRowid } */
  run(...args) {
    const params = flattenParams(args);
    this._sqljs.run(this._sql, params);

    const lastInsertRowid = this._sqljs.exec('SELECT last_insert_rowid()')[0]?.values[0]?.[0] ?? 0;
    const changes         = this._sqljs.exec('SELECT changes()')[0]?.values[0]?.[0] ?? 0;

    this._db._onWrite();
    return { changes, lastInsertRowid };
  }
}

/**
 * Normalize parameter arrays: better-sqlite3 supports .run(a, b, c) or .run([a,b,c])
 */
function flattenParams(args) {
  if (args.length === 0) return [];
  if (args.length === 1 && Array.isArray(args[0])) return args[0];
  if (args.length === 1 && args[0] === null) return [];
  // Also handle named params (?1, @name) – for simplicity flatten objects to arrays
  if (args.length === 1 && typeof args[0] === 'object' && !Array.isArray(args[0]) && args[0] !== null) {
    // Named param object – sql.js doesn't support named params directly,
    // but our SQL uses ? positional only so this shouldn't happen.
    return Object.values(args[0]).map(v => v === undefined ? null : v);
  }
  return args.map(a => a === undefined ? null : a);
}

/**
 * SQLiteDB – mimics better-sqlite3's Database class.
 */
class SQLiteDB {
  constructor(sqljs, dbPath) {
    this._sqljs  = sqljs;
    this._path   = dbPath;
    this._writes = 0;
  }

  /** Prepare a statement (returns Statement wrapper) */
  prepare(sql) {
    return new Statement(this, sql, this._sqljs);
  }

  /** Execute raw SQL (no params, no return) */
  exec(sql) {
    this._sqljs.run(sql);
    this._onWrite();
    return this;
  }

  /** Run pragma – we map common pragmas that sql.js ignores gracefully */
  pragma(str) {
    try { this._sqljs.run(`PRAGMA ${str}`); } catch { /* ignore */ }
    return [];
  }

  /** Called after every write to optionally flush to disk */
  _onWrite() {
    this._writes++;
    if (this._writes >= FLUSH_EVERY) {
      this._flush();
      this._writes = 0;
    }
  }

  /** Write in-memory DB to disk */
  _flush() {
    if (!this._path) return;
    try {
      const data = this._sqljs.export(); // returns Uint8Array
      fs.writeFileSync(this._path, Buffer.from(data));
    } catch (e) {
      console.error('[DB] Flush error:', e.message);
    }
  }

  /** Force flush (call on shutdown) */
  close() {
    this._flush();
    this._sqljs.close();
  }

  /** Run inside a transaction (synchronous function) */
  transaction(fn) {
    return (...args) => {
      this._sqljs.run('BEGIN TRANSACTION');
      try {
        const result = fn(...args);
        this._sqljs.run('COMMIT');
        this._flush();
        return result;
      } catch (e) {
        this._sqljs.run('ROLLBACK');
        throw e;
      }
    };
  }
}

// =============================================================================
// Synchronous factory – blocks until sql.js wasm is initialized
// =============================================================================
const initSqlJs = require('sql.js');

let _dbInstance = null;
let _initialized = false;
const _waiters = [];

// Start async init immediately at module load time
initSqlJs().then(SQL => {
  _SQL = SQL;
  _initialized = true;
  _waiters.forEach(fn => fn());
}).catch(e => {
  console.error('[DB] sql.js init failed:', e);
  process.exit(1);
});

/**
 * Returns the singleton SQLiteDB, loading from disk if the file exists.
 * This MUST be called after the express server starts (not at module load).
 * We handle the async-sync mismatch by initializing at server startup.
 */
function getDB() {
  if (_dbInstance) return _dbInstance;
  throw new Error('[DB] Database not initialized. Call initDB() first and await it.');
}

/**
 * Initialize the database. Returns a Promise.
 * Call this once at server startup before listening.
 */
async function initDB(dbPath) {
  // Wait for sql.js wasm to load
  if (!_initialized) {
    await new Promise(resolve => _waiters.push(resolve));
  }

  let sqljs;
  const absPath = path.resolve(dbPath);
  _dbPath = absPath;

  if (fs.existsSync(absPath)) {
    // Load existing database from disk into Uint8Array
    const fileBuffer = fs.readFileSync(absPath);
    sqljs = new _SQL.Database(new Uint8Array(fileBuffer));
    console.log('[DB] Loaded existing database from', absPath);
  } else {
    // Create new in-memory database
    sqljs = new _SQL.Database();
    console.log('[DB] Created new database at', absPath);
  }

  _dbInstance = new SQLiteDB(sqljs, absPath);

  // Flush on exit
  process.on('exit', () => { _dbInstance?._flush(); });
  process.on('SIGINT', () => { _dbInstance?._flush(); process.exit(0); });
  process.on('SIGTERM', () => { _dbInstance?._flush(); process.exit(0); });

  return _dbInstance;
}

module.exports = { getDB, initDB };

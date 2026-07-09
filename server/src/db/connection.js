// =============================================================================
// DATABASE CONNECTION – Uses sql.js wrapper (better-sqlite3 compatible API)
// =============================================================================
const { getDB, initDB } = require('./wrapper');

module.exports = { getDB, initDB };

// =============================================================================
// SERVER.JS – Express application entry point
// =============================================================================
const express = require('express');
const cors    = require('cors');
const path    = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { initDB } = require('./db/connection');

// Route modules
const authRoutes         = require('./routes/auth');
const userRoutes         = require('./routes/users');
const courseRoutes       = require('./routes/courses');
const enrollmentRoutes   = require('./routes/enrollments');
const progressRoutes     = require('./routes/progress');
const liveSessionRoutes  = require('./routes/liveSessions');
const discussionRoutes   = require('./routes/discussions');
const notificationRoutes = require('./routes/notifications');
const paymentRoutes      = require('./routes/payments');
const adminRoutes        = require('./routes/admin');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app  = express();
const PORT = process.env.PORT || 5000;
const DB_PATH = path.resolve(__dirname, '../', process.env.DB_PATH || 'edulearn.db');

// =============================================================================
// MIDDLEWARE
// =============================================================================
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV === 'development') {
  app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// =============================================================================
// ROUTES
// =============================================================================
app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.use('/api/auth',          authRoutes);
app.use('/api/users',         userRoutes);
app.use('/api/courses',       courseRoutes);
app.use('/api',               enrollmentRoutes);
app.use('/api/progress',      progressRoutes);
app.use('/api/live-sessions', liveSessionRoutes);
app.use('/api/discussions',   discussionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/payments',      paymentRoutes);
app.use('/api/admin',         adminRoutes);

app.use(notFound);
app.use(errorHandler);

// =============================================================================
// STARTUP – init DB first, then listen
// =============================================================================
async function start() {
  try {
    await initDB(DB_PATH);
    console.log('✅ Database initialized');

    // Run schema + seed
    const { runMigrations } = require('./db/migrate');
    runMigrations();

    app.listen(PORT, () => {
      console.log(`🚀 EduLearn API running on http://localhost:${PORT}`);
      console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`   CORS origin: ${process.env.CORS_ORIGIN}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

start();

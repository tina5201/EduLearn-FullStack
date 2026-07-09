// =============================================================================
// LIVE SESSIONS ROUTES
// GET    /api/live-sessions         – list all sessions
// GET    /api/live-sessions/upcoming – upcoming sessions
// GET    /api/live-sessions/:id      – single session
// POST   /api/live-sessions          – create (instructor/admin)
// PUT    /api/live-sessions/:id      – update (owner/admin)
// DELETE /api/live-sessions/:id      – delete (owner/admin)
// POST   /api/live-sessions/:id/join – join session (student)
// =============================================================================
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../db/connection');
const { authenticate, requireRole, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// ─── GET /api/live-sessions ────────────────────────────────────────────────────
router.get('/', optionalAuth, (req, res, next) => {
  try {
    const db = getDB();
    let sql = `
      SELECT ls.*, c.title AS course_title, u.name AS instructor_name
      FROM live_sessions ls
      JOIN courses c ON c.id = ls.course_id
      JOIN users u ON u.id = ls.instructor_id
    `;
    const params = [];

    // Instructors see only their own sessions
    if (req.user?.role === 'instructor') {
      sql += ' WHERE ls.instructor_id = ?';
      params.push(req.user.id);
    }
    sql += ' ORDER BY ls.scheduled_at ASC';

    const sessions = db.prepare(sql).all(...params).map(s => ({
      ...s, courseId: s.course_id, instructorId: s.instructor_id,
      scheduledAt: s.scheduled_at, meetingLink: s.meeting_link,
      courseTitle: s.course_title, instructorName: s.instructor_name,
    }));

    res.json(sessions);
  } catch (err) { next(err); }
});

// ─── GET /api/live-sessions/upcoming ──────────────────────────────────────────
router.get('/upcoming', optionalAuth, (req, res, next) => {
  try {
    const db = getDB();
    const sessions = db.prepare(`
      SELECT ls.*, c.title AS course_title, u.name AS instructor_name
      FROM live_sessions ls
      JOIN courses c ON c.id = ls.course_id
      JOIN users u ON u.id = ls.instructor_id
      WHERE ls.status = 'scheduled' AND ls.scheduled_at > datetime('now')
      ORDER BY ls.scheduled_at ASC
      LIMIT 20
    `).all().map(s => ({
      ...s, courseId: s.course_id, instructorId: s.instructor_id,
      scheduledAt: s.scheduled_at, meetingLink: s.meeting_link,
      courseTitle: s.course_title, instructorName: s.instructor_name,
    }));
    res.json(sessions);
  } catch (err) { next(err); }
});

// ─── GET /api/live-sessions/:id ───────────────────────────────────────────────
router.get('/:id', (req, res, next) => {
  try {
    const db = getDB();
    const s = db.prepare(`
      SELECT ls.*, c.title AS course_title, u.name AS instructor_name
      FROM live_sessions ls
      JOIN courses c ON c.id = ls.course_id
      JOIN users u ON u.id = ls.instructor_id
      WHERE ls.id = ?
    `).get(req.params.id);
    if (!s) return res.status(404).json({ error: 'Session not found' });
    res.json({
      ...s, courseId: s.course_id, instructorId: s.instructor_id,
      scheduledAt: s.scheduled_at, meetingLink: s.meeting_link,
      courseTitle: s.course_title, instructorName: s.instructor_name,
    });
  } catch (err) { next(err); }
});

// ─── POST /api/live-sessions ──────────────────────────────────────────────────
router.post('/', authenticate, requireRole('instructor', 'admin'), (req, res, next) => {
  try {
    const { courseId, title, description, scheduledAt, duration, meetingLink, status } = req.body;
    if (!courseId)    return res.status(400).json({ error: 'courseId is required' });
    if (!title?.trim()) return res.status(400).json({ error: 'Title is required' });
    if (!scheduledAt) return res.status(400).json({ error: 'scheduledAt is required' });

    const db = getDB();
    const id = uuidv4();
    const instructorId = req.user.id;

    db.prepare(`
      INSERT INTO live_sessions (id, course_id, instructor_id, title, description, scheduled_at, duration, meeting_link, status)
      VALUES (?,?,?,?,?,?,?,?,?)
    `).run(id, courseId, instructorId, title.trim(), description || '', scheduledAt, duration || 60, meetingLink || '', status || 'scheduled');

    // Notify enrolled students
    const students = db.prepare('SELECT user_id FROM enrollments WHERE course_id = ?').all(courseId);
    students.forEach(s => {
      db.prepare('INSERT INTO notifications (id, user_id, type, title, message, link) VALUES (?,?,?,?,?,?)')
        .run(uuidv4(), s.user_id, 'session', `New Live Session: ${title}`,
          `A new live session has been scheduled. Join on ${new Date(scheduledAt).toLocaleString()}.`, '/live-sessions');
    });

    const session = db.prepare('SELECT * FROM live_sessions WHERE id = ?').get(id);
    res.status(201).json({
      ...session, courseId: session.course_id, instructorId: session.instructor_id,
      scheduledAt: session.scheduled_at, meetingLink: session.meeting_link,
    });
  } catch (err) { next(err); }
});

// ─── PUT /api/live-sessions/:id ───────────────────────────────────────────────
router.put('/:id', authenticate, requireRole('instructor', 'admin'), (req, res, next) => {
  try {
    const db = getDB();
    const session = db.prepare('SELECT * FROM live_sessions WHERE id = ?').get(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    if (req.user.role === 'instructor' && session.instructor_id !== req.user.id) {
      return res.status(403).json({ error: 'Not your session' });
    }

    const { title, description, scheduledAt, duration, meetingLink, status } = req.body;
    db.prepare(`
      UPDATE live_sessions SET
        title        = COALESCE(?, title),
        description  = COALESCE(?, description),
        scheduled_at = COALESCE(?, scheduled_at),
        duration     = COALESCE(?, duration),
        meeting_link = COALESCE(?, meeting_link),
        status       = COALESCE(?, status)
      WHERE id = ?
    `).run(title || null, description ?? null, scheduledAt || null, duration || null, meetingLink || null, status || null, req.params.id);

    const updated = db.prepare('SELECT * FROM live_sessions WHERE id = ?').get(req.params.id);
    res.json({
      ...updated, courseId: updated.course_id, instructorId: updated.instructor_id,
      scheduledAt: updated.scheduled_at, meetingLink: updated.meeting_link,
    });
  } catch (err) { next(err); }
});

// ─── DELETE /api/live-sessions/:id ────────────────────────────────────────────
router.delete('/:id', authenticate, requireRole('instructor', 'admin'), (req, res, next) => {
  try {
    const db = getDB();
    const session = db.prepare('SELECT * FROM live_sessions WHERE id = ?').get(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    if (req.user.role === 'instructor' && session.instructor_id !== req.user.id) {
      return res.status(403).json({ error: 'Not your session' });
    }

    db.prepare('DELETE FROM live_sessions WHERE id = ?').run(req.params.id);
    res.json({ message: 'Session deleted' });
  } catch (err) { next(err); }
});

// ─── POST /api/live-sessions/:id/join ─────────────────────────────────────────
router.post('/:id/join', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const session = db.prepare('SELECT * FROM live_sessions WHERE id = ?').get(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    if (session.status === 'cancelled') return res.status(400).json({ error: 'Session is cancelled' });

    res.json({ meetingLink: session.meeting_link, message: 'Joining session...' });
  } catch (err) { next(err); }
});

module.exports = router;

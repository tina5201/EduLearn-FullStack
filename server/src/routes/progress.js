// =============================================================================
// PROGRESS ROUTES
// GET  /api/progress/:courseId      – get progress for current user in a course
// POST /api/progress/:courseId/complete/:lessonId – mark lesson complete
// GET  /api/progress/all            – all progress for current user
// =============================================================================
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../db/connection');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Helper: calculate progress percentage for a user/course
function getProgressPercent(db, userId, courseId) {
  const total = db.prepare('SELECT COUNT(*) AS c FROM lessons WHERE course_id = ?').get(courseId)?.c || 0;
  if (!total) return 0;
  const done  = db.prepare('SELECT COUNT(*) AS c FROM lesson_progress WHERE user_id = ? AND course_id = ? AND is_completed = 1').get(userId, courseId)?.c || 0;
  return Math.round((done / total) * 100);
}

// ─── GET /api/progress/all ────────────────────────────────────────────────────
router.get('/all', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const enrollments = db.prepare(
      "SELECT course_id FROM enrollments WHERE user_id = ? AND status = 'active'"
    ).all(req.user.id);

    const result = enrollments.map(e => ({
      courseId: e.course_id,
      percent: getProgressPercent(db, req.user.id, e.course_id),
      completedLessons: db.prepare(
        'SELECT COUNT(*) AS c FROM lesson_progress WHERE user_id = ? AND course_id = ? AND is_completed = 1'
      ).get(req.user.id, e.course_id)?.c || 0,
    }));

    res.json(result);
  } catch (err) { next(err); }
});

// ─── GET /api/progress/:courseId ──────────────────────────────────────────────
router.get('/:courseId', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const { courseId } = req.params;

    const completedLessons = db.prepare(
      'SELECT lesson_id, completed_at FROM lesson_progress WHERE user_id = ? AND course_id = ? AND is_completed = 1'
    ).all(req.user.id, courseId);

    const total = db.prepare('SELECT COUNT(*) AS c FROM lessons WHERE course_id = ?').get(courseId)?.c || 0;
    const percent = total ? Math.round((completedLessons.length / total) * 100) : 0;

    res.json({
      courseId,
      percent,
      completedLessons: completedLessons.map(l => ({ lessonId: l.lesson_id, completedAt: l.completed_at })),
      totalLessons: total,
      completedCount: completedLessons.length,
    });
  } catch (err) { next(err); }
});

// ─── POST /api/progress/:courseId/complete/:lessonId ──────────────────────────
router.post('/:courseId/complete/:lessonId', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const { courseId, lessonId } = req.params;

    // Ensure student is enrolled
    const enrolled = db.prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?').get(req.user.id, courseId);
    if (!enrolled) return res.status(403).json({ error: 'Not enrolled in this course' });

    // Upsert progress
    const existing = db.prepare('SELECT id FROM lesson_progress WHERE user_id = ? AND lesson_id = ?').get(req.user.id, lessonId);

    if (existing) {
      db.prepare("UPDATE lesson_progress SET is_completed = 1, completed_at = datetime('now') WHERE id = ?").run(existing.id);
    } else {
      db.prepare("INSERT INTO lesson_progress (id, user_id, course_id, lesson_id, is_completed, completed_at) VALUES (?,?,?,?,1,datetime('now'))")
        .run(uuidv4(), req.user.id, courseId, lessonId);
    }

    const percent = getProgressPercent(db, req.user.id, courseId);

    // Auto-complete enrollment if 100%
    if (percent === 100) {
      db.prepare("UPDATE enrollments SET status = 'completed' WHERE user_id = ? AND course_id = ?").run(req.user.id, courseId);
      // Completion notification
      const course = db.prepare('SELECT title FROM courses WHERE id = ?').get(courseId);
      db.prepare('INSERT INTO notifications (id, user_id, type, title, message, link) VALUES (?,?,?,?,?,?)')
        .run(uuidv4(), req.user.id, 'course', '🎉 Course Completed!',
          `Congratulations! You have completed "${course?.title}".`, `/courses/${courseId}`);
    }

    res.json({ lessonId, completed: true, courseProgress: percent });
  } catch (err) { next(err); }
});

module.exports = router;

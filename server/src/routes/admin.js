// =============================================================================
// ADMIN ROUTES
// GET /api/admin/stats   – dashboard stats
// =============================================================================
const express = require('express');
const { getDB } = require('../db/connection');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/stats', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const db = getDB();

    const totalUsers       = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
    const totalCourses     = db.prepare('SELECT COUNT(*) AS c FROM courses').get().c;
    const totalEnrollments = db.prepare('SELECT COUNT(*) AS c FROM enrollments').get().c;
    const totalRevenue     = db.prepare("SELECT COALESCE(SUM(amount),0) AS r FROM payments WHERE status='completed'").get().r;
    const activeStudents   = db.prepare("SELECT COUNT(DISTINCT user_id) AS c FROM enrollments WHERE status='active'").get().c;
    const liveSessions     = db.prepare("SELECT COUNT(*) AS c FROM live_sessions WHERE status='scheduled'").get().c;

    // New users this month
    const newUsersThisMonth = db.prepare(
      "SELECT COUNT(*) AS c FROM users WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')"
    ).get().c;

    // Recent enrollments
    const recentEnrollments = db.prepare(`
      SELECT e.enrolled_at, u.name AS user_name, c.title AS course_title
      FROM enrollments e
      JOIN users u ON u.id = e.user_id
      JOIN courses c ON c.id = e.course_id
      ORDER BY e.enrolled_at DESC LIMIT 5
    `).all();

    // Top courses by enrollment
    const topCourses = db.prepare(`
      SELECT c.id, c.title, COUNT(e.id) AS enrollments, c.price
      FROM courses c
      LEFT JOIN enrollments e ON e.course_id = c.id
      GROUP BY c.id ORDER BY enrollments DESC LIMIT 5
    `).all();

    res.json({
      totalUsers, totalCourses, totalEnrollments, totalRevenue,
      activeStudents, liveSessions, newUsersThisMonth,
      recentEnrollments, topCourses,
    });
  } catch (err) { next(err); }
});

// Instructor stats
router.get('/instructor-stats', authenticate, requireRole('instructor', 'admin'), (req, res, next) => {
  try {
    const db = getDB();
    const instructorId = req.user.id;

    const totalCourses   = db.prepare('SELECT COUNT(*) AS c FROM courses WHERE instructor_id = ?').get(instructorId).c;
    const totalStudents  = db.prepare(`
      SELECT COUNT(DISTINCT e.user_id) AS c FROM enrollments e
      JOIN courses c ON c.id = e.course_id WHERE c.instructor_id = ?
    `).get(instructorId).c;
    const totalRevenue   = db.prepare(`
      SELECT COALESCE(SUM(p.amount),0) AS r FROM payments p
      JOIN courses c ON c.id = p.course_id WHERE c.instructor_id = ? AND p.status = 'completed'
    `).get(instructorId).r;
    const liveSessions   = db.prepare("SELECT COUNT(*) AS c FROM live_sessions WHERE instructor_id = ? AND status = 'scheduled'").get(instructorId).c;

    res.json({ totalCourses, totalStudents, totalRevenue, totalLiveSessions: liveSessions });
  } catch (err) { next(err); }
});

module.exports = router;

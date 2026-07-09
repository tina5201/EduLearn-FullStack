// =============================================================================
// ENROLLMENTS ROUTES
// POST /api/enroll           – enroll in a course (student)
// GET  /api/enrollments      – list all enrollments (admin)
// GET  /api/enrollments/my   – current student's enrollments
// GET  /api/enrollments/course/:courseId – enrollments for a course (instructor/admin)
// DELETE /api/enrollments/:id – unenroll (admin or student own)
// =============================================================================
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../db/connection');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// ─── POST /api/enroll ─────────────────────────────────────────────────────────
router.post('/enroll', authenticate, requireRole('student'), (req, res, next) => {
  try {
    const { courseId } = req.body;
    if (!courseId) return res.status(400).json({ error: 'courseId is required' });

    const db = getDB();
    const course = db.prepare('SELECT * FROM courses WHERE id = ? AND is_published = 1').get(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found or not published' });

    const existing = db.prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?').get(req.user.id, courseId);
    if (existing) return res.status(409).json({ error: 'Already enrolled in this course' });

    const id = uuidv4();
    db.prepare('INSERT INTO enrollments (id, user_id, course_id, status) VALUES (?,?,?,?)').run(id, req.user.id, courseId, 'active');

    // Notification to student
    db.prepare('INSERT INTO notifications (id, user_id, type, title, message, link) VALUES (?,?,?,?,?,?)')
      .run(uuidv4(), req.user.id, 'course', 'Enrollment Confirmed!',
        `You are now enrolled in "${course.title}". Start learning today!`,
        `/courses/${courseId}/learn`);

    res.status(201).json({
      id, userId: req.user.id, courseId, status: 'active',
      enrolledAt: new Date().toISOString(),
    });
  } catch (err) { next(err); }
});

// ─── GET /api/enrollments (admin) ─────────────────────────────────────────────
router.get('/enrollments', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const db = getDB();
    const enrollments = db.prepare(`
      SELECT e.*, u.name AS user_name, u.email AS user_email, c.title AS course_title
      FROM enrollments e
      JOIN users u ON u.id = e.user_id
      JOIN courses c ON c.id = e.course_id
      ORDER BY e.enrolled_at DESC
    `).all().map(e => ({ ...e, enrolledAt: e.enrolled_at, paymentId: e.payment_id, userId: e.user_id, courseId: e.course_id }));

    res.json(enrollments);
  } catch (err) { next(err); }
});

// ─── GET /api/enrollments/my ──────────────────────────────────────────────────
router.get('/enrollments/my', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const enrollments = db.prepare(`
      SELECT e.*, c.title, c.description, c.category, c.level, c.price,
             c.total_lessons, c.duration, c.thumbnail, c.tags,
             u.name AS instructor_name
      FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      JOIN users u ON u.id = c.instructor_id
      WHERE e.user_id = ?
      ORDER BY e.enrolled_at DESC
    `).all(req.user.id).map(e => ({
      id: e.id,
      userId: e.user_id,
      courseId: e.course_id,
      enrolledAt: e.enrolled_at,
      paymentId: e.payment_id,
      status: e.status,
      course: {
        id: e.course_id,
        title: e.title,
        description: e.description,
        category: e.category,
        level: e.level,
        price: e.price,
        totalLessons: e.total_lessons,
        duration: e.duration,
        thumbnail: e.thumbnail,
        tags: JSON.parse(e.tags || '[]'),
        instructorName: e.instructor_name,
      },
    }));
    res.json(enrollments);
  } catch (err) { next(err); }
});

// ─── GET /api/enrollments/course/:courseId ─────────────────────────────────────
router.get('/enrollments/course/:courseId', authenticate, requireRole('instructor', 'admin'), (req, res, next) => {
  try {
    const db = getDB();
    const enrollments = db.prepare(`
      SELECT e.*, u.name AS user_name, u.email AS user_email
      FROM enrollments e
      JOIN users u ON u.id = e.user_id
      WHERE e.course_id = ?
      ORDER BY e.enrolled_at DESC
    `).all(req.params.courseId);
    res.json(enrollments);
  } catch (err) { next(err); }
});

// ─── DELETE /api/enrollments/:id ──────────────────────────────────────────────
router.delete('/enrollments/:id', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const enrollment = db.prepare('SELECT * FROM enrollments WHERE id = ?').get(req.params.id);
    if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });

    // Only admin or the enrolled student can remove
    if (req.user.role !== 'admin' && enrollment.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    db.prepare('DELETE FROM enrollments WHERE id = ?').run(req.params.id);
    res.json({ message: 'Unenrolled successfully' });
  } catch (err) { next(err); }
});

module.exports = router;

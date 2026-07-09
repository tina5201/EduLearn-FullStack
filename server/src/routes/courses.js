// =============================================================================
// COURSES ROUTES
// GET    /api/courses           – list all published courses
// GET    /api/courses/:id       – single course with lessons
// POST   /api/courses           – create course (instructor/admin)
// PUT    /api/courses/:id       – update course (owner/admin)
// DELETE /api/courses/:id       – delete course (owner/admin)
// GET    /api/courses/:id/lessons – get lessons
// POST   /api/courses/:id/lessons – add lesson (instructor/admin)
// PUT    /api/courses/:id/lessons/:lid – update lesson
// DELETE /api/courses/:id/lessons/:lid – delete lesson
// =============================================================================
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../db/connection');
const { authenticate, requireRole, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// ─── GET /api/courses ─────────────────────────────────────────────────────────
router.get('/', optionalAuth, (req, res, next) => {
  try {
    const db = getDB();
    const { search, category, level, price } = req.query;

    // Show all courses to admin/instructor; only published to others
    const showAll = req.user && ['admin', 'instructor'].includes(req.user.role);

    let sql = `
      SELECT c.*,
             u.name AS instructor_name,
             (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) AS enrollment_count
      FROM courses c
      JOIN users u ON u.id = c.instructor_id
      WHERE 1=1
    `;
    const params = [];

    if (!showAll) { sql += ' AND c.is_published = 1'; }
    if (search)   { sql += ' AND (c.title LIKE ? OR c.description LIKE ? OR u.name LIKE ?)'; params.push(`%${search}%`,`%${search}%`,`%${search}%`); }
    if (category) { sql += ' AND c.category = ?'; params.push(category); }
    if (level)    { sql += ' AND c.level = ?'; params.push(level); }
    if (price === 'Free') { sql += ' AND c.price = 0'; }
    if (price === 'Paid') { sql += ' AND c.price > 0'; }

    sql += ' ORDER BY c.created_at DESC';

    const courses = db.prepare(sql).all(...params).map(c => ({
      ...c,
      tags: JSON.parse(c.tags || '[]'),
      isPublished: !!c.is_published,
      totalLessons: c.total_lessons,
      instructorName: c.instructor_name,
      instructorId: c.instructor_id,
      enrollmentCount: c.enrollment_count,
    }));

    res.json(courses);
  } catch (err) { next(err); }
});

// ─── GET /api/courses/categories ──────────────────────────────────────────────
router.get('/categories', (req, res, next) => {
  try {
    const db = getDB();
    const cats = db.prepare("SELECT DISTINCT category FROM courses WHERE is_published = 1 ORDER BY category").all()
      .map(r => r.category);
    res.json(cats);
  } catch (err) { next(err); }
});

// ─── GET /api/courses/:id ─────────────────────────────────────────────────────
router.get('/:id', optionalAuth, (req, res, next) => {
  try {
    const db = getDB();
    const course = db.prepare(`
      SELECT c.*,
             u.name AS instructor_name, u.bio AS instructor_bio,
             (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) AS enrollment_count
      FROM courses c
      JOIN users u ON u.id = c.instructor_id
      WHERE c.id = ?
    `).get(req.params.id);

    if (!course) return res.status(404).json({ error: 'Course not found' });

    const lessons = db.prepare(
      'SELECT id, title, duration, lesson_order as "order", created_at FROM lessons WHERE course_id = ? ORDER BY lesson_order'
    ).all(req.params.id);

    // Full content only for enrolled users / instructor / admin
    let fullLessons = lessons;
    if (req.user) {
      const isOwner   = req.user.id === course.instructor_id;
      const isAdmin   = req.user.role === 'admin';
      const enrolled  = db.prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?').get(req.user.id, req.params.id);
      if (isOwner || isAdmin || enrolled) {
        fullLessons = db.prepare(
          'SELECT * FROM lessons WHERE course_id = ? ORDER BY lesson_order'
        ).all(req.params.id).map(l => ({ ...l, order: l.lesson_order, videoUrl: l.video_url, materialUrl: l.material_url }));
      }
    }

    res.json({
      ...course,
      tags: JSON.parse(course.tags || '[]'),
      isPublished: !!course.is_published,
      totalLessons: course.total_lessons,
      instructorName: course.instructor_name,
      instructorId: course.instructor_id,
      instructorBio: course.instructor_bio,
      enrollmentCount: course.enrollment_count,
      lessons: fullLessons,
    });
  } catch (err) { next(err); }
});

// ─── POST /api/courses ────────────────────────────────────────────────────────
router.post('/', authenticate, requireRole('instructor', 'admin'), (req, res, next) => {
  try {
    const { title, description, category, level, price, tags, duration, isPublished } = req.body;
    if (!title?.trim())       return res.status(400).json({ error: 'Title is required' });
    if (!description?.trim()) return res.status(400).json({ error: 'Description is required' });
    if (price < 0)            return res.status(400).json({ error: 'Price cannot be negative' });

    const db = getDB();
    const id = uuidv4();

    db.prepare(`
      INSERT INTO courses (id, title, description, instructor_id, category, level, price, tags, duration, is_published)
      VALUES (?,?,?,?,?,?,?,?,?,?)
    `).run(
      id, title.trim(), description.trim(),
      req.user.id,
      category || 'General',
      level || 'Beginner',
      price ?? 0,
      JSON.stringify(tags || []),
      duration || '',
      isPublished !== false ? 1 : 0,
    );

    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
    res.status(201).json({
      ...course,
      tags: JSON.parse(course.tags),
      isPublished: !!course.is_published,
      totalLessons: course.total_lessons,
    });
  } catch (err) { next(err); }
});

// ─── PUT /api/courses/:id ─────────────────────────────────────────────────────
router.put('/:id', authenticate, requireRole('instructor', 'admin'), (req, res, next) => {
  try {
    const db = getDB();
    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (req.user.role === 'instructor' && course.instructor_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own courses' });
    }

    const { title, description, category, level, price, tags, duration, isPublished } = req.body;

    db.prepare(`
      UPDATE courses SET
        title        = COALESCE(?, title),
        description  = COALESCE(?, description),
        category     = COALESCE(?, category),
        level        = COALESCE(?, level),
        price        = COALESCE(?, price),
        tags         = COALESCE(?, tags),
        duration     = COALESCE(?, duration),
        is_published = COALESCE(?, is_published),
        updated_at   = datetime('now')
      WHERE id = ?
    `).run(
      title?.trim() || null, description?.trim() || null,
      category || null, level || null, price ?? null,
      tags ? JSON.stringify(tags) : null,
      duration || null,
      isPublished !== undefined ? (isPublished ? 1 : 0) : null,
      req.params.id,
    );

    const updated = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
    res.json({
      ...updated,
      tags: JSON.parse(updated.tags),
      isPublished: !!updated.is_published,
      totalLessons: updated.total_lessons,
    });
  } catch (err) { next(err); }
});

// ─── DELETE /api/courses/:id ──────────────────────────────────────────────────
router.delete('/:id', authenticate, requireRole('instructor', 'admin'), (req, res, next) => {
  try {
    const db = getDB();
    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (req.user.role === 'instructor' && course.instructor_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own courses' });
    }

    db.prepare('DELETE FROM courses WHERE id = ?').run(req.params.id);
    res.json({ message: 'Course deleted successfully' });
  } catch (err) { next(err); }
});

// ─── GET /api/courses/:id/lessons ─────────────────────────────────────────────
router.get('/:id/lessons', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const enrolled = db.prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?').get(req.user.id, req.params.id);
    const course   = db.prepare('SELECT instructor_id FROM courses WHERE id = ?').get(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const canAccess = enrolled || req.user.id === course.instructor_id || req.user.role === 'admin';
    if (!canAccess) return res.status(403).json({ error: 'Enroll in this course to access lessons' });

    const lessons = db.prepare(
      'SELECT * FROM lessons WHERE course_id = ? ORDER BY lesson_order'
    ).all(req.params.id).map(l => ({ ...l, order: l.lesson_order, videoUrl: l.video_url }));

    res.json(lessons);
  } catch (err) { next(err); }
});

// ─── POST /api/courses/:id/lessons ────────────────────────────────────────────
router.post('/:id/lessons', authenticate, requireRole('instructor', 'admin'), (req, res, next) => {
  try {
    const { title, content, duration, videoUrl, materialUrl, order } = req.body;
    if (!title?.trim())   return res.status(400).json({ error: 'Lesson title required' });
    if (!content?.trim()) return res.status(400).json({ error: 'Lesson content required' });

    const db = getDB();
    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    if (req.user.role === 'instructor' && course.instructor_id !== req.user.id) {
      return res.status(403).json({ error: 'Not your course' });
    }

    const maxOrder = db.prepare('SELECT MAX(lesson_order) AS m FROM lessons WHERE course_id = ?').get(req.params.id);
    const lessonOrder = order || (maxOrder.m || 0) + 1;

    const id = uuidv4();
    db.prepare(`
      INSERT INTO lessons (id, course_id, title, content, video_url, material_url, lesson_order, duration)
      VALUES (?,?,?,?,?,?,?,?)
    `).run(id, req.params.id, title.trim(), content.trim(), videoUrl || '', materialUrl || '', lessonOrder, duration || '');

    // Update total_lessons on course
    db.prepare("UPDATE courses SET total_lessons = (SELECT COUNT(*) FROM lessons WHERE course_id = ?), updated_at = datetime('now') WHERE id = ?")
      .run(req.params.id, req.params.id);

    const lesson = db.prepare('SELECT * FROM lessons WHERE id = ?').get(id);
    res.status(201).json({ ...lesson, order: lesson.lesson_order, videoUrl: lesson.video_url });
  } catch (err) { next(err); }
});

// ─── PUT /api/courses/:id/lessons/:lid ────────────────────────────────────────
router.put('/:id/lessons/:lid', authenticate, requireRole('instructor', 'admin'), (req, res, next) => {
  try {
    const { title, content, duration, videoUrl, materialUrl, order } = req.body;
    const db = getDB();

    db.prepare(`
      UPDATE lessons SET
        title        = COALESCE(?, title),
        content      = COALESCE(?, content),
        duration     = COALESCE(?, duration),
        video_url    = COALESCE(?, video_url),
        material_url = COALESCE(?, material_url),
        lesson_order = COALESCE(?, lesson_order)
      WHERE id = ? AND course_id = ?
    `).run(
      title?.trim() || null, content?.trim() || null, duration || null,
      videoUrl || null, materialUrl || null, order || null,
      req.params.lid, req.params.id,
    );

    const lesson = db.prepare('SELECT * FROM lessons WHERE id = ?').get(req.params.lid);
    if (!lesson) return res.status(404).json({ error: 'Lesson not found' });
    res.json({ ...lesson, order: lesson.lesson_order, videoUrl: lesson.video_url });
  } catch (err) { next(err); }
});

// ─── DELETE /api/courses/:id/lessons/:lid ─────────────────────────────────────
router.delete('/:id/lessons/:lid', authenticate, requireRole('instructor', 'admin'), (req, res, next) => {
  try {
    const db = getDB();
    const result = db.prepare('DELETE FROM lessons WHERE id = ? AND course_id = ?').run(req.params.lid, req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Lesson not found' });

    // Update total_lessons
    db.prepare("UPDATE courses SET total_lessons = (SELECT COUNT(*) FROM lessons WHERE course_id = ?), updated_at = datetime('now') WHERE id = ?")
      .run(req.params.id, req.params.id);

    res.json({ message: 'Lesson deleted' });
  } catch (err) { next(err); }
});

module.exports = router;

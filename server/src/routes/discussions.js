// =============================================================================
// DISCUSSIONS ROUTES
// GET    /api/discussions/:courseId          – get threads for a course
// GET    /api/discussions/:courseId/:threadId/replies – get replies
// POST   /api/discussions/:courseId          – create thread
// POST   /api/discussions/:courseId/:threadId/reply – add reply
// PUT    /api/discussions/post/:id           – update post
// DELETE /api/discussions/post/:id           – delete post
// =============================================================================
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../db/connection');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ─── GET /api/discussions/:courseId ───────────────────────────────────────────
router.get('/:courseId', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const threads = db.prepare(`
      SELECT d.*, u.name AS user_name, u.role AS user_role,
             (SELECT COUNT(*) FROM discussions r WHERE r.parent_id = d.id) AS reply_count
      FROM discussions d
      JOIN users u ON u.id = d.user_id
      WHERE d.course_id = ? AND d.parent_id IS NULL
      ORDER BY d.created_at DESC
    `).all(req.params.courseId).map(d => ({
      ...d, userId: d.user_id, courseId: d.course_id, parentId: d.parent_id,
      userName: d.user_name, userRole: d.user_role, replyCount: d.reply_count,
    }));

    res.json(threads);
  } catch (err) { next(err); }
});

// ─── GET /api/discussions/:courseId/:threadId/replies ─────────────────────────
router.get('/:courseId/:threadId/replies', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const replies = db.prepare(`
      SELECT d.*, u.name AS user_name, u.role AS user_role
      FROM discussions d
      JOIN users u ON u.id = d.user_id
      WHERE d.parent_id = ?
      ORDER BY d.created_at ASC
    `).all(req.params.threadId).map(d => ({
      ...d, userId: d.user_id, courseId: d.course_id, parentId: d.parent_id,
      userName: d.user_name, userRole: d.user_role,
    }));
    res.json(replies);
  } catch (err) { next(err); }
});

// ─── POST /api/discussions/:courseId ──────────────────────────────────────────
router.post('/:courseId', authenticate, (req, res, next) => {
  try {
    const { title, content } = req.body;
    if (!title?.trim())   return res.status(400).json({ error: 'Title is required' });
    if (!content?.trim()) return res.status(400).json({ error: 'Content is required' });

    const db = getDB();
    const id = uuidv4();
    db.prepare('INSERT INTO discussions (id, course_id, user_id, title, content) VALUES (?,?,?,?,?)')
      .run(id, req.params.courseId, req.user.id, title.trim(), content.trim());

    const created = db.prepare(`
      SELECT d.*, u.name AS user_name, u.role AS user_role
      FROM discussions d JOIN users u ON u.id = d.user_id WHERE d.id = ?
    `).get(id);

    res.status(201).json({ ...created, userId: created.user_id, userName: created.user_name, userRole: created.user_role });
  } catch (err) { next(err); }
});

// ─── POST /api/discussions/:courseId/:threadId/reply ─────────────────────────
router.post('/:courseId/:threadId/reply', authenticate, (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Content is required' });

    const db = getDB();
    // Verify thread exists
    const thread = db.prepare('SELECT * FROM discussions WHERE id = ? AND course_id = ?').get(req.params.threadId, req.params.courseId);
    if (!thread) return res.status(404).json({ error: 'Thread not found' });

    const id = uuidv4();
    db.prepare('INSERT INTO discussions (id, course_id, user_id, parent_id, content) VALUES (?,?,?,?,?)')
      .run(id, req.params.courseId, req.user.id, req.params.threadId, content.trim());

    // Notify thread author (if different user)
    if (thread.user_id !== req.user.id) {
      db.prepare('INSERT INTO notifications (id, user_id, type, title, message, link) VALUES (?,?,?,?,?,?)')
        .run(uuidv4(), thread.user_id, 'discussion', 'New Reply to Your Post',
          `${req.user.name} replied to your discussion: "${thread.title || 'Your post'}"`,
          `/courses/${req.params.courseId}/discuss`);
    }

    const created = db.prepare(`
      SELECT d.*, u.name AS user_name, u.role AS user_role
      FROM discussions d JOIN users u ON u.id = d.user_id WHERE d.id = ?
    `).get(id);

    res.status(201).json({
      ...created, userId: created.user_id, userName: created.user_name,
      userRole: created.user_role, parentId: created.parent_id,
    });
  } catch (err) { next(err); }
});

// ─── PUT /api/discussions/post/:id ────────────────────────────────────────────
router.put('/post/:id', authenticate, (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Content is required' });

    const db = getDB();
    const post = db.prepare('SELECT * FROM discussions WHERE id = ?').get(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    if (post.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Can only edit your own posts' });
    }

    db.prepare("UPDATE discussions SET content = ?, updated_at = datetime('now') WHERE id = ?")
      .run(content.trim(), req.params.id);

    res.json({ message: 'Post updated' });
  } catch (err) { next(err); }
});

// ─── DELETE /api/discussions/post/:id ─────────────────────────────────────────
router.delete('/post/:id', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const post = db.prepare('SELECT * FROM discussions WHERE id = ?').get(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    if (post.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Can only delete your own posts' });
    }

    // Cascade delete replies
    db.prepare('DELETE FROM discussions WHERE parent_id = ?').run(req.params.id);
    db.prepare('DELETE FROM discussions WHERE id = ?').run(req.params.id);

    res.json({ message: 'Post deleted' });
  } catch (err) { next(err); }
});

module.exports = router;

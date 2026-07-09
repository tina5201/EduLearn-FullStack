// =============================================================================
// NOTIFICATIONS ROUTES
// GET    /api/notifications       – get user's notifications
// PUT    /api/notifications/:id/read – mark one as read
// PUT    /api/notifications/read-all – mark all as read
// DELETE /api/notifications/:id   – delete notification
// =============================================================================
const express = require('express');
const { getDB } = require('../db/connection');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ─── GET /api/notifications ───────────────────────────────────────────────────
router.get('/', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const notifications = db.prepare(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC'
    ).all(req.user.id).map(n => ({
      ...n, userId: n.user_id, isRead: !!n.is_read,
    }));

    const unreadCount = notifications.filter(n => !n.isRead).length;
    res.json({ notifications, unreadCount });
  } catch (err) { next(err); }
});

// ─── PUT /api/notifications/:id/read ─────────────────────────────────────────
router.put('/:id/read', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.user.id);
    res.json({ message: 'Marked as read' });
  } catch (err) { next(err); }
});

// ─── PUT /api/notifications/read-all ─────────────────────────────────────────
router.put('/read-all', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
    res.json({ message: 'All notifications marked as read' });
  } catch (err) { next(err); }
});

// ─── DELETE /api/notifications/:id ────────────────────────────────────────────
router.delete('/:id', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    db.prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ message: 'Notification deleted' });
  } catch (err) { next(err); }
});

module.exports = router;

// =============================================================================
// USERS ROUTES
// GET    /api/users          – list all users (admin)
// GET    /api/users/:id      – get single user
// PUT    /api/users/:id      – update user (admin or self)
// DELETE /api/users/:id      – delete user (admin)
// GET    /api/users/instructors – list all instructors (public)
// =============================================================================
const express = require('express');
const bcrypt  = require('bcryptjs');
const { getDB } = require('../db/connection');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// ─── GET /api/users (admin only) ─────────────────────────────────────────────
router.get('/', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const db = getDB();
    const users = db.prepare(
      'SELECT id, name, email, role, bio, is_active, created_at FROM users ORDER BY created_at DESC'
    ).all().map(u => ({ ...u, isActive: !!u.is_active }));
    res.json(users);
  } catch (err) { next(err); }
});

// ─── GET /api/users/instructors (public) ────────────────────────────────────
router.get('/instructors', (req, res, next) => {
  try {
    const db = getDB();
    const instructors = db.prepare(
      "SELECT id, name, email, bio, created_at FROM users WHERE role = 'instructor' AND is_active = 1"
    ).all();
    res.json(instructors);
  } catch (err) { next(err); }
});

// ─── GET /api/users/:id ────────────────────────────────────────────────────────
router.get('/:id', authenticate, (req, res, next) => {
  try {
    // Allow self or admin
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    const db = getDB();
    const user = db.prepare(
      'SELECT id, name, email, role, bio, is_active, created_at FROM users WHERE id = ?'
    ).get(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ ...user, isActive: !!user.is_active });
  } catch (err) { next(err); }
});

// ─── PUT /api/users/:id ───────────────────────────────────────────────────────
router.put('/:id', authenticate, (req, res, next) => {
  try {
    const isSelf  = req.user.id === req.params.id;
    const isAdmin = req.user.role === 'admin';
    if (!isSelf && !isAdmin) return res.status(403).json({ error: 'Access denied' });

    const { name, bio, role, is_active } = req.body;
    const db = getDB();

    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Only admin can change role or active status
    const newRole     = isAdmin && role     ? role     : undefined;
    const newActive   = isAdmin && is_active !== undefined ? (is_active ? 1 : 0) : undefined;

    db.prepare(`
      UPDATE users SET
        name      = COALESCE(?, name),
        bio       = COALESCE(?, bio),
        role      = COALESCE(?, role),
        is_active = COALESCE(?, is_active)
      WHERE id = ?
    `).run(name?.trim() || null, bio ?? null, newRole || null, newActive ?? null, req.params.id);

    const updated = db.prepare(
      'SELECT id, name, email, role, bio, is_active, created_at FROM users WHERE id = ?'
    ).get(req.params.id);

    res.json({ ...updated, isActive: !!updated.is_active });
  } catch (err) { next(err); }
});

// ─── DELETE /api/users/:id (admin) ────────────────────────────────────────────
router.delete('/:id', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }
    const db = getDB();
    const result = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User deleted successfully' });
  } catch (err) { next(err); }
});

module.exports = router;

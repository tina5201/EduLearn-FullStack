// =============================================================================
// AUTH ROUTES
// POST /api/auth/register  – create account
// POST /api/auth/login     – get JWT
// GET  /api/auth/profile   – get current user
// PUT  /api/auth/profile   – update profile
// POST /api/auth/change-password
// =============================================================================
const express = require('express');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../db/connection');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ─── Helper: sign JWT ───────────────────────────────────────────────────────
function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// ─── POST /api/auth/register ────────────────────────────────────────────────
router.post('/register', (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Input validation
    if (!name?.trim())    return res.status(400).json({ error: 'Name is required' });
    if (!email?.trim())   return res.status(400).json({ error: 'Email is required' });
    if (!password)        return res.status(400).json({ error: 'Password is required' });
    if (!/\S+@\S+\.\S+/.test(email)) return res.status(400).json({ error: 'Invalid email format' });
    if (password.length < 6)          return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const safeRole = ['student', 'instructor'].includes(role) ? role : 'student';
    const db = getDB();

    // Check duplicate
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) return res.status(409).json({ error: 'An account with this email already exists' });

    const id = uuidv4();
    const passwordHash = bcrypt.hashSync(password, 10);

    db.prepare(
      'INSERT INTO users (id, name, email, password, role, bio, is_active) VALUES (?,?,?,?,?,?,1)'
    ).run(id, name.trim(), email.toLowerCase(), passwordHash, safeRole, '');

    // Welcome notification
    db.prepare(
      'INSERT INTO notifications (id, user_id, type, title, message, link) VALUES (?,?,?,?,?,?)'
    ).run(uuidv4(), id, 'system', 'Welcome to EduLearn! 🎉',
      `Hi ${name.trim()}, your account has been created successfully. Start exploring our courses!`, '/courses');

    const user = db.prepare('SELECT id, name, email, role, bio, is_active, created_at FROM users WHERE id = ?').get(id);
    const token = signToken(user);

    res.status(201).json({ token, user: { ...user, isActive: !!user.is_active } });
  } catch (err) { next(err); }
});

// ─── POST /api/auth/login ────────────────────────────────────────────────────
router.post('/login', (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

    const db = getDB();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());

    if (!user)                          return res.status(401).json({ error: 'Invalid email or password' });
    if (!user.is_active)                return res.status(401).json({ error: 'Account is deactivated. Contact support.' });
    if (!bcrypt.compareSync(password, user.password)) return res.status(401).json({ error: 'Invalid email or password' });

    const { password: _pw, ...safeUser } = user;
    const token = signToken(safeUser);

    res.json({ token, user: { ...safeUser, isActive: !!safeUser.is_active } });
  } catch (err) { next(err); }
});

// ─── GET /api/auth/profile ────────────────────────────────────────────────────
router.get('/profile', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const user = db.prepare(
      'SELECT id, name, email, role, bio, is_active, created_at FROM users WHERE id = ?'
    ).get(req.user.id);

    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ ...user, isActive: !!user.is_active });
  } catch (err) { next(err); }
});

// ─── PUT /api/auth/profile ────────────────────────────────────────────────────
router.put('/profile', authenticate, (req, res, next) => {
  try {
    const { name, bio } = req.body;
    const db = getDB();

    if (name && !name.trim()) return res.status(400).json({ error: 'Name cannot be empty' });

    db.prepare(
      'UPDATE users SET name = COALESCE(?, name), bio = COALESCE(?, bio) WHERE id = ?'
    ).run(name?.trim() || null, bio ?? null, req.user.id);

    const updated = db.prepare(
      'SELECT id, name, email, role, bio, is_active, created_at FROM users WHERE id = ?'
    ).get(req.user.id);

    res.json({ ...updated, isActive: !!updated.is_active });
  } catch (err) { next(err); }
});

// ─── POST /api/auth/change-password ─────────────────────────────────────────
router.post('/change-password', authenticate, (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords required' });
    if (newPassword.length < 6)           return res.status(400).json({ error: 'New password must be at least 6 characters' });

    const db = getDB();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (!bcrypt.compareSync(currentPassword, user.password)) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    db.prepare('UPDATE users SET password = ? WHERE id = ?')
      .run(bcrypt.hashSync(newPassword, 10), req.user.id);

    res.json({ message: 'Password changed successfully' });
  } catch (err) { next(err); }
});

module.exports = router;

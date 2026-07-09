// =============================================================================
// PAYMENTS ROUTES (Mock Gateway)
// POST /api/payments           – create payment + auto-enroll
// GET  /api/payments           – admin: all payments; student: own payments
// GET  /api/payments/history   – current user's payment history
// GET  /api/payments/stats     – admin revenue stats
// =============================================================================
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../db/connection');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// ─── POST /api/payments ───────────────────────────────────────────────────────
router.post('/', authenticate, requireRole('student'), (req, res, next) => {
  try {
    const { courseId, method = 'card', cardNumber, expiry, cvv } = req.body;
    if (!courseId) return res.status(400).json({ error: 'courseId is required' });

    const db = getDB();
    const course = db.prepare('SELECT * FROM courses WHERE id = ? AND is_published = 1').get(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    // Check already enrolled
    const enrolled = db.prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?').get(req.user.id, courseId);
    if (enrolled) return res.status(409).json({ error: 'Already enrolled in this course' });

    // Mock payment validation for card method
    if (method === 'card') {
      const cardClean = cardNumber?.replace(/\s/g, '');
      if (!cardClean || !/^\d{16}$/.test(cardClean)) {
        return res.status(400).json({ error: 'Enter a valid 16-digit card number' });
      }
      if (!expiry || !/^\d{2}\/\d{2}$/.test(expiry)) {
        return res.status(400).json({ error: 'Enter expiry in MM/YY format' });
      }
      if (!cvv || !/^\d{3,4}$/.test(cvv)) {
        return res.status(400).json({ error: 'Enter a valid CVV' });
      }
    }

    // Simulate 2% failure rate (not for free courses)
    if (course.price > 0 && Math.random() < 0.02) {
      return res.status(402).json({ error: 'Payment declined. Please try again.' });
    }

    const paymentId = uuidv4();
    const transactionId = 'txn_' + uuidv4().replace(/-/g, '').slice(0, 16);

    // Create payment record
    db.prepare(`
      INSERT INTO payments (id, user_id, course_id, amount, currency, status, method, transaction_id)
      VALUES (?,?,?,?,?,?,?,?)
    `).run(paymentId, req.user.id, courseId, course.price, 'USD', 'completed', method, transactionId);

    // Enroll student
    const enrollId = uuidv4();
    db.prepare('INSERT INTO enrollments (id, user_id, course_id, payment_id, status) VALUES (?,?,?,?,?)')
      .run(enrollId, req.user.id, courseId, paymentId, 'active');

    // Payment success notification
    db.prepare('INSERT INTO notifications (id, user_id, type, title, message, link) VALUES (?,?,?,?,?,?)')
      .run(uuidv4(), req.user.id, 'payment', 'Payment Successful! 🎉',
        `Your enrollment in "${course.title}" is confirmed. Transaction ID: ${transactionId}`,
        `/courses/${courseId}/learn`);

    res.status(201).json({
      id: paymentId,
      userId: req.user.id,
      courseId,
      amount: course.price,
      currency: 'USD',
      status: 'completed',
      method,
      transactionId,
      enrollmentId: enrollId,
      createdAt: new Date().toISOString(),
    });
  } catch (err) { next(err); }
});

// ─── GET /api/payments/history ────────────────────────────────────────────────
router.get('/history', authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const payments = db.prepare(`
      SELECT p.*, c.title AS course_title
      FROM payments p
      JOIN courses c ON c.id = p.course_id
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC
    `).all(req.user.id).map(p => ({
      ...p, userId: p.user_id, courseId: p.course_id,
      courseTitle: p.course_title, transactionId: p.transaction_id,
    }));

    res.json(payments);
  } catch (err) { next(err); }
});

// ─── GET /api/payments (admin) ────────────────────────────────────────────────
router.get('/', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const db = getDB();
    const payments = db.prepare(`
      SELECT p.*, u.name AS user_name, u.email AS user_email, c.title AS course_title
      FROM payments p
      JOIN users u ON u.id = p.user_id
      JOIN courses c ON c.id = p.course_id
      ORDER BY p.created_at DESC
    `).all().map(p => ({
      ...p, userId: p.user_id, courseId: p.course_id,
      userName: p.user_name, userEmail: p.user_email,
      courseTitle: p.course_title, transactionId: p.transaction_id,
    }));

    res.json(payments);
  } catch (err) { next(err); }
});

// ─── GET /api/payments/stats (admin) ─────────────────────────────────────────
router.get('/stats', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const db = getDB();
    const total   = db.prepare("SELECT SUM(amount) AS total FROM payments WHERE status = 'completed'").get()?.total || 0;
    const count   = db.prepare("SELECT COUNT(*) AS c FROM payments WHERE status = 'completed'").get()?.c || 0;
    const monthly = db.prepare(`
      SELECT strftime('%Y-%m', created_at) AS month, SUM(amount) AS revenue
      FROM payments WHERE status = 'completed'
      GROUP BY month ORDER BY month DESC LIMIT 12
    `).all();

    res.json({ totalRevenue: total, totalTransactions: count, monthlyRevenue: monthly });
  } catch (err) { next(err); }
});

module.exports = router;

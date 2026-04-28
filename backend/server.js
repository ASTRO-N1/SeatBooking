/**
 * server.js — Express Application Entry Point
 *
 * Responsibilities:
 *   1. Bootstrap Express with essential middleware (CORS, JSON parser).
 *   2. Mount all API route handlers (auth + booking).
 *   3. Define a global error handler for unhandled exceptions.
 *   4. Start the HTTP server.
 */

import express         from 'express';
import cors            from 'cors';
import dotenv          from 'dotenv';
import bcrypt          from 'bcryptjs';
import jwt             from 'jsonwebtoken';
import pool            from './db.js';
import { requireAuth } from './middleware/auth.js';

dotenv.config();

const app        = express();
const PORT       = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'seatbook_super_secret_key_2026';

// ── Middleware ────────────────────────────────────────────────────────────────

// Allow localhost (dev) and any Vercel domain (production/preview)
app.use(cors({
  origin: [
    /^http:\/\/localhost:\d+$/,     // local dev (any port)
    /^https:\/\/.*\.vercel\.app$/,  // vercel preview + production
  ]
}));
app.use(express.json());


// ── Auth Routes ───────────────────────────────────────────────────────────────

/**
 * POST /api/auth/register
 * Body: { name, email, password }
 * Creates a new user with a bcrypt-hashed password and returns a JWT.
 */
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  try {
    const [existing] = await pool.query(
      'SELECT user_id FROM Users WHERE email = ?', [email]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }

    const hash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      'INSERT INTO Users (name, email, password_hash) VALUES (?, ?, ?)',
      [name.trim(), email.toLowerCase().trim(), hash]
    );

    const userId = result.insertId;
    const token  = jwt.sign({ userId, name: name.trim() }, JWT_SECRET, { expiresIn: '7d' });

    return res.status(201).json({
      message: '✅ Account created!',
      token,
      user: { userId, name: name.trim(), email: email.toLowerCase().trim() },
    });

  } catch (err) {
    console.error('[POST /api/auth/register]', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});


/**
 * POST /api/auth/login
 * Body: { email, password }
 * Validates credentials and returns a JWT on success.
 */
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT user_id, name, email, password_hash FROM Users WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'No account found with that email.' });
    }

    const user    = rows[0];
    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      return res.status(401).json({ error: 'Incorrect password. Try again.' });
    }

    const token = jwt.sign(
      { userId: user.user_id, name: user.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: '✅ Logged in!',
      token,
      user: { userId: user.user_id, name: user.name, email: user.email },
    });

  } catch (err) {
    console.error('[POST /api/auth/login]', err);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});


/**
 * GET /api/auth/me
 * Validates the Bearer token and returns the current user's info.
 * Used on app startup to re-hydrate auth state from localStorage.
 */
app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT user_id, name, email FROM Users WHERE user_id = ?',
      [req.userId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const u = rows[0];
    return res.json({ user: { userId: u.user_id, name: u.name, email: u.email } });
  } catch (err) {
    console.error('[GET /api/auth/me]', err);
    return res.status(500).json({ error: 'Could not fetch user info.' });
  }
});


// ── Event & Seat Routes ───────────────────────────────────────────────────────

/**
 * GET /api/events
 * Returns all events joined with their venue details.
 */
app.get('/api/events', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        e.event_id,
        e.title,
        e.event_date,
        v.name      AS venue_name,
        v.location  AS venue_location,
        v.total_capacity
      FROM   Events  e
      JOIN   Venues  v ON e.venue_id = v.venue_id
      ORDER BY e.event_date ASC
    `);
    return res.json(rows);
  } catch (err) {
    console.error('[GET /api/events]', err);
    return res.status(500).json({ error: 'Failed to fetch events.' });
  }
});


/**
 * GET /api/seats/:eventId
 *
 * Returns all seats for the venue hosting the given event,
 * annotated with their booking status for that specific event.
 * Confirmed bookings are returned as status='Booked' so the
 * frontend CSS class logic works correctly.
 */
app.get('/api/seats/:eventId', async (req, res) => {
  const { eventId } = req.params;

  try {
    const [rows] = await pool.query(`
      SELECT
        s.seat_id,
        s.seat_row,
        s.seat_number,
        CASE
          WHEN b.status = 'Confirmed' THEN 'Booked'
          ELSE s.status
        END AS status
      FROM Seats s
      JOIN Events e ON e.event_id = ? AND s.venue_id = e.venue_id
      LEFT JOIN Bookings b
        ON  b.seat_id  = s.seat_id
        AND b.event_id = ?
        AND b.status   = 'Confirmed'
      ORDER BY s.seat_row ASC, s.seat_number ASC
    `, [eventId, eventId]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'No seats found for this event.' });
    }

    return res.json(rows);
  } catch (err) {
    console.error('[GET /api/seats/:eventId]', err);
    return res.status(500).json({ error: 'Failed to fetch seats.' });
  }
});


/**
 * POST /api/book-seat
 *
 * Protected route — requires a valid JWT.
 * The core booking engine with ACID transaction + pessimistic locking.
 *
 * Request body (JSON): { eventId, seatId }
 * userId is read from the verified JWT — no client-side spoofing possible.
 *
 * ─── CONCURRENCY DESIGN ──────────────────────────────────────────────────────
 * Uses SELECT … FOR UPDATE (pessimistic row-level locking) inside a transaction.
 * Any concurrent booking of the same seat is blocked until the first one commits.
 * ─────────────────────────────────────────────────────────────────────────────
 */
app.post('/api/book-seat', requireAuth, async (req, res) => {
  const { eventId, seatId } = req.body;
  const userId = req.userId; // injected by requireAuth middleware from JWT

  if (!eventId || !seatId) {
    return res.status(400).json({ error: 'eventId and seatId are required.' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Pessimistic row lock — blocks concurrent booking of the same seat
    const [seatRows] = await connection.query(
      `SELECT * FROM Seats WHERE seat_id = ? FOR UPDATE`,
      [seatId]
    );

    if (seatRows.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ error: 'Seat not found.' });
    }

    const seat = seatRows[0];

    // Check for existing confirmed booking for this event+seat
    const [existingBooking] = await connection.query(
      `SELECT booking_id FROM Bookings WHERE event_id = ? AND seat_id = ? AND status = 'Confirmed'`,
      [eventId, seatId]
    );

    if (existingBooking.length > 0 || seat.status !== 'Available') {
      await connection.rollback();
      connection.release();
      return res.status(409).json({
        error: '❌ Seat already taken. Please choose another seat.',
      });
    }

    const [insertResult] = await connection.query(
      `INSERT INTO Bookings (user_id, event_id, seat_id, status) VALUES (?, ?, ?, 'Confirmed')`,
      [userId, eventId, seatId]
    );

    // Manually update seat status (the TRIGGER fires on UPDATE, not INSERT)
    await connection.query(
      `UPDATE Seats SET status = 'Booked' WHERE seat_id = ?`,
      [seatId]
    );

    await connection.commit();

    return res.status(201).json({
      message:   '✅ Seat booked successfully!',
      bookingId: insertResult.insertId,
    });

  } catch (err) {
    console.error('[POST /api/book-seat] Transaction failed:', err);
    await connection.rollback();
    return res.status(500).json({ error: 'Booking failed. Please try again.' });
  } finally {
    connection.release();
  }
});


// ── Global Error Handler ──────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('[Unhandled Express Error]', err);
  res.status(500).json({ error: 'Internal server error.' });
});


// ── Start Server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`⚙️  Seat Booking API running → http://localhost:${PORT}`);
});

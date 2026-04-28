/**
 * db.js — MySQL Connection Pool
 *
 * Creates a mysql2/promise connection pool using environment variables.
 * The pool is exported as a singleton so every module shares connections.
 *
 * Why a pool (not a single connection)?
 *   - Pools reuse connections, reducing the overhead of creating/tearing
 *     down TCP sockets on every request.
 *   - Concurrent requests each get their own connection from the pool,
 *     avoiding blocking.
 *   - Pool size defaults to 10; this is sufficient for a class project.
 */

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '3306', 10),
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'seat_booking_db',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
});

export default pool;

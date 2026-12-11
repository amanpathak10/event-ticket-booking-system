const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

/** Opens SQLite, creates schema if needed, seeds the demo admin. */
function createDb(dbPath = process.env.DB_PATH || 'data.db') {
  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin'))
    );
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      venue TEXT NOT NULL,
      category TEXT NOT NULL,
      starts_at TEXT NOT NULL,
      ticket_price REAL NOT NULL CHECK (ticket_price >= 0),
      seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
      created_by INTEGER REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      tickets INTEGER NOT NULL CHECK (tickets >= 1),
      ticket_price REAL NOT NULL,
      total_price REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED','CANCELLED')),
      booked_at TEXT NOT NULL
    );
  `);
  // Demo admin (documented in README) — seeded once.
  const admin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@example.com');
  if (!admin) {
    db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run('Admin', 'admin@example.com', bcrypt.hashSync('admin123', 10), 'admin');
  }
  return db;
}
module.exports = { createDb };

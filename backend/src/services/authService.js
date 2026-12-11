const bcrypt = require('bcryptjs');
const { badRequest, conflict, ApiError } = require('../errors');
const { signToken } = require('../middleware/auth');

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

function register(db, { name, email, password } = {}) {
  if (!name?.trim() || !email?.trim() || !password) throw badRequest('Name, email and password are required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw badRequest('Invalid email address');
  if (password.length < 6) throw badRequest('Password must be at least 6 characters');
  const normalized = email.trim().toLowerCase();
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(normalized)) throw conflict('Email already registered');
  const info = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run(name.trim(), normalized, bcrypt.hashSync(password, 10));
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  return { token: signToken(user), user: publicUser(user) };
}

function login(db, { email, password } = {}) {
  if (!email || !password) throw badRequest('Email and password are required');
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) throw new ApiError(401, 'Invalid email or password');
  return { token: signToken(user), user: publicUser(user) };
}
module.exports = { register, login };

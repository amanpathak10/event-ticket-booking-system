const { Router } = require('express');
const { register, login } = require('../services/authService');
module.exports = (db) => {
  const r = Router();
  r.post('/register', (req, res, next) => { try { res.status(201).json(register(db, req.body)); } catch (e) { next(e); } });
  r.post('/login', (req, res, next) => { try { res.json(login(db, req.body)); } catch (e) { next(e); } });
  return r;
};

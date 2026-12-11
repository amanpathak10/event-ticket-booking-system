const { Router } = require('express');
const { requireAuth } = require('../middleware/auth');
const bookings = require('../services/bookingService');
module.exports = (db) => {
  const r = Router();
  r.use(requireAuth);
  r.get('/me', (req, res) => res.json(bookings.myBookings(db, req.user.id)));
  r.post('/:id/cancel', (req, res, next) => { try { res.json(bookings.cancelBooking(db, req.user.id, req.params.id)); } catch (e) { next(e); } });
  return r;
};

const { Router } = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const events = require('../services/eventService');
const bookings = require('../services/bookingService');

module.exports = (db) => {
  const r = Router();
  r.use(requireAuth);
  r.get('/', (req, res) => res.json(events.listUpcoming(db)));
  r.get('/search', (req, res, next) => { try { res.json(events.searchEvents(db, req.query)); } catch (e) { next(e); } });
  r.post('/', requireAdmin, (req, res, next) => { try { res.status(201).json(events.createEvent(db, req.user.id, req.body)); } catch (e) { next(e); } });
  r.put('/:id', requireAdmin, (req, res, next) => { try { res.json(events.updateEvent(db, req.params.id, req.body)); } catch (e) { next(e); } });
  r.delete('/:id', requireAdmin, (req, res, next) => { try { events.deleteEvent(db, req.params.id); res.status(204).send(); } catch (e) { next(e); } });
  r.post('/:id/add-seats', requireAdmin, (req, res, next) => { try { res.json(events.addSeats(db, req.params.id, req.body?.seats)); } catch (e) { next(e); } });
  r.post('/:id/book', (req, res, next) => { try { res.status(201).json(bookings.bookTickets(db, req.user.id, req.params.id, req.body?.tickets)); } catch (e) { next(e); } });
  return r;
};

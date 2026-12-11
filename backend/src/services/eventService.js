const { badRequest, notFound, conflict } = require('../errors');

const toEvent = (r) => r && ({
  id: r.id, eventCode: r.event_code, name: r.name, venue: r.venue, category: r.category,
  startsAt: r.starts_at, ticketPrice: r.ticket_price, seatsAvailable: r.seats_available,
});

/** Normalises camelCase/snake_case input and validates a full event payload. */
function validateEvent(input) {
  const e = {
    eventCode: input.eventCode ?? input.event_code,
    name: input.name, venue: input.venue, category: input.category,
    startsAt: input.startsAt ?? input.starts_at ?? input.date,
    ticketPrice: input.ticketPrice ?? input.ticket_price ?? input.price,
    seatsAvailable: input.seatsAvailable ?? input.seats_available ?? input.seats,
  };
  for (const [k, v] of Object.entries(e)) if (v === undefined || v === null || v === '') throw badRequest(`${k} is required`);
  if (Number.isNaN(Date.parse(e.startsAt))) throw badRequest('startsAt must be a valid date/time');
  e.startsAt = new Date(e.startsAt).toISOString();
  e.ticketPrice = Number(e.ticketPrice);
  if (!Number.isFinite(e.ticketPrice) || e.ticketPrice < 0) throw badRequest('ticketPrice must be a non-negative number');
  if (!Number.isInteger(e.seatsAvailable) || e.seatsAvailable < 0) throw badRequest('seatsAvailable must be a non-negative whole number');
  return e;
}

function assertCodeFree(db, code, exceptId) {
  const row = db.prepare('SELECT id FROM events WHERE event_code = ?').get(code);
  if (row && row.id !== exceptId) throw conflict(`Event code '${code}' already exists`);
}

function createEvent(db, userId, input) {
  const e = validateEvent(input || {});
  assertCodeFree(db, e.eventCode);
  const info = db.prepare(`INSERT INTO events (event_code,name,venue,category,starts_at,ticket_price,seats_available,created_by)
    VALUES (@eventCode,@name,@venue,@category,@startsAt,@ticketPrice,@seatsAvailable,@userId)`)
    .run({ ...e, userId });
  return toEvent(db.prepare('SELECT * FROM events WHERE id = ?').get(info.lastInsertRowid));
}

function getEventRow(db, id) {
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id);
  if (!row) throw notFound('Event not found');
  return row;
}

function listUpcoming(db) {
  return db.prepare('SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at')
    .all(new Date().toISOString()).map(toEvent);
}

function searchEvents(db, q = {}) {
  const clauses = ['starts_at > @now'];
  const params = { now: new Date().toISOString() };
  if (q.name) { clauses.push('LOWER(name) LIKE @name'); params.name = `%${q.name.toLowerCase()}%`; }
  if (q.venue) { clauses.push('LOWER(venue) LIKE @venue'); params.venue = `%${q.venue.toLowerCase()}%`; }
  if (q.category) { clauses.push('LOWER(category) = @category'); params.category = q.category.toLowerCase(); }
  const from = q.dateFrom ?? q.from, to = q.dateTo ?? q.to;
  if (from) { clauses.push('starts_at >= @from'); params.from = new Date(from).toISOString(); }
  if (to) { clauses.push('starts_at <= @to'); params.to = new Date(to).toISOString(); }
  if (q.minPrice !== undefined) { clauses.push('ticket_price >= @minPrice'); params.minPrice = Number(q.minPrice); }
  if (q.maxPrice !== undefined) { clauses.push('ticket_price <= @maxPrice'); params.maxPrice = Number(q.maxPrice); }
  return db.prepare(`SELECT * FROM events WHERE ${clauses.join(' AND ')} ORDER BY starts_at`).all(params).map(toEvent);
}

function updateEvent(db, id, input = {}) {
  const current = toEvent(getEventRow(db, id));
  const merged = validateEvent({ ...current, ...input });
  assertCodeFree(db, merged.eventCode, Number(id));
  db.prepare(`UPDATE events SET event_code=@eventCode,name=@name,venue=@venue,category=@category,
    starts_at=@startsAt,ticket_price=@ticketPrice,seats_available=@seatsAvailable WHERE id=@id`)
    .run({ ...merged, id: Number(id) });
  return toEvent(getEventRow(db, id));
}

function deleteEvent(db, id) {
  getEventRow(db, id);
  db.prepare('DELETE FROM events WHERE id = ?').run(id);
}

function addSeats(db, id, seats) {
  getEventRow(db, id);
  if (!Number.isInteger(seats) || seats < 1) throw badRequest('seats must be a positive whole number');
  db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(seats, id);
  return toEvent(getEventRow(db, id));
}
module.exports = { createEvent, listUpcoming, searchEvents, updateEvent, deleteEvent, addSeats, getEventRow, toEvent };

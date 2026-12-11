const { badRequest, notFound, forbidden } = require('../errors');
const { getEventRow } = require('./eventService');

const toBooking = (r) => ({
  id: r.id, userId: r.user_id, eventId: r.event_id, tickets: r.tickets,
  ticketPrice: r.ticket_price, totalPrice: r.total_price, status: r.status, bookedAt: r.booked_at,
  ...(r.event_name ? { eventName: r.event_name, venue: r.venue, startsAt: r.starts_at, eventCode: r.event_code } : {}),
});

function bookTickets(db, userId, eventId, tickets) {
  // Whole-number / minimum rule checked before touching seats.
  if (!Number.isInteger(tickets) || tickets < 1) throw badRequest('tickets must be a whole number of at least 1');
  const run = db.transaction(() => {
    const event = getEventRow(db, eventId);
    if (new Date(event.starts_at) <= new Date()) throw badRequest('Cannot book an event that has already started');
    if (tickets > event.seats_available) throw badRequest(`Only ${event.seats_available} seat(s) available`);
    db.prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ?').run(tickets, eventId);
    const info = db.prepare(`INSERT INTO bookings (user_id,event_id,tickets,ticket_price,total_price,status,booked_at)
      VALUES (?, ?, ?, ?, ?, 'CONFIRMED', ?)`)
      .run(userId, eventId, tickets, event.ticket_price, event.ticket_price * tickets, new Date().toISOString());
    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(info.lastInsertRowid);
  });
  return toBooking(run());
}

function myBookings(db, userId) {
  return db.prepare(`SELECT b.*, e.name AS event_name, e.venue, e.starts_at, e.event_code
    FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.user_id = ? ORDER BY b.booked_at DESC`)
    .all(userId).map(toBooking);
}

function cancelBooking(db, userId, bookingId) {
  const run = db.transaction(() => {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!booking) throw notFound('Booking not found');
    if (booking.user_id !== userId) throw forbidden('Only the user who made this booking can cancel it');
    if (booking.status === 'CANCELLED') throw badRequest('Booking is already cancelled');
    const event = getEventRow(db, booking.event_id);
    if (new Date(event.starts_at) <= new Date()) throw badRequest('Cannot cancel after the event has started');
    db.prepare("UPDATE bookings SET status = 'CANCELLED' WHERE id = ?").run(bookingId);
    db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(booking.tickets, booking.event_id);
    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  });
  return toBooking(run());
}
module.exports = { bookTickets, myBookings, cancelBooking };

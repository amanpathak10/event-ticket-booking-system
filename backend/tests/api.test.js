const request = require('supertest');
const { createApp } = require('../src/app');

const future = (days = 7) => new Date(Date.now() + days * 864e5).toISOString();
const past = () => new Date(Date.now() - 864e5).toISOString();
let app, adminToken, userToken, otherToken;

async function register(email) {
  const res = await request(app).post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'secret123' });
  expect(res.status).toBe(201);
  return res.body.token;
}
async function createEvent(overrides = {}) {
  const res = await request(app).post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ eventCode: 'EVT-1', name: 'Rock Night', venue: 'City Arena', category: 'Concert',
      startsAt: future(), ticketPrice: 500, seatsAvailable: 10, ...overrides });
  expect(res.status).toBe(201);
  return res.body;
}

beforeEach(async () => {
  app = createApp(':memory:');
  const login = await request(app).post('/api/auth/login')
    .send({ email: 'admin@example.com', password: 'admin123' });
  expect(login.status).toBe(200);
  adminToken = login.body.token;
  userToken = await register('user@example.com');
  otherToken = await register('other@example.com');
});

describe('auth', () => {
  test('register returns token and user without password', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Aman', email: 'aman@example.com', password: 'secret123' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({ email: 'aman@example.com', role: 'user' });
    expect(res.body.user.password).toBeUndefined();
  });
  test('duplicate email rejected', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'X', email: 'user@example.com', password: 'secret123' });
    expect(res.status).toBe(409);
  });
  test('login rejects wrong password', async () => {
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'user@example.com', password: 'wrong-pass' });
    expect(res.status).toBe(401);
  });
  test('protected route requires token', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
  });
  test('seeded admin can login with admin role', async () => {
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'admin123' });
    expect(res.body.user.role).toBe('admin');
  });
});

describe('events', () => {
  test('admin creates event; non-admin cannot', async () => {
    const ev = await createEvent();
    expect(ev).toMatchObject({ eventCode: 'EVT-1', seatsAvailable: 10, ticketPrice: 500 });
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventCode: 'EVT-2', name: 'X', venue: 'Y', category: 'Sports', startsAt: future(), ticketPrice: 100, seatsAvailable: 5 });
    expect(res.status).toBe(403);
  });
  test('duplicate event code rejected on create and update', async () => {
    await createEvent();
    const dup = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT-1', name: 'Other', venue: 'V', category: 'Sports', startsAt: future(), ticketPrice: 100, seatsAvailable: 5 });
    expect(dup.status).toBe(409);
    const second = await createEvent({ eventCode: 'EVT-2', name: 'Second' });
    const upd = await request(app).put(`/api/events/${second.id}`).set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT-1' });
    expect(upd.status).toBe(409);
  });
  test('list shows upcoming only', async () => {
    await createEvent();
    await createEvent({ eventCode: 'OLD', name: 'Old Show', startsAt: past() });
    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    expect(res.body.map(e => e.eventCode)).toEqual(['EVT-1']);
  });
  test('search by name, venue, category, date and price range', async () => {
    await createEvent();
    await createEvent({ eventCode: 'EVT-9', name: 'Tech Summit', venue: 'Expo Hall', category: 'Conference', ticketPrice: 2000, startsAt: future(30) });
    const auth = { Authorization: `Bearer ${userToken}` };
    expect((await request(app).get('/api/events/search?name=rock').set(auth)).body).toHaveLength(1);
    expect((await request(app).get('/api/events/search?venue=expo').set(auth)).body[0].eventCode).toBe('EVT-9');
    expect((await request(app).get('/api/events/search?category=Concert').set(auth)).body).toHaveLength(1);
    expect((await request(app).get('/api/events/search?minPrice=1000&maxPrice=3000').set(auth)).body).toHaveLength(1);
    const from = future(20), to = future(40);
    expect((await request(app).get(`/api/events/search?dateFrom=${from}&dateTo=${to}`).set(auth)).body).toHaveLength(1);
  });
  test('admin updates and deletes; non-admin cannot', async () => {
    const ev = await createEvent();
    const upd = await request(app).put(`/api/events/${ev.id}`).set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 750 });
    expect(upd.body.ticketPrice).toBe(750);
    expect((await request(app).delete(`/api/events/${ev.id}`).set('Authorization', `Bearer ${userToken}`)).status).toBe(403);
    expect((await request(app).delete(`/api/events/${ev.id}`).set('Authorization', `Bearer ${adminToken}`)).status).toBe(204);
  });
  test('admin adds seats; invalid seat count rejected', async () => {
    const ev = await createEvent();
    const res = await request(app).post(`/api/events/${ev.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`).send({ seats: 50 });
    expect(res.body.seatsAvailable).toBe(60);
    expect((await request(app).post(`/api/events/${ev.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`).send({ seats: 0 })).status).toBe(400);
    expect((await request(app).post(`/api/events/${ev.id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`).send({ seats: 5 })).status).toBe(403);
  });
});

describe('bookings', () => {
  test('booking decreases seats and snapshots total price', async () => {
    const ev = await createEvent();
    const res = await request(app).post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`).send({ tickets: 2 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ tickets: 2, ticketPrice: 500, totalPrice: 1000, status: 'CONFIRMED' });
    expect(res.body.bookedAt).toBeTruthy();
    const list = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    expect(list.body[0].seatsAvailable).toBe(8);
    // Price change afterwards must not alter the stored booking.
    await request(app).put(`/api/events/${ev.id}`).set('Authorization', `Bearer ${adminToken}`).send({ ticketPrice: 900 });
    const mine = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${userToken}`);
    expect(mine.body[0].totalPrice).toBe(1000);
  });
  test.each([0, -1, 1.5, 'two', 11])('invalid ticket count %p rejected, seats unchanged', async (tickets) => {
    const ev = await createEvent();
    const res = await request(app).post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`).send({ tickets });
    expect(res.status).toBe(400);
    const list = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    expect(list.body[0].seatsAvailable).toBe(10);
  });
  test('past event cannot be booked', async () => {
    const ev = await createEvent({ startsAt: past() });
    const res = await request(app).post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 });
    expect(res.status).toBe(400);
  });
  test('my bookings only returns own bookings', async () => {
    const ev = await createEvent();
    await request(app).post(`/api/events/${ev.id}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 });
    expect((await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${userToken}`)).body).toHaveLength(1);
    expect((await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${otherToken}`)).body).toHaveLength(0);
  });
  test('cancel returns seats; only owner; no double cancel', async () => {
    const ev = await createEvent();
    const booking = (await request(app).post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`).send({ tickets: 3 })).body;
    expect((await request(app).post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${otherToken}`)).status).toBe(403);
    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.body.status).toBe('CANCELLED');
    const list = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    expect(list.body[0].seatsAvailable).toBe(10);
    expect((await request(app).post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)).status).toBe(400);
  });
  test('cannot cancel after event starts', async () => {
    const ev = await createEvent({ startsAt: future(1) });
    const booking = (await request(app).post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 })).body;
    await request(app).put(`/api/events/${ev.id}`).set('Authorization', `Bearer ${adminToken}`).send({ startsAt: past() });
    expect((await request(app).post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)).status).toBe(400);
  });
  test('booking unknown event is 404', async () => {
    expect((await request(app).post('/api/events/9999/book')
      .set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 })).status).toBe(404);
  });
});

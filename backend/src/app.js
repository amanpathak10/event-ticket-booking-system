const express = require('express');
const cors = require('cors');
const { createDb } = require('./db');
const { ApiError } = require('./errors');

function createApp(dbPath) {
  const db = createDb(dbPath);
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', require('./routes/auth')(db));
  app.use('/api/events', require('./routes/events')(db));
  app.use('/api/bookings', require('./routes/bookings')(db));
  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  // Central error handler: ApiError carries its HTTP status.
  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err instanceof ApiError) return res.status(err.status).json({ error: err.message });
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  });
  app.locals.db = db;
  return app;
}
module.exports = { createApp };

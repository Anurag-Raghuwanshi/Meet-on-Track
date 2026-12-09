const os = require('node:os');
const path = require('node:path');
const express = require('express');
const { initDatabase } = require('./src/db/database');
const { seedDatabase } = require('./src/db/seed');
const { createTrainService } = require('./src/services/trainService');
const { createTrainsRouter } = require('./src/routes/trains');
const { createMeetPointRouter } = require('./src/routes/meetPoint');
const { createMeetupsRouter } = require('./src/routes/meetups');
const { createPlannerRouter } = require('./src/routes/planner');
const { createTripsRouter } = require('./src/routes/trips');
const { createLiveHub } = require('./src/services/liveHub');
const { writeLimits } = require('./src/middleware/protect');
const { prepareDatabase, cleanupOldData } = require('./src/db/timetable');

const PRODUCTION = () => process.env.NODE_ENV === 'production';

function createApp(options = {}) {
  const db = initDatabase(options.dbPath);
  seedDatabase(db);

  const trainService = createTrainService(db);
  const liveHub = createLiveHub();
  const app = express();

  // On a host such as Render the app sits behind a proxy; this gives each visitor's real address.
  if (PRODUCTION()) app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '1mb' }));
  // Each visitor may write only so many times in 10 minutes (no limit on reading).
  app.use('/api', writeLimits(options.limits));

  app.get('/api/health', (req, res) => {
    const stationCount = db.prepare('SELECT COUNT(*) AS count FROM stations').get().count;
    const trainCount = db.prepare('SELECT COUNT(*) AS count FROM trains').get().count;
    const meetupCount = db.prepare('SELECT COUNT(*) AS count FROM saved_meetups').get().count;
    res.json({
      status: 'ok',
      service: 'meet-on-track',
      database: {
        connected: true,
        stations: stationCount,
        trains: trainCount,
        saved_meetups: meetupCount,
      },
      timestamp: new Date().toISOString(),
    });
  });

  // Wi-Fi (LAN) addresses of this computer, so a meetup link can be opened
  // from a friend's phone on the same network.
  app.get('/api/network', (req, res) => {
    const addresses = [];
    if (PRODUCTION()) return res.json({ addresses, port: null }); // never show a server's own addresses
    for (const list of Object.values(os.networkInterfaces())) {
      for (const a of list || []) {
        if (a.family === 'IPv4' && !a.internal) addresses.push(a.address);
      }
    }
    res.json({ addresses, port: req.socket.localPort });
  });

  app.use('/api', createTrainsRouter(trainService));
  app.use('/api/meet-point', createMeetPointRouter(trainService));
  app.use('/api/meetups', createMeetupsRouter(trainService, liveHub));
  app.use('/api/planner', createPlannerRouter(trainService));
  app.use('/api/trips', createTripsRouter(trainService, liveHub));

  const publicDir = path.join(__dirname, 'public');
  const homePage = path.join(publicDir, 'simple.html');
  const detailsPage = path.join(publicDir, 'index.html');

  // Home page for travellers (plain words, Hindi / English).
  app.get(['/', '/simple'], (req, res) => res.sendFile(homePage));
  // Detailed journey view: diagrams, planner, trains, meetup rooms.
  app.get('/details', (req, res) => res.sendFile(detailsPage));
  app.get('/meetup/:id', (req, res) => res.sendFile(detailsPage));
  // Live Train Status: one train's live status, and shared journeys friends can track.
  const trackPage = path.join(publicDir, 'track.html');
  app.get(['/track', '/trip/:id'], (req, res) => res.sendFile(trackPage));
  // What is collected, why, and for how long.
  app.get('/privacy', (req, res) => res.sendFile(path.join(publicDir, 'privacy.html')));

  app.use(express.static(publicDir, { index: false }));

  app.use('/api', (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
  });

  app.use((err, req, res, _next) => {
    // Mistakes in the request itself (broken JSON, body too large) are the client's error, not a server crash.
    const status = Number(err.status || err.statusCode);
    if (status >= 400 && status < 500) {
      const text = err.type === 'entity.too.large'
        ? 'Request is too large (limit is 1 MB)'
        : err.type === 'entity.parse.failed'
          ? 'Request body is not valid JSON'
          : err.expose ? err.message : 'Bad request';
      return res.status(status).json({ error: text });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return { app, db, trainService, liveHub };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3456);
  // A new server has no database yet: unpack the shipped all-India timetable first.
  if (prepareDatabase()) console.log('Database created from data/timetable.sqlite.gz');
  const { app, db } = createApp();
  // Shared journeys and meetup rooms are removed once they are old (see /privacy).
  const cleanup = () => {
    try {
      const gone = cleanupOldData(db);
      if (gone.trips || gone.meetups) console.log(`Removed old data: ${gone.trips} journeys, ${gone.meetups} meetups`);
    } catch (err) { console.error('cleanup failed', err); }
  };
  cleanup();
  setInterval(cleanup, 60 * 60 * 1000).unref();
  app.listen(port, () => {
    console.log(`Meet on Track server running at http://localhost:${port}`);
  });
}

module.exports = { createApp };

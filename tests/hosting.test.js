// Checks for running on the public internet: admin-only routes, write limits,
// the shipped timetable, removal of old shared data, and the privacy page.
const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { createApp } = require('../server');
const { prepareDatabase, cleanupOldData, SHIPPED } = require('../src/db/timetable');

async function start(options) {
  const made = createApp({ dbPath: ':memory:', ...options });
  const server = http.createServer(made.app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (url, opts = {}) => {
    const res = await fetch(base + url, { headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) }, ...opts, ...(opts.headers ? { headers: { 'Content-Type': 'application/json', ...opts.headers } } : {}) });
    const type = res.headers.get('content-type') || '';
    return { status: res.status, body: type.includes('json') ? await res.json() : await res.text() };
  };
  return { ...made, call, stop: () => new Promise((r) => server.close(r)) };
}

const NEW_TRAIN = {
  train_number: '99001',
  name: 'Test Express',
  stops: [
    { station_code: 'INDB', arrival_time: '06:00', departure_time: '06:00', day_offset: 1, distance_km: 0 },
    { station_code: 'BPL', arrival_time: '09:00', departure_time: '09:05', day_offset: 1, distance_km: 190 },
  ],
};

describe('Hosting: admin-only changes to trains', () => {
  const saved = { env: process.env.NODE_ENV, key: process.env.ADMIN_KEY };
  let s;
  before(async () => { s = await start(); });
  after(async () => { await s.stop(); s.db.close(); });
  afterEach(() => {
    if (saved.env === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = saved.env;
    if (saved.key === undefined) delete process.env.ADMIN_KEY; else process.env.ADMIN_KEY = saved.key;
  });

  it('on the public site, adding a train or changing a delay is refused without the admin key', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ADMIN_KEY;
    const add = await s.call('/api/trains', { method: 'POST', body: JSON.stringify(NEW_TRAIN) });
    assert.equal(add.status, 403);
    process.env.ADMIN_KEY = 'secret-key-123';
    const delay = await s.call('/api/trains/12951/delay', { method: 'PATCH', body: JSON.stringify({ delay_minutes: 30 }), headers: { 'X-Admin-Key': 'wrong' } });
    assert.equal(delay.status, 403);
  });

  it('the admin key allows the change', async () => {
    process.env.NODE_ENV = 'production';
    process.env.ADMIN_KEY = 'secret-key-123';
    const delay = await s.call('/api/trains/12951/delay', { method: 'PATCH', body: JSON.stringify({ delay_minutes: 30 }), headers: { 'X-Admin-Key': 'secret-key-123' } });
    assert.equal(delay.status, 200);
    assert.equal(delay.body.train.delay_minutes, 30);
  });

  it('the server never shows its own network addresses on the public site', async () => {
    process.env.NODE_ENV = 'production';
    const net = await s.call('/api/network');
    assert.deepEqual(net.body.addresses, []);
  });
});

describe('Hosting: write limits and pages', () => {
  let s;
  before(async () => { s = await start({ limits: { writes: 3 } }); });
  after(async () => { await s.stop(); s.db.close(); });

  it('a visitor who writes too often gets "too many requests", reading still works', async () => {
    const body = JSON.stringify({ traveller_name: 'Test', train_number: '12951' });
    const codes = [];
    for (let i = 0; i < 4; i++) codes.push((await s.call('/api/trips', { method: 'POST', body })).status);
    assert.deepEqual(codes, [201, 201, 201, 429]);
    assert.equal((await s.call('/api/health')).status, 200);
  });

  it('the privacy page is served', async () => {
    const page = await s.call('/privacy');
    assert.equal(page.status, 200);
    assert.match(page.body, /What we collect/);
  });
});

describe('Hosting: shipped timetable and old data', () => {
  it('a new server unpacks the all-India timetable', () => {
    assert.ok(fs.existsSync(SHIPPED), 'data/timetable.sqlite.gz should be in the repository');
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mot-')), 'db.sqlite');
    assert.equal(prepareDatabase(file), true);
    assert.equal(prepareDatabase(file), false); // an existing database is never replaced
    const db = new DatabaseSync(file, { readOnly: true });
    assert.ok(db.prepare('SELECT COUNT(*) AS c FROM trains').get().c > 5000);
    assert.equal(db.prepare('SELECT COUNT(*) AS c FROM trips').get().c, 0); // no user data shipped
    db.close();
  });

  it('old shared journeys and meetup rooms are removed', () => {
    const { db } = createApp({ dbPath: ':memory:' });
    db.prepare("INSERT INTO trips (id, traveller_name, train_number, start_date, created_at) VALUES ('old1', 'A', '12951', '2026-01-01', datetime('now', '-5 days'))").run();
    db.prepare("INSERT INTO trips (id, traveller_name, train_number, start_date) VALUES ('new1', 'B', '12951', '2026-01-01')").run();
    db.prepare("INSERT INTO trip_watchers (id, trip_id, name) VALUES ('w1', 'old1', 'Mummy')").run();
    const gone = cleanupOldData(db);
    assert.equal(gone.trips, 1);
    assert.deepEqual(db.prepare('SELECT id FROM trips').all().map((r) => r.id), ['new1']);
    assert.equal(db.prepare('SELECT COUNT(*) AS c FROM trip_watchers').get().c, 0);
    db.close();
  });
});

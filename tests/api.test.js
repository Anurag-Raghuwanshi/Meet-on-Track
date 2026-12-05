const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../server');

let server;
let baseUrl;
let dbRef;

async function reqJson(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe('Meet on Track REST API + SQLite integration', () => {
  before(async () => {
    const { app, db } = createApp({ dbPath: ':memory:' });
    dbRef = db;
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    dbRef.close();
  });

  it('GET /api/health returns database counts', async () => {
    const { status, body } = await reqJson('/api/health');
    assert.equal(status, 200);
    assert.equal(body.status, 'ok');
    assert.ok(body.database.stations >= 30);
    assert.ok(body.database.trains >= 14);
  });

  it('GET /api/trains?q=Rajdhani filters seeded trains', async () => {
    const { status, body } = await reqJson('/api/trains?q=Rajdhani');
    assert.equal(status, 200);
    assert.ok(body.count >= 4);
  });

  it('POST /api/meet-point/calculate computes crossing and snapshot endpoint tracks positions', async () => {
    const { status, body } = await reqJson('/api/meet-point/calculate', {
      method: 'POST',
      body: JSON.stringify({
        train_a: '12007',
        train_b: '12008',
        date_a: '2026-11-27',
        date_b: '2026-11-27',
        person_a: 'Rohan',
        person_b: 'Ananya',
      }),
    });
    assert.equal(status, 200);
    assert.ok(body.verdict.primaryMeet);

    const meetMs = body.verdict.primaryMeet.meetMs;
    const snap = await reqJson(
      `/api/meet-point/snapshot?train_a=12007&train_b=12008&date_a=2026-11-27&date_b=2026-11-27&timestamp_ms=${meetMs}`
    );
    assert.equal(snap.status, 200);
    assert.ok(Math.abs(snap.body.posA.lat - snap.body.posB.lat) < 0.05);
  });

  it('GET /api/routes/check and GET /api/trains/:id/route return route matches and segments', async () => {
    const routeCheck = await reqJson('/api/routes/check?from=MMCT&to=NDLS');
    assert.equal(routeCheck.status, 200);
    assert.equal(routeCheck.body.mode, 'POINT_TO_POINT');
    assert.ok(routeCheck.body.count >= 2);
    assert.ok(routeCheck.body.trains.some((t) => t.train_number === '12951'));

    const singleCheck = await reqJson('/api/routes/check?from=BPL');
    assert.equal(singleCheck.status, 200);
    assert.equal(singleCheck.body.mode, 'STATION_PASSING');
    assert.ok(singleCheck.body.count >= 4);

    const routeDetails = await reqJson('/api/trains/12951/route');
    assert.equal(routeDetails.status, 200);
    assert.equal(routeDetails.body.route.train_number, '12951');
    assert.ok(routeDetails.body.route.segments.length >= 5);
    assert.ok(routeDetails.body.route.segments[0].avg_speed_kmh > 0);
  });

  it('POST /api/trains creates custom train and PATCH /api/trains/:id/delay updates delay', async () => {
    const createRes = await reqJson('/api/trains', {
      method: 'POST',
      body: JSON.stringify({
        train_number: '22999',
        name: 'API Custom Special',
        type: 'Superfast',
        stops: [
          { station_code: 'CSMT', arrival_time: '07:00', departure_time: '07:00', day_offset: 1, distance_km: 0 },
          { station_code: 'PUNE', arrival_time: '10:30', departure_time: '10:30', day_offset: 1, distance_km: 192 },
        ],
      }),
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.train.train_number, '22999');

    const patchRes = await reqJson('/api/trains/22999/delay', {
      method: 'PATCH',
      body: JSON.stringify({ delay_minutes: 25 }),
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.train.delay_minutes, 25);
  });

  it('POST/GET/CHECKIN/DELETE /api/meetups persists rooms in SQLite', async () => {
    const created = await reqJson('/api/meetups', {
      method: 'POST',
      body: JSON.stringify({
        person_a_name: 'Aarav',
        person_a_train: '12951',
        person_a_date: '2026-11-27',
        person_b_name: 'Meera',
        person_b_train: '12952',
        person_b_date: '2026-11-27',
      }),
    });
    assert.equal(created.status, 201);
    const id = created.body.meetup.id;

    const checkin = await reqJson(`/api/meetups/${id}/checkins`, {
      method: 'POST',
      body: JSON.stringify({
        person_name: 'Aarav',
        coach_seat: 'B4-32',
        status_text: 'Passing Ratlam!',
      }),
    });
    assert.equal(checkin.status, 201);

    const fetched = await reqJson(`/api/meetups/${id}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.meetup.checkins.length, 1);
    assert.equal(fetched.body.meetup.checkins[0].coach_seat, 'B4-32');

    const del = await reqJson(`/api/meetups/${id}`, { method: 'DELETE' });
    assert.equal(del.status, 200);
    assert.equal(del.body.deleted, true);
  });
});

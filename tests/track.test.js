const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../server');
const { buildTrainTimeline } = require('../src/services/meetEngine');

const DATE = '2026-12-01';
let server;
let baseUrl;
let dbRef;
let ts;
let timeline; // 12951 on DATE, on time

async function reqJson(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, { headers: { 'Content-Type': 'application/json' }, ...options });
  return { status: res.status, body: await res.json() };
}

const stop = (code) => timeline.stops.find((s) => s.station_code === code);

describe('Live Train Status + shared journeys', () => {
  before(async () => {
    const { app, db, trainService } = createApp({ dbPath: ':memory:' });
    dbRef = db;
    ts = trainService;
    timeline = buildTrainTimeline(ts.getTrainWithStops('12951'), DATE, 0);
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    dbRef.close();
  });

  it('live status: before departure the train has not started', async () => {
    const { status, body } = await reqJson(`/api/trains/12951/live?date=${DATE}&delay=0&at=${timeline.startMs - 3600000}`);
    assert.equal(status, 200);
    assert.equal(body.state, 'NOT_STARTED');
    assert.ok(body.stops.every((s) => s.state === 'upcoming' || s.state === 'here'));
    assert.equal(body.nextStop.code, body.stops[0].code === body.currentStop ? body.stops[1].code : body.stops[0].code);
  });

  it('live status: between two stations it is RUNNING with stop states and ETA', async () => {
    const brc = stop('BRC');
    const rtm = stop('RTM');
    const at = Math.round((brc.depMs + rtm.arrMs) / 2);
    const { body } = await reqJson(`/api/trains/12951/live?date=${DATE}&delay=0&at=${at}`);
    assert.equal(body.state, 'RUNNING');
    assert.equal(body.position.from, 'BRC');
    assert.equal(body.position.to, 'RTM');
    assert.equal(body.nextStop.code, 'RTM');
    assert.equal(body.nextStop.eta_minutes, Math.round((rtm.arrMs - at) / 60000));
    assert.equal(body.stops.find((s) => s.code === 'BRC').state, 'departed');
    assert.equal(body.stops.find((s) => s.code === 'NDLS').state, 'upcoming');
    assert.ok(body.position.progressPct > 0 && body.position.progressPct < 100);
    assert.ok(body.remainingKm > 0);
  });

  it('live status: a delay shifts expected times but not scheduled ones', async () => {
    const at = stop('BRC').depMs;
    const { body } = await reqJson(`/api/trains/12951/live?date=${DATE}&delay=20&at=${at}`);
    const rtm = body.stops.find((s) => s.code === 'RTM');
    assert.equal(body.delayMinutes, 20);
    assert.equal(body.delayText, '20 min late');
    assert.notEqual(rtm.expected_arrival, rtm.scheduled_arrival);
    assert.equal(rtm.arrMs - stop('RTM').arrMs, 20 * 60000);
  });

  it('live status: after the last station the train has arrived', async () => {
    const { body } = await reqJson(`/api/trains/12951/live?date=${DATE}&delay=0&at=${timeline.endMs + 600000}`);
    assert.equal(body.state, 'ARRIVED');
    assert.ok(body.stops.every((s) => s.state === 'departed'));
    assert.equal(body.nextStop, null);
  });

  it('live status: unknown train is 404', async () => {
    const { status } = await reqJson('/api/trains/99999/live');
    assert.equal(status, 404);
  });

  it('trips: create, validate pickup station, read back', async () => {
    const bad = await reqJson('/api/trips', { method: 'POST', body: JSON.stringify({ traveller_name: 'Test', train_number: '12951', start_date: DATE, pickup_station: 'HWH' }) });
    assert.equal(bad.status, 400);
    const missing = await reqJson('/api/trips', { method: 'POST', body: JSON.stringify({ traveller_name: 'Test', train_number: '99999' }) });
    assert.equal(missing.status, 404);

    const created = await reqJson('/api/trips', {
      method: 'POST',
      body: JSON.stringify({ traveller_name: 'Test Traveller', train_number: '12951', start_date: DATE, pickup_station: 'KOTA', coach_seat: 'B4-32' }),
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.trip.traveller_name, 'Test Traveller');
    assert.equal(created.body.trip.coach_seat, 'B4-32');
    assert.equal(created.body.pickup.code, 'KOTA');
    assert.equal(created.body.gps, null);
    assert.equal(created.body.trip.demo, false);

    const got = await reqJson(`/api/trips/${created.body.trip.id}`);
    assert.equal(got.status, 200);
    assert.equal(got.body.trip.id, created.body.trip.id);
    assert.equal(got.body.live.train.number, '12951');
  });

  it('trips: a GPS position at a station sets the delay and friends get it live', async () => {
    const { body: created } = await reqJson('/api/trips', {
      method: 'POST',
      body: JSON.stringify({ traveller_name: 'Test Traveller', train_number: '12951', start_date: DATE }),
    });
    const id = created.trip.id;

    // A friend opens the live stream.
    const controller = new AbortController();
    const stream = await fetch(`${baseUrl}/api/trips/${id}/stream`, { signal: controller.signal });
    assert.equal(stream.status, 200);
    const reader = stream.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    const waitFor = async (needle) => {
      while (!text.includes(needle)) {
        const { value, done } = await reader.read();
        if (done) break;
        text += decoder.decode(value);
      }
    };
    await waitFor('event: hello');

    // Traveller is at Vadodara, 25 minutes behind schedule.
    const brc = stop('BRC');
    const loc = await reqJson(`/api/trips/${id}/location`, {
      method: 'POST',
      body: JSON.stringify({ lat: brc.lat, lng: brc.lng, accuracy: 15, timestamp_ms: brc.depMs + 25 * 60000 }),
    });
    assert.equal(loc.status, 200);
    assert.equal(loc.body.estimate.onRoute, true);
    assert.ok(Math.abs(loc.body.live.delayMinutes - 25) <= 2, `delay ${loc.body.live.delayMinutes}`);
    assert.ok(loc.body.gps);
    assert.equal(loc.body.trip.demo, true);

    await waitFor('event: update');
    assert.ok(text.includes(`"id":"${id}"`));

    // The friend chooses where to pick up; everyone sees it.
    const pick = await reqJson(`/api/trips/${id}/pickup`, { method: 'PATCH', body: JSON.stringify({ pickup_station: 'RTM' }) });
    assert.equal(pick.status, 200);
    assert.equal(pick.body.pickup.code, 'RTM');
    assert.equal(pick.body.pickup.state, 'upcoming');
    assert.ok(pick.body.pickup.eta_minutes > 0);
    const badPick = await reqJson(`/api/trips/${id}/pickup`, { method: 'PATCH', body: JSON.stringify({ pickup_station: 'HWH' }) });
    assert.equal(badPick.status, 400);

    // Ending the share tells the friend and removes the trip.
    const del = await reqJson(`/api/trips/${id}`, { method: 'DELETE' });
    assert.equal(del.status, 200);
    await waitFor('event: ended');
    controller.abort();
    const gone = await reqJson(`/api/trips/${id}`);
    assert.equal(gone.status, 404);
  });

  it('pages: /track and /trip/:id serve the tracking page', async () => {
    for (const p of ['/track', '/trip/abcd1234']) {
      const res = await fetch(`${baseUrl}${p}`);
      assert.equal(res.status, 200);
      assert.ok((await res.text()).includes('track.js'));
    }
  });
});

describe('Station to station search and data import', () => {
  let srv;
  let url;
  let db2;
  let svc;

  before(async () => {
    const { app, db, trainService } = createApp({ dbPath: ':memory:' });
    db2 = db;
    svc = trainService;
    srv = http.createServer(app);
    await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${srv.address().port}`;
  });

  after(async () => {
    srv.closeAllConnections();
    await new Promise((resolve) => srv.close(resolve));
    db2.close();
  });

  it('Indore to Bhopal lists the trains between the two stations, in both directions', async () => {
    const go = await (await fetch(`${url}/api/routes/check?from=INDB&to=BPL`)).json();
    const nums = go.trains.map((t) => t.train_number).sort();
    assert.deepEqual(nums, ['19303', '19323', '20911']);
    const vb = go.trains.find((t) => t.train_number === '20911');
    assert.equal(vb.from_departure, '06:10');
    assert.equal(vb.to_arrival, '09:10');
    assert.equal(vb.duration_minutes, 180);

    const back = await (await fetch(`${url}/api/routes/check?from=BPL&to=INDB`)).json();
    assert.deepEqual(back.trains.map((t) => t.train_number).sort(), ['19304', '19324', '20912']);
    const night = back.trains.find((t) => t.train_number === '19304');
    assert.equal(night.to_day - night.from_day, 1);
  });

  it('the seed only adds what is missing and can run again safely', () => {
    const { seedDatabase } = require('../src/db/seed');
    const count = () => db2.prepare('SELECT COUNT(*) AS c FROM train_stops').get().c;
    const before = count();
    seedDatabase(db2);
    seedDatabase(db2);
    assert.equal(count(), before);
  });

  it('the train list gives origin and destination for every train', () => {
    const list = svc.listTrains();
    assert.ok(list.length >= 24);
    for (const t of list) {
      assert.ok(t.origin_code && t.destination_code && t.origin_name && t.destination_name, t.train_number);
      assert.ok(t.stop_count >= 2);
    }
    const vb = list.find((t) => t.train_number === '20911');
    assert.equal(vb.origin_code, 'INDB');
    assert.equal(vb.destination_code, 'NGP');
    assert.equal(vb.total_distance_km, 642);
  });
});

describe('Family sharing and offline position', () => {
  let srv;
  let url;
  let db3;

  before(async () => {
    const { app, db } = createApp({ dbPath: ':memory:' });
    db3 = db;
    srv = http.createServer(app);
    await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${srv.address().port}`;
  });

  after(async () => {
    srv.closeAllConnections();
    await new Promise((resolve) => srv.close(resolve));
    db3.close();
  });

  const call = async (path, method = 'GET', body) => {
    const res = await fetch(`${url}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, body: await res.json() };
  };

  it('friends say which station they are coming to, and everyone sees when they leave home', async () => {
    const { body: trip } = await call('/api/trips', 'POST', { traveller_name: 'Test Traveller', train_number: '12951', start_date: DATE });
    const id = trip.trip.id;
    assert.deepEqual(trip.watchers, []);

    const noName = await call(`/api/trips/${id}/watchers`, 'POST', { pickup_station: 'RTM' });
    assert.equal(noName.status, 400);
    const badStation = await call(`/api/trips/${id}/watchers`, 'POST', { name: 'Test Friend', pickup_station: 'HWH' });
    assert.equal(badStation.status, 400);

    const a = await call(`/api/trips/${id}/watchers`, 'POST', { name: 'Test Friend', pickup_station: 'RTM', travel_minutes: 30 });
    assert.equal(a.status, 201);
    assert.ok(a.body.watcher_id);
    const w = a.body.watchers.find((x) => x.id === a.body.watcher_id);
    assert.equal(w.station_name, 'Ratlam Jn');
    // Leave = arrival - (30 min travel + 10 min spare).
    const rtm = a.body.live.stops.find((s) => s.code === 'RTM');
    const [hh, mm] = w.leave_at.split(':').map(Number);
    const leaveMin = hh * 60 + mm;
    const arrMin = new Date(rtm.arrMs).getUTCHours() * 60 + new Date(rtm.arrMs).getUTCMinutes();
    assert.equal((arrMin - leaveMin + 1440) % 1440, 40);

    // Same person updates their choice instead of being added twice.
    const b = await call(`/api/trips/${id}/watchers`, 'POST', { id: a.body.watcher_id, name: 'Test Friend', pickup_station: 'KOTA', travel_minutes: 15 });
    assert.equal(b.status, 200);
    assert.equal(b.body.watchers.length, 1);
    assert.equal(b.body.watchers[0].pickup_station, 'KOTA');

    const c = await call(`/api/trips/${id}/watchers`, 'POST', { name: 'Second Friend' });
    assert.equal(c.body.watchers.length, 2);
    assert.equal(c.body.watchers[1].station_name, null);

    const del = await call(`/api/trips/${id}/watchers/${c.body.watcher_id}`, 'DELETE');
    assert.equal(del.status, 200);
    assert.equal((await call(`/api/trips/${id}`)).body.watchers.length, 1);

    // Ending the journey removes the watchers too.
    await call(`/api/trips/${id}`, 'DELETE');
    assert.equal(db3.prepare('SELECT COUNT(*) AS c FROM trip_watchers').get().c, 0);
  });

  it('the offline position on the phone matches the server', async () => {
    // track-extras.js is browser code; load its recompute() with a tiny fake page.
    const fs = require('node:fs');
    const vm = require('node:vm');
    const el = () => ({ addEventListener() {}, classList: { toggle() {}, add() {}, remove() {} }, dataset: {}, style: {} });
    const sandbox = {
      window: {},
      document: { getElementById: el, querySelectorAll: () => [], addEventListener() {}, visibilityState: 'visible' },
      navigator: {},
      localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
      setInterval: () => 0,
      clearInterval() {},
      JSON, Math, Date, Number, String,
    };
    sandbox.window.TrackApp = { state: { mode: 'train' }, addStrings() {}, t: () => ({}), esc: (v) => v };
    vm.runInNewContext(fs.readFileSync(require.resolve('../public/track-extras.js'), 'utf8'), sandbox);
    const { recompute } = sandbox.window.TrackExtras;

    const brc = stop('BRC');
    const rtm = stop('RTM');
    const saved = (await call(`/api/trains/12951/live?date=${DATE}&delay=0&at=${brc.arrMs - 3600000}`)).body;
    for (const at of [brc.arrMs + 60000, Math.round((brc.depMs + rtm.arrMs) / 2), timeline.endMs + 60000]) {
      const server = (await call(`/api/trains/12951/live?date=${DATE}&delay=0&at=${at}`)).body;
      const phone = recompute(saved, at);
      assert.equal(phone.state, server.state, `state at ${at}`);
      assert.equal(phone.position.from, server.position.from);
      assert.equal(phone.position.to, server.position.to);
      assert.deepEqual(phone.stops.map((s) => s.state), server.stops.map((s) => s.state));
      assert.ok(Math.abs(phone.position.distanceKm - server.position.distanceKm) < 2, `${phone.position.distanceKm} vs ${server.position.distanceKm}`);
    }
  });
});

describe('Bugs found by the test-case run (regression tests)', () => {
  let srv;
  let url;
  let db4;
  before(async () => {
    const { app, db } = createApp({ dbPath: ':memory:' });
    db4 = db;
    srv = http.createServer(app);
    await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${srv.address().port}`;
  });
  after(async () => {
    srv.closeAllConnections();
    await new Promise((resolve) => srv.close(resolve));
    db4.close();
  });
  const post = (p, raw) => fetch(`${url}${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: raw });

  it('a date that does not exist is rejected', async () => {
    const r = await post('/api/meet-point/calculate', JSON.stringify({ train_a: '12951', train_b: '12952', date_a: '2026-13-45', date_b: DATE }));
    assert.equal(r.status, 400);
    assert.match((await r.json()).error, /does not exist/);
  });

  it('the same train on the same date gives a clear message', async () => {
    const r = await post('/api/meet-point/calculate', JSON.stringify({ train_a: '12951', train_b: '12951', date_a: DATE, date_b: DATE }));
    assert.equal(r.status, 400);
    assert.match((await r.json()).error, /same train/);
  });

  it('broken JSON and too-large requests are client errors, not server crashes', async () => {
    const bad = await post('/api/meetups', '{bad json');
    assert.equal(bad.status, 400);
    assert.equal((await bad.json()).error, 'Request body is not valid JSON');
    const big = await post('/api/meetups', JSON.stringify({ notes: 'x'.repeat(2 * 1024 * 1024) }));
    assert.equal(big.status, 413);
  });
});

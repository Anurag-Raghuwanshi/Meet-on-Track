const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../server');
const { calculateMeetPoint, buildTrainTimeline } = require('../src/services/meetEngine');
const { estimateDelayFromGps } = require('../src/services/liveTracker');

const DATE = '2026-12-01';
let server;
let baseUrl;
let dbRef;
let ts;

async function reqJson(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, { headers: { 'Content-Type': 'application/json' }, ...options });
  return { status: res.status, body: await res.json() };
}

describe('Meet on Track v2 features', () => {
  before(async () => {
    const { app, db, trainService } = createApp({ dbPath: ':memory:' });
    dbRef = db;
    ts = trainService;
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    dbRef.close();
  });

  it('feasibility: a 1-minute halt on different platforms is rated Not possible', () => {
    const r = calculateMeetPoint({ trainA: ts.getTrainWithStops('12951'), trainB: ts.getTrainWithStops('12952'), dateA: DATE, dateB: DATE });
    assert.equal(r.verdict.type, 'STATION_MEETUP');
    assert.equal(r.feasibility.level, 'NOT_POSSIBLE');
    assert.ok(r.feasibility.reasons.some((x) => x.includes('Different platforms')));
  });

  it('feasibility: an on-track crossing is rated Wave only and creates a crossing alert', () => {
    const r = calculateMeetPoint({ trainA: ts.getTrainWithStops('12301'), trainB: ts.getTrainWithStops('12302'), dateA: DATE, dateB: DATE });
    assert.equal(r.feasibility.level, 'WAVE_ONLY');
    assert.ok(r.alerts.some((a) => a.type === 'CROSSING'));
    const crossing = r.alerts.find((a) => a.type === 'CROSSING');
    assert.equal(r.verdict.primaryMeet.meetMs - crossing.atMs, 2 * 60000);
  });

  it('distance gap series covers the overlap and reaches a small minimum at the crossing', () => {
    const r = calculateMeetPoint({ trainA: ts.getTrainWithStops('12007'), trainB: ts.getTrainWithStops('12008'), dateA: DATE, dateB: DATE });
    assert.equal(r.gapSeries.points.length, 72);
    assert.ok(r.gapSeries.minKm < 10);
    assert.ok(r.gapSeries.maxKm > r.gapSeries.minKm);
  });

  it('POST /api/meet-point/feasibility returns only the rating', async () => {
    const { status, body } = await reqJson('/api/meet-point/feasibility', {
      method: 'POST',
      body: JSON.stringify({ train_a: '12301', train_b: '12302', date_a: DATE, date_b: DATE }),
    });
    assert.equal(status, 200);
    assert.equal(body.feasibility.level, 'WAVE_ONLY');
    assert.ok(body.verdict.headline);
  });

  it('POST /api/planner/reverse suggests trains that meet the friend, best option first', async () => {
    const { status, body } = await reqJson('/api/planner/reverse', {
      method: 'POST',
      body: JSON.stringify({ friend_train: '12951', friend_date: DATE }),
    });
    assert.equal(status, 200);
    assert.ok(body.count >= 2);
    assert.ok(body.options.every((o) => o.train_number !== '12951'));
    assert.notEqual(body.options[0].feasibility.level, 'NOT_POSSIBLE');
  });

  it('GET /api/planner/pickup tells when to leave and rejects a station the train skips', async () => {
    const ok = await reqJson(`/api/planner/pickup?train=12951&date=${DATE}&station=RTM&travel_minutes=40&buffer_minutes=15`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.platform, '4');
    assert.equal(ok.body.haltMinutes, 3);
    assert.equal(ok.body.leaveAt, '01 Dec 2026, 23:30');

    const bad = await reqJson(`/api/planner/pickup?train=12951&date=${DATE}&station=MAS`);
    assert.equal(bad.status, 400);
  });

  it('GPS delay estimate: at a station, between stations, and off the route', () => {
    const train = ts.getTrainWithStops('12951');
    const tl = buildTrainTimeline(train, DATE, 0);
    const brc = tl.stops[3];
    assert.equal(estimateDelayFromGps(train, DATE, brc, brc.depMs + 30 * 60000).delayMinutes, 30);

    const next = tl.stops[4];
    const mid = { lat: (brc.lat + next.lat) / 2, lng: (brc.lng + next.lng) / 2 };
    const midEst = estimateDelayFromGps(train, DATE, mid, (brc.depMs + next.arrMs) / 2 + 20 * 60000);
    assert.equal(midEst.onRoute, true);
    assert.equal(midEst.delayMinutes, 20);

    assert.equal(estimateDelayFromGps(train, DATE, { lat: 13.08, lng: 80.27 }).onRoute, false);
  });

  it('POST /api/meetups/:id/location updates the delay, recalculates the plan and stores the position', async () => {
    const created = await reqJson('/api/meetups', {
      method: 'POST',
      body: JSON.stringify({
        person_a_name: 'Dev', person_a_train: '12301', person_a_date: DATE,
        person_b_name: 'Isha', person_b_train: '12302', person_b_date: DATE,
      }),
    });
    const id = created.body.meetup.id;
    const train = ts.getTrainWithStops('12301');
    const stop = buildTrainTimeline(train, DATE, 0).stops[2];

    const res = await reqJson(`/api/meetups/${id}/location`, {
      method: 'POST',
      body: JSON.stringify({ person: 'A', lat: stop.lat, lng: stop.lng, accuracy: 12, timestamp_ms: stop.depMs + 45 * 60000 }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.estimate.delayMinutes, 45);
    assert.equal(res.body.meetup.delay_a, 45);
    assert.ok(res.body.calculation.verdict.headline);

    const room = await reqJson(`/api/meetups/${id}`);
    assert.equal(room.body.livePositions.A.delay_minutes, 45);
    assert.equal(room.body.livePositions.B, null);

    const badPerson = await reqJson(`/api/meetups/${id}/location`, { method: 'POST', body: JSON.stringify({ person: 'C', lat: 1, lng: 1 }) });
    assert.equal(badPerson.status, 400);
  });

  it('GET /api/meetups/:id/stream sends live events to subscribers', async () => {
    const created = await reqJson('/api/meetups', {
      method: 'POST',
      body: JSON.stringify({ person_a_train: '12951', person_a_date: DATE, person_b_train: '12952', person_b_date: DATE }),
    });
    const id = created.body.meetup.id;
    const controller = new AbortController();
    const stream = await fetch(`${baseUrl}/api/meetups/${id}/stream`, { signal: controller.signal });
    assert.equal(stream.headers.get('content-type'), 'text/event-stream');
    const reader = stream.body.getReader();
    const decoder = new TextDecoder();
    let text = decoder.decode((await reader.read()).value);
    assert.ok(text.includes('event: hello'));

    await reqJson(`/api/meetups/${id}/checkins`, { method: 'POST', body: JSON.stringify({ person_name: 'Aarav', status_text: 'At the door' }) });
    while (!text.includes('event: checkin')) text += decoder.decode((await reader.read()).value);
    assert.ok(text.includes('At the door'));
    controller.abort();
  });
});

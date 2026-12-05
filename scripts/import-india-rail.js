/*
 * Imports all-India trains, stations and stop timings into the Meet on Track database.
 *
 * Source: datameet/railways (https://github.com/datameet/railways), CC0 licence.
 * Put stations.json, trains.json and schedules.json in data/raw/datameet/ and run:
 *
 *   npm run import:india
 *
 * Existing stations and trains are never changed: the hand-checked trains that ship
 * with the app (for example the Indore - Bhopal Vande Bharat) keep their own timings.
 * The data was collected in 2016, so some timings are old and running days and
 * platforms are not included.
 */
const fs = require('node:fs');
const path = require('node:path');
const { initDatabase } = require('../src/db/database');
const { seedDatabase } = require('../src/db/seed');

const RAW = path.join(__dirname, '..', 'data', 'raw', 'datameet');

const ZONES = {
  CR: 'Central Railway', ECR: 'East Central Railway', ECoR: 'East Coast Railway', ER: 'Eastern Railway',
  KR: 'Konkan Railway', NCR: 'North Central Railway', NER: 'North Eastern Railway', NFR: 'Northeast Frontier Railway',
  NR: 'Northern Railway', NWR: 'North Western Railway', SCR: 'South Central Railway', SECR: 'South East Central Railway',
  SER: 'South Eastern Railway', SR: 'Southern Railway', SWR: 'South Western Railway', WCR: 'West Central Railway',
  WR: 'Western Railway', MRK: 'Metro Railway Kolkata',
};

const TYPES = {
  SF: 'Superfast', Exp: 'Express', Mail: 'Mail', Pass: 'Passenger', Raj: 'Rajdhani', Shtb: 'Shatabdi',
  JShtb: 'Jan Shatabdi', Drnt: 'Duronto', GR: 'Garib Rath', SKr: 'Sampark Kranti', MEMU: 'MEMU', DEMU: 'DEMU',
  Hyd: 'Suburban', Klkt: 'Suburban', Del: 'Suburban', Toy: 'Toy Train',
};

const KEEP_UPPER = new Set(['KSR', 'MGR', 'CST', 'LTT', 'BG', 'MG', 'NG', 'II', 'III', 'HQ', 'DSL', 'MMTS', 'CSMT', 'TNPM']);

function prettyName(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w) => {
      if (KEEP_UPPER.has(w.toUpperCase())) return w.toUpperCase();
      if (w === 'jn') return 'Jn';
      return w.replace(/(^|[-(./])([a-z])/g, (m, p, c) => p + c.toUpperCase());
    })
    .join(' ');
}

function hhmm(t) {
  if (!t || t === 'None') return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(t);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
}

const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

function haversineKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function main() {
  for (const f of ['stations.json', 'trains.json', 'schedules.json']) {
    if (!fs.existsSync(path.join(RAW, f))) {
      console.error(`Missing ${path.join(RAW, f)}. Download it from https://github.com/datameet/railways first.`);
      process.exit(1);
    }
  }
  const t0 = Date.now();
  const stationsGeo = JSON.parse(fs.readFileSync(path.join(RAW, 'stations.json'), 'utf8')).features;
  const trainsGeo = JSON.parse(fs.readFileSync(path.join(RAW, 'trains.json'), 'utf8')).features;
  const schedules = JSON.parse(fs.readFileSync(path.join(RAW, 'schedules.json'), 'utf8'));

  // ---- stations
  const stations = new Map(); // code -> {code,name,city,state,lat,lng}
  for (const f of stationsGeo) {
    const p = f.properties || {};
    if (!p.code) continue;
    const addr = String(p.address || '').split(',').map((x) => x.trim()).filter(Boolean);
    const coords = f.geometry && f.geometry.coordinates;
    stations.set(p.code, {
      code: p.code,
      name: prettyName(p.name || p.code),
      city: addr[0] || prettyName(p.name || p.code),
      state: p.state || addr[addr.length - 1] || 'India',
      lat: coords ? coords[1] : null,
      lng: coords ? coords[0] : null,
    });
  }

  // ---- schedules grouped by train, in stop order
  const byTrain = new Map();
  for (const s of schedules) {
    if (!s.train_number || !s.station_code) continue;
    if (!byTrain.has(s.train_number)) byTrain.set(s.train_number, []);
    byTrain.get(s.train_number).push(s);
    if (!stations.has(s.station_code)) {
      stations.set(s.station_code, { code: s.station_code, name: prettyName(s.station_name || s.station_code), city: prettyName(s.station_name || s.station_code), state: 'India', lat: null, lng: null });
    }
  }
  for (const list of byTrain.values()) list.sort((a, b) => a.id - b.id);

  // Stations without coordinates: place them between their neighbours on a train route.
  for (let pass = 0; pass < 3; pass++) {
    for (const list of byTrain.values()) {
      for (let i = 0; i < list.length; i++) {
        const st = stations.get(list[i].station_code);
        if (st.lat !== null) continue;
        let prev = null;
        let next = null;
        for (let j = i - 1; j >= 0 && !prev; j--) { const c = stations.get(list[j].station_code); if (c.lat !== null) prev = c; }
        for (let j = i + 1; j < list.length && !next; j++) { const c = stations.get(list[j].station_code); if (c.lat !== null) next = c; }
        if (prev && next) { st.lat = (prev.lat + next.lat) / 2; st.lng = (prev.lng + next.lng) / 2; }
        else if (pass === 2 && (prev || next)) { st.lat = (prev || next).lat; st.lng = (prev || next).lng; }
      }
    }
  }

  const trainInfo = new Map(trainsGeo.map((f) => [f.properties.number, f.properties]));

  // ---- write
  const db = initDatabase();
  seedDatabase(db); // hand-checked trains first, so they win
  const before = {
    stations: db.prepare('SELECT COUNT(*) AS c FROM stations').get().c,
    trains: db.prepare('SELECT COUNT(*) AS c FROM trains').get().c,
  };

  const insStation = db.prepare('INSERT OR IGNORE INTO stations (code, name, city, state, lat, lng, platforms) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const insTrain = db.prepare("INSERT OR IGNORE INTO trains (train_number, name, type, operator, runs_on, delay_minutes, is_custom) VALUES (?, ?, ?, ?, 'Unknown', 0, 0)");
  const getTrain = db.prepare('SELECT id FROM trains WHERE train_number = ?');
  const insStop = db.prepare(`INSERT INTO train_stops (train_id, stop_order, station_code, arrival_time, departure_time, day_offset, distance_km, halt_minutes, platform)
                              VALUES (?, ?, ?, ?, ?, ?, ?, ?, '')`);

  let addedStations = 0;
  let addedTrains = 0;
  let addedStops = 0;
  let skippedTrains = 0;

  db.exec('BEGIN;');
  try {
    for (const st of stations.values()) {
      if (st.lat === null) continue;
      const r = insStation.run(st.code, st.name, st.city || st.name, st.state || 'India', st.lat, st.lng, 4);
      addedStations += Number(r.changes);
    }
    const known = new Set(db.prepare('SELECT code FROM stations').all().map((r) => r.code));
    const coords = new Map(db.prepare('SELECT code, lat, lng FROM stations').all().map((r) => [r.code, r]));

    for (const [number, raw] of byTrain) {
      const stops = [];
      let lastMin = null;
      let day = 1;
      for (const s of raw) {
        if (!known.has(s.station_code)) continue;
        const arr = hhmm(s.arrival) || hhmm(s.departure);
        const dep = hhmm(s.departure) || arr;
        if (!arr) continue;
        // Day of the journey: use the source value, otherwise roll over at midnight.
        const srcDay = Number.isInteger(s.day) && s.day >= 1 ? s.day : null;
        if (srcDay && srcDay > day) day = srcDay;
        else if (lastMin !== null && mins(arr) < lastMin) day += 1;
        lastMin = mins(dep);
        if (stops.length && stops[stops.length - 1].code === s.station_code) continue;
        let halt = mins(dep) - mins(arr);
        if (halt < 0) halt += 1440;
        stops.push({ code: s.station_code, arr, dep, day, halt });
      }
      if (stops.length < 2) { skippedTrains++; continue; }
      stops[0].arr = stops[0].dep;
      stops[0].halt = 0;
      const last = stops[stops.length - 1];
      last.dep = last.arr;
      last.halt = 0;

      // Distance along the route: straight-line hops with a curve factor, scaled to the train's total.
      let km = 0;
      const dist = [0];
      for (let i = 1; i < stops.length; i++) {
        km += haversineKm(coords.get(stops[i - 1].code), coords.get(stops[i].code)) * 1.2;
        dist.push(km);
      }
      const info = trainInfo.get(number) || {};
      const total = Number(info.distance) > 0 ? Number(info.distance) : km;
      const scale = km > 0 ? total / km : 1;
      // Keep distances increasing so the position maths never stalls.
      let prevKm = -1;
      const distKm = dist.map((d) => { let v = Number((d * scale).toFixed(1)); if (v <= prevKm) v = Number((prevKm + 0.5).toFixed(1)); prevKm = v; return v; });
      distKm[0] = 0;

      const name = info.name || raw[0].train_name || `Train ${number}`;
      const r = insTrain.run(number, name, TYPES[info.type] || 'Express', ZONES[info.zone] || 'Indian Railways');
      if (Number(r.changes) === 0) continue; // already in the app (hand-checked data wins)
      addedTrains++;
      const id = getTrain.get(number).id;
      stops.forEach((s, i) => {
        insStop.run(id, i + 1, s.code, s.arr, s.dep, s.day, distKm[i], s.halt);
        addedStops++;
      });
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }

  const after = {
    stations: db.prepare('SELECT COUNT(*) AS c FROM stations').get().c,
    trains: db.prepare('SELECT COUNT(*) AS c FROM trains').get().c,
  };
  console.log(`Stations: ${before.stations} -> ${after.stations} (+${addedStations})`);
  console.log(`Trains:   ${before.trains} -> ${after.trains} (+${addedTrains}, ${skippedTrains} without usable stops)`);
  console.log(`Stops added: ${addedStops}`);
  console.log(`Done in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

main();

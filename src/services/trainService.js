const crypto = require('node:crypto');
const { parseTimeToMinutes, formatDurationMinutes } = require('../utils/geo');

function createTrainService(db) {
  function listStations(query = '') {
    if (query && query.trim()) {
      const q = `%${query.trim().toLowerCase()}%`;
      return db
        .prepare(
          `SELECT * FROM stations
           WHERE lower(code) LIKE ? OR lower(name) LIKE ? OR lower(city) LIKE ?
           ORDER BY name ASC`
        )
        .all(q, q, q);
    }
    return db.prepare('SELECT * FROM stations ORDER BY name ASC').all();
  }

  function listTrains(query = '') {
    let trains;
    if (query && query.trim()) {
      const q = `%${query.trim().toLowerCase()}%`;
      trains = db
        .prepare(
          `SELECT DISTINCT t.* FROM trains t
           LEFT JOIN train_stops ts ON ts.train_id = t.id
           LEFT JOIN stations s ON s.code = ts.station_code
           WHERE lower(t.train_number) LIKE ?
              OR lower(t.name) LIKE ?
              OR lower(s.code) LIKE ?
              OR lower(s.city) LIKE ?
           ORDER BY t.train_number ASC`
        )
        .all(q, q, q, q);
    } else {
      // One query for the whole list (thousands of trains after the all-India import).
      return db
        .prepare(
          `SELECT t.*, c.cnt AS stop_count,
                  o.station_code AS origin_code, so.name AS origin_name, o.departure_time,
                  d.station_code AS destination_code, sd.name AS destination_name, d.arrival_time,
                  COALESCE(d.distance_km, 0) AS total_distance_km
           FROM trains t
           JOIN (SELECT train_id, MIN(stop_order) AS mn, MAX(stop_order) AS mx, COUNT(*) AS cnt
                 FROM train_stops GROUP BY train_id) c ON c.train_id = t.id
           JOIN train_stops o ON o.train_id = t.id AND o.stop_order = c.mn
           JOIN train_stops d ON d.train_id = t.id AND d.stop_order = c.mx
           JOIN stations so ON so.code = o.station_code
           JOIN stations sd ON sd.code = d.station_code
           ORDER BY t.train_number ASC`
        )
        .all();
    }

    const stopSummaryStmt = db.prepare(`
      SELECT ts.stop_order, ts.station_code, s.name AS station_name, s.city,
             ts.arrival_time, ts.departure_time, ts.day_offset, ts.distance_km
      FROM train_stops ts
      JOIN stations s ON s.code = ts.station_code
      WHERE ts.train_id = ?
      ORDER BY ts.stop_order ASC
    `);

    return trains.map((t) => {
      const stops = stopSummaryStmt.all(t.id);
      const origin = stops[0] || null;
      const destination = stops[stops.length - 1] || null;
      return {
        ...t,
        stop_count: stops.length,
        origin_code: origin ? origin.station_code : null,
        origin_name: origin ? origin.station_name : null,
        departure_time: origin ? origin.departure_time : null,
        destination_code: destination ? destination.station_code : null,
        destination_name: destination ? destination.station_name : null,
        arrival_time: destination ? destination.arrival_time : null,
        total_distance_km: destination ? destination.distance_km : 0,
      };
    });
  }

  function getTrainWithStops(trainNumber) {
    const train = db
      .prepare('SELECT * FROM trains WHERE train_number = ?')
      .get(String(trainNumber).trim());
    if (!train) return null;

    const stops = db
      .prepare(
        `SELECT ts.*, s.name AS station_name, s.city, s.state, s.lat, s.lng
         FROM train_stops ts
         JOIN stations s ON s.code = ts.station_code
         WHERE ts.train_id = ?
         ORDER BY ts.stop_order ASC`
      )
      .all(train.id);

    return {
      ...train,
      stops,
    };
  }

  function updateTrainDelay(trainNumber, delayMinutes) {
    const delay = Math.max(-120, Math.min(1440, Math.round(Number(delayMinutes))));
    if (Number.isNaN(delay)) {
      throw new Error('delay_minutes must be a valid number');
    }
    const res = db
      .prepare("UPDATE trains SET delay_minutes = ?, updated_at = datetime('now') WHERE train_number = ?")
      .run(delay, String(trainNumber).trim());
    if (res.changes === 0) {
      return null;
    }
    return getTrainWithStops(trainNumber);
  }

  function createCustomTrain({ train_number, name, type = 'Express', operator = 'Custom Railway', runs_on = 'Daily', stops }) {
    const cleanNum = String(train_number || '').trim().toUpperCase();
    const cleanName = String(name || '').trim();
    if (!cleanNum || !cleanName) {
      throw new Error('train_number and name are required');
    }
    if (!Array.isArray(stops) || stops.length < 2) {
      throw new Error('At least 2 stops are required');
    }

    const existing = db.prepare('SELECT id FROM trains WHERE train_number = ?').get(cleanNum);
    if (existing) {
      throw new Error(`Train number ${cleanNum} already exists`);
    }

    const checkStation = db.prepare('SELECT code FROM stations WHERE code = ?');
    let prevDist = -1;

    const normalizedStops = stops.map((s, idx) => {
      const code = String(s.station_code || '').trim().toUpperCase();
      if (!checkStation.get(code)) {
        throw new Error(`Unknown station_code at stop ${idx + 1}: ${code}`);
      }
      parseTimeToMinutes(s.arrival_time);
      parseTimeToMinutes(s.departure_time || s.arrival_time);
      const dist = Number(s.distance_km);
      if (Number.isNaN(dist) || dist < prevDist) {
        throw new Error(`distance_km must be monotonically increasing (issue at stop ${idx + 1})`);
      }
      prevDist = dist;
      return {
        station_code: code,
        arrival_time: s.arrival_time.trim(),
        departure_time: (s.departure_time || s.arrival_time).trim(),
        day_offset: Math.max(1, Number(s.day_offset || 1)),
        distance_km: dist,
        halt_minutes: Math.max(0, Number(s.halt_minutes || 0)),
        platform: String(s.platform || '1').trim(),
      };
    });

    db.exec('BEGIN;');
    try {
      const insertTrain = db.prepare(`
        INSERT INTO trains (train_number, name, type, operator, runs_on, delay_minutes, is_custom)
        VALUES (?, ?, ?, ?, ?, 0, 1)
      `);
      const info = insertTrain.run(cleanNum, cleanName, String(type).trim(), String(operator).trim(), String(runs_on).trim());

      const insertStop = db.prepare(`
        INSERT INTO train_stops (
          train_id, stop_order, station_code, arrival_time, departure_time,
          day_offset, distance_km, halt_minutes, platform
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      normalizedStops.forEach((st, idx) => {
        insertStop.run(
          info.lastInsertRowid,
          idx + 1,
          st.station_code,
          st.arrival_time,
          st.departure_time,
          st.day_offset,
          st.distance_km,
          st.halt_minutes,
          st.platform
        );
      });

      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }

    return getTrainWithStops(cleanNum);
  }

  function createMeetup(payload) {
    const id = crypto.randomBytes(4).toString('hex');
    const title = String(payload.title || `${payload.person_a_name} & ${payload.person_b_name} Meet`).trim();
    db.prepare(`
      INSERT INTO saved_meetups (
        id, title, person_a_name, person_a_train, person_a_date,
        person_b_name, person_b_train, person_b_date, delay_a, delay_b,
        meet_summary_json, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      title,
      String(payload.person_a_name || 'Traveller A').trim(),
      String(payload.person_a_train).trim(),
      String(payload.person_a_date).trim(),
      String(payload.person_b_name || 'Traveller B').trim(),
      String(payload.person_b_train).trim(),
      String(payload.person_b_date).trim(),
      Number(payload.delay_a || 0),
      Number(payload.delay_b || 0),
      JSON.stringify(payload.meet_summary || {}),
      String(payload.notes || '').trim()
    );

    return getMeetupById(id);
  }

  function listMeetups(limit = 20) {
    const rows = db
      .prepare('SELECT * FROM saved_meetups ORDER BY created_at DESC LIMIT ?')
      .all(Number(limit));
    return rows.map((r) => ({
      ...r,
      meet_summary: safeParseJson(r.meet_summary_json),
    }));
  }

  function getMeetupById(id) {
    const row = db.prepare('SELECT * FROM saved_meetups WHERE id = ?').get(String(id).trim());
    if (!row) return null;
    const checkins = db
      .prepare('SELECT * FROM meetup_checkins WHERE meetup_id = ? ORDER BY created_at DESC, id DESC')
      .all(row.id);
    return {
      ...row,
      meet_summary: safeParseJson(row.meet_summary_json),
      checkins,
    };
  }

  function addCheckin(meetupId, { person_name, coach_seat = '', status_text }) {
    const existing = db.prepare('SELECT id FROM saved_meetups WHERE id = ?').get(meetupId);
    if (!existing) return null;
    if (!person_name || !status_text) {
      throw new Error('person_name and status_text are required');
    }
    const info = db
      .prepare('INSERT INTO meetup_checkins (meetup_id, person_name, coach_seat, status_text) VALUES (?, ?, ?, ?)')
      .run(meetupId, String(person_name).trim(), String(coach_seat).trim(), String(status_text).trim());

    return db.prepare('SELECT * FROM meetup_checkins WHERE id = ?').get(info.lastInsertRowid);
  }

  function findTrainsByRoute({ from = '', to = '' }) {
    const cleanFrom = String(from || '').trim().toUpperCase();
    const cleanTo = String(to || '').trim().toUpperCase();

    if (!cleanFrom && !cleanTo) {
      throw new Error('At least a "from" or "to" station code is required');
    }

    if (cleanFrom && cleanTo && cleanFrom === cleanTo) {
      throw new Error('Origin and destination stations must be different');
    }

    if (cleanFrom && cleanTo) {
      const rows = db
        .prepare(
          `SELECT t.train_number, t.name, t.type, t.operator, t.runs_on, t.delay_minutes,
                  s1.station_code AS from_code, st1.name AS from_name, st1.city AS from_city,
                  s1.departure_time AS from_departure, s1.day_offset AS from_day, s1.distance_km AS from_km, s1.platform AS from_platform, s1.stop_order AS from_order,
                  s2.station_code AS to_code, st2.name AS to_name, st2.city AS to_city,
                  s2.arrival_time AS to_arrival, s2.day_offset AS to_day, s2.distance_km AS to_km, s2.platform AS to_platform, s2.stop_order AS to_order,
                  (SELECT COUNT(*) FROM train_stops x WHERE x.train_id = t.id AND x.stop_order > s1.stop_order
                     AND x.stop_order < s2.stop_order AND x.halt_minutes > 0) AS halts_between
           FROM trains t
           JOIN train_stops s1 ON s1.train_id = t.id AND s1.station_code = ?
           JOIN train_stops s2 ON s2.train_id = t.id AND s2.station_code = ?
           JOIN stations st1 ON st1.code = s1.station_code
           JOIN stations st2 ON st2.code = s2.station_code
           WHERE s1.stop_order < s2.stop_order
           ORDER BY s1.departure_time ASC`
        )
        .all(cleanFrom, cleanTo);

      return rows.map((r) => {
        const depMins = (r.from_day - 1) * 1440 + parseTimeToMinutes(r.from_departure);
        const arrMins = (r.to_day - 1) * 1440 + parseTimeToMinutes(r.to_arrival);
        const durationMins = Math.max(0, arrMins - depMins);
        const segmentKm = Number((r.to_km - r.from_km).toFixed(1));
        return {
          ...r,
          segment_distance_km: segmentKm,
          duration_minutes: durationMins,
          duration_display: formatDurationMinutes(durationMins),
          intermediate_stops: Math.max(0, r.to_order - r.from_order - 1),
          avg_speed_kmh: durationMins > 0 ? Number((segmentKm / (durationMins / 60)).toFixed(1)) : 0,
        };
      });
    }

    const singleCode = cleanFrom || cleanTo;
    const rows = db
      .prepare(
        `SELECT t.train_number, t.name, t.type, t.operator, t.runs_on, t.delay_minutes,
                s.station_code, st.name AS station_name, st.city AS station_city,
                s.arrival_time, s.departure_time, s.day_offset, s.distance_km, s.platform, s.stop_order
         FROM trains t
         JOIN train_stops s ON s.train_id = t.id AND s.station_code = ?
         JOIN stations st ON st.code = s.station_code
         ORDER BY s.departure_time ASC`
      )
      .all(singleCode);

    const allTrains = new Map(listTrains().map((t) => [t.train_number, t]));
    return rows.map((r) => {
      const summary = allTrains.get(r.train_number) || {};
      return {
        ...r,
        origin_code: summary.origin_code,
        origin_name: summary.origin_name,
        destination_code: summary.destination_code,
        destination_name: summary.destination_name,
        total_distance_km: summary.total_distance_km,
        stop_count: summary.stop_count,
      };
    });
  }

  function getTrainRouteDetails(trainNumber) {
    const train = getTrainWithStops(trainNumber);
    if (!train) return null;

    const segments = [];
    for (let i = 0; i < train.stops.length - 1; i++) {
      const a = train.stops[i];
      const b = train.stops[i + 1];
      const depMins = (a.day_offset - 1) * 1440 + parseTimeToMinutes(a.departure_time);
      const arrMins = (b.day_offset - 1) * 1440 + parseTimeToMinutes(b.arrival_time);
      const durationMins = Math.max(1, arrMins - depMins);
      const distKm = Number((b.distance_km - a.distance_km).toFixed(1));
      segments.push({
        from_code: a.station_code,
        from_name: a.station_name,
        to_code: b.station_code,
        to_name: b.station_name,
        departure_time: a.departure_time,
        arrival_time: b.arrival_time,
        distance_km: distKm,
        duration_minutes: durationMins,
        duration_display: formatDurationMinutes(durationMins),
        avg_speed_kmh: Number((distKm / (durationMins / 60)).toFixed(1)),
      });
    }

    const first = train.stops[0];
    const last = train.stops[train.stops.length - 1];
    const totalMins =
      (last.day_offset - 1) * 1440 +
      parseTimeToMinutes(last.arrival_time) -
      ((first.day_offset - 1) * 1440 + parseTimeToMinutes(first.departure_time));

    return {
      ...train,
      total_distance_km: last.distance_km,
      total_duration_minutes: Math.max(0, totalMins),
      total_duration_display: formatDurationMinutes(Math.max(0, totalMins)),
      segments,
    };
  }

  function updateMeetupLive(id, { delay_a, delay_b, meet_summary }) {
    db.prepare('UPDATE saved_meetups SET delay_a = ?, delay_b = ?, meet_summary_json = ? WHERE id = ?').run(
      Number(delay_a || 0),
      Number(delay_b || 0),
      JSON.stringify(meet_summary || {}),
      String(id).trim()
    );
    return getMeetupById(id);
  }

  function addLivePosition(meetupId, { person, lat, lng, accuracy_m = null, on_route = true, delay_minutes = null }) {
    const info = db
      .prepare(
        'INSERT INTO live_positions (meetup_id, person, lat, lng, accuracy_m, on_route, delay_minutes) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        meetupId,
        person,
        Number(lat),
        Number(lng),
        accuracy_m === null || accuracy_m === undefined ? null : Number(accuracy_m),
        on_route ? 1 : 0,
        delay_minutes === null || delay_minutes === undefined ? null : Number(delay_minutes)
      );
    return db.prepare('SELECT * FROM live_positions WHERE id = ?').get(info.lastInsertRowid);
  }

  function getLatestPositions(meetupId) {
    const latest = {};
    for (const person of ['A', 'B']) {
      latest[person] =
        db
          .prepare('SELECT * FROM live_positions WHERE meetup_id = ? AND person = ? ORDER BY id DESC LIMIT 1')
          .get(meetupId, person) || null;
    }
    return latest;
  }

  function createTrip({ traveller_name, train_number, start_date, pickup_station = null, coach_seat = '', delay_minutes = 0 }) {
    const id = crypto.randomBytes(4).toString('hex');
    db.prepare(
      `INSERT INTO trips (id, traveller_name, train_number, start_date, pickup_station, coach_seat, delay_minutes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      String(traveller_name || 'Traveller').trim().slice(0, 60),
      String(train_number).trim(),
      String(start_date).trim(),
      pickup_station ? String(pickup_station).trim().toUpperCase() : null,
      String(coach_seat || '').trim().slice(0, 30),
      Number(delay_minutes || 0)
    );
    return getTrip(id);
  }

  function getTrip(id) {
    return db.prepare('SELECT * FROM trips WHERE id = ?').get(String(id).trim()) || null;
  }

  function updateTripLocation(id, { lat, lng, accuracy_m = null, on_route, delay_minutes = null, sim_offset_ms = 0 }) {
    const trip = getTrip(id);
    if (!trip) return null;
    db.prepare(
      `UPDATE trips SET last_lat = ?, last_lng = ?, last_accuracy_m = ?, last_on_route = ?, last_seen_at = datetime('now'),
         delay_minutes = ?, sim_offset_ms = ? WHERE id = ?`
    ).run(
      Number(lat),
      Number(lng),
      accuracy_m === null || accuracy_m === undefined ? null : Number(accuracy_m),
      on_route ? 1 : 0,
      delay_minutes === null || delay_minutes === undefined ? trip.delay_minutes : Number(delay_minutes),
      Math.round(Number(sim_offset_ms || 0)),
      trip.id
    );
    return getTrip(id);
  }

  function updateTripPickup(id, pickup_station) {
    db.prepare('UPDATE trips SET pickup_station = ? WHERE id = ?').run(
      pickup_station ? String(pickup_station).trim().toUpperCase() : null,
      String(id).trim()
    );
    return getTrip(id);
  }

  function saveTripWatcher(tripId, { id = null, name, pickup_station = null, travel_minutes = 30 }) {
    const cleanName = String(name || '').trim().slice(0, 40) || 'Friend';
    const station = pickup_station ? String(pickup_station).trim().toUpperCase() : null;
    const travel = Math.max(0, Math.min(600, Math.round(Number(travel_minutes) || 0)));
    const existing = id ? db.prepare('SELECT * FROM trip_watchers WHERE id = ? AND trip_id = ?').get(String(id), String(tripId)) : null;
    if (existing) {
      db.prepare("UPDATE trip_watchers SET name = ?, pickup_station = ?, travel_minutes = ?, updated_at = datetime('now') WHERE id = ?")
        .run(cleanName, station, travel, existing.id);
      return db.prepare('SELECT * FROM trip_watchers WHERE id = ?').get(existing.id);
    }
    const newId = crypto.randomBytes(4).toString('hex');
    db.prepare('INSERT INTO trip_watchers (id, trip_id, name, pickup_station, travel_minutes) VALUES (?, ?, ?, ?, ?)')
      .run(newId, String(tripId), cleanName, station, travel);
    return db.prepare('SELECT * FROM trip_watchers WHERE id = ?').get(newId);
  }

  function listTripWatchers(tripId) {
    return db.prepare('SELECT * FROM trip_watchers WHERE trip_id = ? ORDER BY updated_at ASC').all(String(tripId));
  }

  function deleteTripWatcher(tripId, id) {
    return db.prepare('DELETE FROM trip_watchers WHERE id = ? AND trip_id = ?').run(String(id), String(tripId)).changes > 0;
  }

  function deleteTrip(id) {
    return db.prepare('DELETE FROM trips WHERE id = ?').run(String(id).trim()).changes > 0;
  }

  function deleteMeetup(id) {
    const res = db.prepare('DELETE FROM saved_meetups WHERE id = ?').run(String(id).trim());
    return res.changes > 0;
  }

  return {
    listStations,
    listTrains,
    getTrainWithStops,
    getTrainRouteDetails,
    findTrainsByRoute,
    updateTrainDelay,
    createCustomTrain,
    createMeetup,
    listMeetups,
    getMeetupById,
    addCheckin,
    updateMeetupLive,
    addLivePosition,
    getLatestPositions,
    createTrip,
    getTrip,
    updateTripLocation,
    updateTripPickup,
    deleteTrip,
    saveTripWatcher,
    listTripWatchers,
    deleteTripWatcher,
    deleteMeetup,
  };
}

function safeParseJson(str) {
  try {
    return JSON.parse(str);
  } catch {
    return {};
  }
}

module.exports = { createTrainService };

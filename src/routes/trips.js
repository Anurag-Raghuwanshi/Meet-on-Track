const express = require('express');
const { computeLiveStatus, chooseRunDate } = require('../services/trainStatus');
const { estimateDelayFromGps, nowAsJourneyLabelMs } = require('../services/liveTracker');
const { formatJourneyTimestamp } = require('../utils/geo');

// Spare minutes added to a friend's travel time before the train reaches their station.
const PICKUP_SPARE_MIN = 10;

// Shared journeys: a traveller on a train shares a link, friends track the train live.
function createTripsRouter(trainService, liveHub) {
  const router = express.Router();
  const room = (id) => `trip:${id}`;

  function buildView(trip) {
    const train = trainService.getTrainWithStops(trip.train_number);
    if (!train) return null;
    const now = nowAsJourneyLabelMs() + Number(trip.sim_offset_ms || 0);
    const live = computeLiveStatus(train, trip.start_date, trip.delay_minutes, now);
    let pickup = null;
    if (trip.pickup_station) {
      const stop = live.stops.find((s) => s.code === trip.pickup_station);
      if (stop) {
        pickup = {
          code: stop.code,
          name: stop.name,
          platform: stop.platform,
          expected_arrival: stop.expected_arrival,
          expected_arrival_display: stop.expected_arrival_display,
          halt_minutes: stop.halt_minutes,
          eta_minutes: stop.eta_minutes,
          state: stop.state,
        };
      }
    }
    // Family / friends following this journey, and when each should leave home.
    const watchers = trainService.listTripWatchers(trip.id).map((w) => {
      const stop = w.pickup_station ? live.stops.find((s) => s.code === w.pickup_station) : null;
      const leaveMs = stop ? stop.arrMs - (w.travel_minutes + PICKUP_SPARE_MIN) * 60000 : null;
      return {
        id: w.id,
        name: w.name,
        pickup_station: w.pickup_station,
        station_name: stop ? stop.name : null,
        travel_minutes: w.travel_minutes,
        expected_arrival: stop ? stop.expected_arrival : null,
        station_state: stop ? stop.state : null,
        leave_at: leaveMs === null ? null : formatJourneyTimestamp(leaveMs).time,
        leave_in_minutes: leaveMs === null ? null : Math.round((leaveMs - now) / 60000),
      };
    });
    const seenAgo = trip.last_seen_at ? Math.max(0, Math.round((Date.now() - Date.parse(`${trip.last_seen_at.replace(' ', 'T')}Z`)) / 1000)) : null;
    return {
      trip: {
        id: trip.id,
        traveller_name: trip.traveller_name,
        train_number: trip.train_number,
        start_date: trip.start_date,
        coach_seat: trip.coach_seat,
        pickup_station: trip.pickup_station,
        demo: Number(trip.sim_offset_ms || 0) !== 0,
        created_at: trip.created_at,
      },
      gps: trip.last_lat === null || trip.last_lat === undefined
        ? null
        : { lat: trip.last_lat, lng: trip.last_lng, accuracy_m: trip.last_accuracy_m, on_route: !!trip.last_on_route, seen_seconds_ago: seenAgo },
      live,
      pickup,
      watchers,
      viewers: liveHub.viewerCount(room(trip.id)),
    };
  }

  // Start sharing a journey.
  router.post('/', (req, res) => {
    try {
      const { traveller_name, train_number, start_date, pickup_station, coach_seat } = req.body || {};
      if (!train_number) return res.status(400).json({ error: 'train_number is required' });
      const train = trainService.getTrainWithStops(train_number);
      if (!train) return res.status(404).json({ error: `Train ${train_number} not found` });
      if (pickup_station && !train.stops.some((s) => s.station_code === String(pickup_station).toUpperCase())) {
        return res.status(400).json({ error: `Train ${train.train_number} does not stop at ${pickup_station}` });
      }
      const date = start_date || chooseRunDate(train, train.delay_minutes, nowAsJourneyLabelMs());
      const trip = trainService.createTrip({
        traveller_name,
        train_number: train.train_number,
        start_date: date,
        pickup_station,
        coach_seat,
        delay_minutes: train.delay_minutes,
      });
      res.status(201).json(buildView(trip));
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/:id', (req, res) => {
    const trip = trainService.getTrip(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Shared journey not found' });
    res.json(buildView(trip));
  });

  // Friend picks the station where they will meet the traveller.
  router.patch('/:id/pickup', (req, res) => {
    const trip = trainService.getTrip(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Shared journey not found' });
    const code = (req.body || {}).pickup_station || null;
    const train = trainService.getTrainWithStops(trip.train_number);
    if (code && !train.stops.some((s) => s.station_code === String(code).toUpperCase())) {
      return res.status(400).json({ error: `Train ${train.train_number} does not stop at ${code}` });
    }
    const view = buildView(trainService.updateTripPickup(trip.id, code));
    liveHub.publish(room(trip.id), 'update', view);
    res.json(view);
  });

  // The traveller's phone sends its GPS position.
  router.post('/:id/location', (req, res) => {
    try {
      const trip = trainService.getTrip(req.params.id);
      if (!trip) return res.status(404).json({ error: 'Shared journey not found' });
      const { lat, lng, accuracy, timestamp_ms } = req.body || {};
      const realNow = nowAsJourneyLabelMs();
      const now = timestamp_ms !== undefined && timestamp_ms !== null ? Number(timestamp_ms) : realNow;
      const train = trainService.getTrainWithStops(trip.train_number);
      const estimate = estimateDelayFromGps(train, trip.start_date, { lat, lng }, now);
      const updated = trainService.updateTripLocation(trip.id, {
        lat,
        lng,
        accuracy_m: accuracy,
        on_route: estimate.onRoute,
        delay_minutes: estimate.onRoute ? estimate.delayMinutes : null,
        // A demo position comes with its own clock; keep the trip on that clock.
        sim_offset_ms: now - realNow,
      });
      const view = buildView(updated);
      liveHub.publish(room(trip.id), 'update', view);
      res.json({ estimate, ...view });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  // Live updates for everyone watching this journey.
  router.get('/:id/stream', (req, res) => {
    const trip = trainService.getTrip(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Shared journey not found' });
    liveHub.subscribe(room(trip.id), res);
  });

  // A friend or family member says who they are and which station they are coming to.
  router.post('/:id/watchers', (req, res) => {
    const trip = trainService.getTrip(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Shared journey not found' });
    const { id, name, pickup_station, travel_minutes } = req.body || {};
    if (!name || !String(name).trim()) return res.status(400).json({ error: 'name is required' });
    if (pickup_station) {
      const train = trainService.getTrainWithStops(trip.train_number);
      if (!train.stops.some((s) => s.station_code === String(pickup_station).toUpperCase())) {
        return res.status(400).json({ error: `Train ${train.train_number} does not stop at ${pickup_station}` });
      }
    }
    const watcher = trainService.saveTripWatcher(trip.id, { id, name, pickup_station, travel_minutes });
    const view = buildView(trainService.getTrip(trip.id));
    liveHub.publish(room(trip.id), 'update', view);
    res.status(id ? 200 : 201).json({ watcher_id: watcher.id, ...view });
  });

  router.delete('/:id/watchers/:wid', (req, res) => {
    const ok = trainService.deleteTripWatcher(req.params.id, req.params.wid);
    if (!ok) return res.status(404).json({ error: 'Not found' });
    const trip = trainService.getTrip(req.params.id);
    if (trip) liveHub.publish(room(trip.id), 'update', buildView(trip));
    res.json({ deleted: true });
  });

  router.delete('/:id', (req, res) => {
    const ok = trainService.deleteTrip(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Shared journey not found' });
    liveHub.publish(room(req.params.id), 'ended', { id: req.params.id });
    res.json({ deleted: true });
  });

  return router;
}

module.exports = { createTripsRouter };

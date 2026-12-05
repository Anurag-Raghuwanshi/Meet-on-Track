const { buildTrainTimeline, getTrainPositionAt } = require('./meetEngine');
const { nowAsJourneyLabelMs } = require('./liveTracker');
const { formatJourneyTimestamp } = require('../utils/geo');

function labelDate(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

function shiftDate(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Pick the run of a daily train that matters right now: the one running now,
 * otherwise the next one that starts today.
 */
function chooseRunDate(train, delayMinutes, nowLabelMs) {
  const today = labelDate(nowLabelMs);
  for (const offset of [0, -1, -2]) {
    const date = shiftDate(today, offset);
    const tl = buildTrainTimeline(train, date, delayMinutes);
    if (nowLabelMs >= tl.startMs - 3 * 3600000 && nowLabelMs <= tl.endMs + 3600000) return date;
  }
  return today;
}

/**
 * Live running status of one train, worked out from its timetable and delay
 * (the Live Train Status screen).
 */
function computeLiveStatus(train, startDate, delayMinutes = 0, nowLabelMs = nowAsJourneyLabelMs()) {
  const delay = Number(delayMinutes || 0);
  const tl = buildTrainTimeline(train, startDate, delay);
  const sched = buildTrainTimeline(train, startDate, 0);
  const pos = getTrainPositionAt(tl, nowLabelMs);
  const last = tl.stops.length - 1;

  const stops = tl.stops.map((s, i) => {
    const sch = sched.stops[i];
    let state = 'upcoming';
    if (i === last ? nowLabelMs >= s.arrMs : nowLabelMs > s.depMs) state = 'departed';
    else if (nowLabelMs >= s.arrMs && i !== 0) state = 'here';
    else if (i === 0 && nowLabelMs >= s.arrMs - 30 * 60000 && nowLabelMs <= s.depMs) state = 'here';
    return {
      index: i,
      code: s.station_code,
      name: s.station_name,
      city: s.city,
      platform: s.platform,
      distance_km: s.distance_km,
      day: s.day_offset,
      halt_minutes: Math.round((s.depMs - s.arrMs) / 60000),
      scheduled_arrival: sch.arrFormatted.time,
      scheduled_departure: sch.depFormatted.time,
      expected_arrival: s.arrFormatted.time,
      expected_departure: s.depFormatted.time,
      expected_arrival_display: s.arrFormatted.display,
      arrMs: s.arrMs,
      depMs: s.depMs,
      lat: s.lat,
      lng: s.lng,
      state,
      eta_minutes: state === 'upcoming' ? Math.max(0, Math.round((s.arrMs - nowLabelMs) / 60000)) : 0,
    };
  });

  const origin = stops[0];
  const dest = stops[last];
  const nextStop = stops.find((s) => s.state === 'upcoming') || null;
  const currentStop = stops.find((s) => s.state === 'here') || null;
  const lastDeparted = [...stops].reverse().find((s) => s.state === 'departed') || null;

  let headline;
  let state;
  if (pos.status === 'NOT_STARTED') {
    state = 'NOT_STARTED';
    headline = `Not started yet. Leaves ${origin.name} at ${origin.expected_departure}`;
  } else if (pos.status === 'ARRIVED' || nowLabelMs >= tl.endMs) {
    state = 'ARRIVED';
    headline = `Reached ${dest.name} at ${dest.expected_arrival}`;
  } else if (pos.status === 'HALTED') {
    state = 'AT_STATION';
    headline = `At ${pos.currentStationName}${pos.platform ? ` · Platform ${pos.platform}` : ''}`;
  } else {
    state = 'RUNNING';
    headline = `Between ${pos.fromStationName} and ${pos.toStationName}`;
  }

  return {
    train: { number: train.train_number, name: train.name, type: train.type, operator: train.operator },
    startDate,
    delayMinutes: delay,
    delayText: delay > 0 ? `${delay} min late` : delay < 0 ? `${-delay} min early` : 'On time',
    now: formatJourneyTimestamp(nowLabelMs),
    nowMs: nowLabelMs,
    state,
    headline,
    position: {
      lat: pos.lat,
      lng: pos.lng,
      distanceKm: pos.distanceKm,
      speedKmh: pos.speedKmh,
      progressPct: pos.progressPct,
      segmentProgress: pos.segmentProgress ?? null,
      from: lastDeparted ? lastDeparted.code : null,
      to: nextStop ? nextStop.code : null,
    },
    totalKm: tl.totalDistanceKm,
    remainingKm: Number(Math.max(0, tl.totalDistanceKm - (pos.distanceKm || 0)).toFixed(1)),
    origin: { code: origin.code, name: origin.name, departure: origin.expected_departure },
    destination: { code: dest.code, name: dest.name, arrival: dest.expected_arrival, arrival_display: dest.expected_arrival_display },
    currentStop: currentStop ? currentStop.code : null,
    nextStop: nextStop ? { code: nextStop.code, name: nextStop.name, eta_minutes: nextStop.eta_minutes, expected_arrival: nextStop.expected_arrival, platform: nextStop.platform } : null,
    stops,
  };
}

module.exports = { computeLiveStatus, chooseRunDate, labelDate };

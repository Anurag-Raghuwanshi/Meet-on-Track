const { buildTrainTimeline, analyzeCommonStations, assessFeasibility } = require('./meetEngine');
const { formatJourneyTimestamp, formatDurationMinutes } = require('../utils/geo');

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date format (expected YYYY-MM-DD): ${dateStr}`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Reverse planning: the friend's train is known. Which train should I take
 * so that both trains halt at the same station at the same time?
 */
function reversePlan(trainService, { friend_train, friend_date, friend_delay = 0, from_station = '' }) {
  if (!friend_train || !friend_date) throw new Error('friend_train and friend_date are required');
  const friend = trainService.getTrainWithStops(friend_train);
  if (!friend) {
    const err = new Error(`Train ${friend_train} not found`);
    err.status = 404;
    throw err;
  }
  const friendTl = buildTrainTimeline(friend, friend_date, Number(friend_delay || 0));
  const boardCode = String(from_station || '').trim().toUpperCase();

  const options = [];
  for (const summary of trainService.listTrains()) {
    if (summary.train_number === friend.train_number) continue;
    const train = trainService.getTrainWithStops(summary.train_number);
    const boardIdx = boardCode ? train.stops.findIndex((s) => s.station_code === boardCode) : 0;
    if (boardIdx < 0) continue;

    for (const offset of [-1, 0, 1]) {
      const startDate = addDays(friend_date, offset);
      const tl = buildTrainTimeline(train, startDate, 0);
      const allCommon = analyzeCommonStations(tl, friendTl).filter((c) => c.stopIndexA > boardIdx);
      const board = tl.stops[boardIdx];

      // You can also get down at the station and wait a little for your friend's train.
      for (const c of allCommon.filter((x) => !x.hasPlatformOverlap && x.firstArrivingTrain === 'A')) {
        // Wait from the moment you get down until your friend's train arrives.
        const wait = Math.round((c.trainB.arrMs - c.trainA.arrMs) / 60000);
        if (wait > 60) continue;
        options.push({
          train_number: train.train_number,
          name: train.name,
          start_date: startDate,
          board_station: board.station_code,
          board_station_name: board.station_name,
          board_time: board.depFormatted.display,
          meet_station: c.station_code,
          meet_station_name: c.station_name,
          meet_window: `Get down at ${c.trainA.arr.slice(-5)}, friend arrives ${c.trainB.arr.slice(-5)}`,
          overlapMinutes: 0,
          waitMinutes: wait,
          your_platform: c.trainA.platform,
          friend_platform: c.trainB.platform,
          feasibility: { level: 'TIGHT', label: `Get down & wait ${formatDurationMinutes(wait)}`, score: Math.max(20, 60 - wait) },
        });
      }

      const common = allCommon.filter((c) => c.hasPlatformOverlap);
      for (const c of common) {
        const rating = assessFeasibility(
          'STATION_MEETUP',
          { nearestStation: { code: c.station_code } },
          [c],
          'You',
          'Friend'
        );
        options.push({
          train_number: train.train_number,
          name: train.name,
          start_date: startDate,
          board_station: board.station_code,
          board_station_name: board.station_name,
          board_time: board.depFormatted.display,
          meet_station: c.station_code,
          meet_station_name: c.station_name,
          meet_window: `${c.overlapWindow.startDisplay} – ${c.overlapWindow.endDisplay.slice(-5)}`,
          overlapMinutes: c.overlapMinutes,
          your_platform: c.trainA.platform,
          friend_platform: c.trainB.platform,
          feasibility: { level: rating.level, label: rating.label, score: rating.score },
        });
      }
    }
  }

  const LEVEL_RANK = { COMFORTABLE: 3, TIGHT: 2, WAVE_ONLY: 1, NOT_POSSIBLE: 0 };
  const rank = (o) => LEVEL_RANK[o.feasibility.level] ?? 0;
  const bestPerTrain = new Map();
  for (const o of options.sort((a, b) => rank(b) - rank(a) || b.feasibility.score - a.feasibility.score)) {
    if (!bestPerTrain.has(o.train_number)) bestPerTrain.set(o.train_number, o);
  }

  return {
    friend: {
      train_number: friend.train_number,
      name: friend.name,
      date: friend_date,
      delayMinutes: Number(friend_delay || 0),
    },
    from_station: boardCode || null,
    count: bestPerTrain.size,
    options: [...bestPerTrain.values()].slice(0, 8),
  };
}

/**
 * Pickup / station-visitor mode: when should I leave home to meet a train
 * at a station, and how long does it halt there?
 */
function pickupPlan(trainService, { train, date, station, delay, travel_minutes = 30, buffer_minutes = 15 }) {
  if (!train || !date || !station) throw new Error('train, date and station are required');
  const t = trainService.getTrainWithStops(train);
  if (!t) {
    const err = new Error(`Train ${train} not found`);
    err.status = 404;
    throw err;
  }
  const delayMinutes = delay !== undefined && delay !== '' && delay !== null ? Number(delay) : t.delay_minutes;
  const tl = buildTrainTimeline(t, date, delayMinutes);
  const code = String(station).trim().toUpperCase();
  const stop = tl.stops.find((s) => s.station_code === code);
  if (!stop) throw new Error(`Train ${t.train_number} does not stop at ${code}`);

  const travel = Math.max(0, Number(travel_minutes || 0));
  const buffer = Math.max(0, Number(buffer_minutes || 0));
  const leaveMs = stop.arrMs - (travel + buffer) * 60000;
  const haltMinutes = Math.round((stop.depMs - stop.arrMs) / 60000);
  const isOrigin = stop.stopIndex === 0;
  const isTerminus = stop.stopIndex === tl.stops.length - 1;

  let advice;
  if (isTerminus) advice = 'This is the last station, so there is plenty of time after the train arrives.';
  else if (isOrigin) advice = 'The train starts here. Reach the platform before departure.';
  else if (haltMinutes >= 5) advice = `The train halts for ${formatDurationMinutes(haltMinutes)} — enough time to meet or hand something over.`;
  else advice = `Only ${formatDurationMinutes(haltMinutes)} halt — wait on the platform before the train arrives, near your traveller's coach.`;

  return {
    train_number: t.train_number,
    name: t.name,
    station_code: stop.station_code,
    station_name: stop.station_name,
    platform: stop.platform,
    delayMinutes,
    arrival: stop.arrFormatted.display,
    departure: stop.depFormatted.display,
    haltMinutes,
    travelMinutes: travel,
    bufferMinutes: buffer,
    leaveAtMs: leaveMs,
    leaveAt: formatJourneyTimestamp(leaveMs).display,
    advice,
  };
}

module.exports = { reversePlan, pickupPlan, addDays };

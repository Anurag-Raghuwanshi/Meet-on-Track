const {
  haversineKm,
  interpolateCoords,
  toJourneyEpochMs,
  formatJourneyTimestamp,
  formatDurationMinutes,
} = require('../utils/geo');

function buildTrainTimeline(train, startDate, delayMinutes = 0) {
  const delay = Number(delayMinutes || 0);
  const stops = train.stops.map((stop, idx) => {
    const arrMs = toJourneyEpochMs(startDate, stop.day_offset, stop.arrival_time, delay);
    let depMs = toJourneyEpochMs(startDate, stop.day_offset, stop.departure_time, delay);
    if (depMs < arrMs) {
      depMs += 24 * 60 * 60 * 1000;
    }
    return {
      ...stop,
      stopIndex: idx,
      arrMs,
      depMs,
      arrFormatted: formatJourneyTimestamp(arrMs),
      depFormatted: formatJourneyTimestamp(depMs),
    };
  });

  const startMs = stops[0].depMs;
  const endMs = stops[stops.length - 1].arrMs;
  const totalDistanceKm = stops[stops.length - 1].distance_km;

  return {
    train_number: train.train_number,
    name: train.name,
    type: train.type,
    operator: train.operator,
    startDate,
    delayMinutes: delay,
    startMs,
    endMs,
    startFormatted: formatJourneyTimestamp(startMs),
    endFormatted: formatJourneyTimestamp(endMs),
    totalDistanceKm,
    stops,
  };
}

function getTrainPositionAt(timeline, epochMs) {
  const { stops } = timeline;
  const first = stops[0];
  const last = stops[stops.length - 1];

  if (epochMs < first.arrMs) {
    return {
      status: 'NOT_STARTED',
      lat: first.lat,
      lng: first.lng,
      distanceKm: 0,
      speedKmh: 0,
      currentStation: first.station_code,
      currentStationName: first.station_name,
      nextStation: stops[1] ? stops[1].station_code : first.station_code,
      minutesToDeparture: Math.round((first.depMs - epochMs) / 60000),
      progressPct: 0,
    };
  }

  if (epochMs >= last.arrMs) {
    return {
      status: 'ARRIVED',
      lat: last.lat,
      lng: last.lng,
      distanceKm: last.distance_km,
      speedKmh: 0,
      currentStation: last.station_code,
      currentStationName: last.station_name,
      nextStation: null,
      progressPct: 100,
    };
  }

  for (let i = 0; i < stops.length; i++) {
    const s = stops[i];
    if (epochMs >= s.arrMs && epochMs <= s.depMs) {
      return {
        status: 'HALTED',
        lat: s.lat,
        lng: s.lng,
        distanceKm: s.distance_km,
        speedKmh: 0,
        currentStation: s.station_code,
        currentStationName: s.station_name,
        platform: s.platform,
        nextStation: stops[i + 1] ? stops[i + 1].station_code : null,
        progressPct: Number(((s.distance_km / Math.max(1, timeline.totalDistanceKm)) * 100).toFixed(1)),
      };
    }

    if (i < stops.length - 1) {
      const next = stops[i + 1];
      if (epochMs > s.depMs && epochMs < next.arrMs) {
        const segDurationMs = Math.max(1, next.arrMs - s.depMs);
        const ratio = (epochMs - s.depMs) / segDurationMs;
        const coords = interpolateCoords({ lat: s.lat, lng: s.lng }, { lat: next.lat, lng: next.lng }, ratio);
        const segDistKm = Math.max(0, next.distance_km - s.distance_km);
        const distanceKm = s.distance_km + segDistKm * ratio;
        const speedKmh = segDistKm / (segDurationMs / 3600000);

        return {
          status: 'IN_TRANSIT',
          lat: coords.lat,
          lng: coords.lng,
          distanceKm: Number(distanceKm.toFixed(1)),
          speedKmh: Number(speedKmh.toFixed(1)),
          fromStation: s.station_code,
          fromStationName: s.station_name,
          toStation: next.station_code,
          toStationName: next.station_name,
          segmentProgress: Number((ratio * 100).toFixed(1)),
          progressPct: Number(((distanceKm / Math.max(1, timeline.totalDistanceKm)) * 100).toFixed(1)),
        };
      }
    }
  }

  return {
    status: 'ARRIVED',
    lat: last.lat,
    lng: last.lng,
    distanceKm: last.distance_km,
    speedKmh: 0,
    progressPct: 100,
  };
}

function analyzeCommonStations(timelineA, timelineB) {
  const mapB = new Map();
  timelineB.stops.forEach((s) => mapB.set(s.station_code, s));

  const common = [];
  for (const stopA of timelineA.stops) {
    const stopB = mapB.get(stopA.station_code);
    if (!stopB) continue;

    const overlapStart = Math.max(stopA.arrMs, stopB.arrMs);
    const overlapEnd = Math.min(stopA.depMs, stopB.depMs);
    const hasPlatformOverlap = overlapStart <= overlapEnd;
    const overlapMinutes = hasPlatformOverlap ? Math.round((overlapEnd - overlapStart) / 60000) : 0;

    let waitGapMinutes = 0;
    let firstArrivingTrain = null;
    if (!hasPlatformOverlap) {
      if (stopA.depMs < stopB.arrMs) {
        waitGapMinutes = Math.round((stopB.arrMs - stopA.depMs) / 60000);
        firstArrivingTrain = 'A';
      } else {
        waitGapMinutes = Math.round((stopA.arrMs - stopB.depMs) / 60000);
        firstArrivingTrain = 'B';
      }
    }

    common.push({
      station_code: stopA.station_code,
      station_name: stopA.station_name,
      city: stopA.city,
      lat: stopA.lat,
      lng: stopA.lng,
      stopIndexA: stopA.stopIndex,
      stopIndexB: stopB.stopIndex,
      trainA: {
        arrMs: stopA.arrMs,
        depMs: stopA.depMs,
        arr: stopA.arrFormatted.display,
        dep: stopA.depFormatted.display,
        platform: stopA.platform,
        distance_km: stopA.distance_km,
      },
      trainB: {
        arrMs: stopB.arrMs,
        depMs: stopB.depMs,
        arr: stopB.arrFormatted.display,
        dep: stopB.depFormatted.display,
        platform: stopB.platform,
        distance_km: stopB.distance_km,
      },
      hasPlatformOverlap,
      overlapMinutes,
      overlapWindow: hasPlatformOverlap
        ? {
            startMs: overlapStart,
            endMs: overlapEnd,
            startDisplay: formatJourneyTimestamp(overlapStart).display,
            endDisplay: formatJourneyTimestamp(overlapEnd).display,
          }
        : null,
      waitGapMinutes,
      firstArrivingTrain,
    });
  }

  return common;
}

function findCorridorMeetPoints(timelineA, timelineB, commonStations) {
  if (commonStations.length < 2) {
    return { corridorShared: false, direction: null, crossings: [], sharedAxisStations: [] };
  }

  const ordered = [...commonStations].sort((a, b) => a.stopIndexA - b.stopIndexA);

  let oppositeCount = 0;
  let sameCount = 0;
  for (let i = 0; i < ordered.length - 1; i++) {
    if (ordered[i + 1].stopIndexB < ordered[i].stopIndexB) {
      oppositeCount++;
    } else if (ordered[i + 1].stopIndexB > ordered[i].stopIndexB) {
      sameCount++;
    }
  }

  const direction = oppositeCount >= sameCount ? 'OPPOSITE' : 'SAME_DIRECTION';

  const firstCommon = ordered[0];
  const lastCommon = ordered[ordered.length - 1];
  const corridorStartKmA = firstCommon.trainA.distance_km;
  const corridorEndKmA = lastCommon.trainA.distance_km;
  const corridorLengthKm = Math.max(1, corridorEndKmA - corridorStartKmA);

  const eventsA = [];
  for (let i = firstCommon.stopIndexA; i <= lastCommon.stopIndexA; i++) {
    const s = timelineA.stops[i];
    const normKm = Number((s.distance_km - corridorStartKmA).toFixed(2));
    eventsA.push({ ms: s.arrMs, km: normKm, station_code: s.station_code, station_name: s.station_name, lat: s.lat, lng: s.lng });
    if (s.depMs > s.arrMs) {
      eventsA.push({ ms: s.depMs, km: normKm, station_code: s.station_code, station_name: s.station_name, lat: s.lat, lng: s.lng });
    }
  }

  const commonAnchorByCode = new Map();
  ordered.forEach((c) => {
    commonAnchorByCode.set(c.station_code, c.trainA.distance_km - corridorStartKmA);
  });

  const minIdxB = Math.min(...ordered.map((c) => c.stopIndexB));
  const maxIdxB = Math.max(...ordered.map((c) => c.stopIndexB));

  const stopsBInCorridor = timelineB.stops.slice(minIdxB, maxIdxB + 1);
  const eventsB = [];

  const anchorPositions = [];
  stopsBInCorridor.forEach((s, idx) => {
    if (commonAnchorByCode.has(s.station_code)) {
      anchorPositions.push({ idx, normKm: commonAnchorByCode.get(s.station_code), distB: s.distance_km });
    }
  });

  for (let idx = 0; idx < stopsBInCorridor.length; idx++) {
    const s = stopsBInCorridor[idx];
    let normKm;
    if (commonAnchorByCode.has(s.station_code)) {
      normKm = commonAnchorByCode.get(s.station_code);
    } else {
      let prevAnchor = anchorPositions[0];
      let nextAnchor = anchorPositions[anchorPositions.length - 1];
      for (let a = 0; a < anchorPositions.length - 1; a++) {
        if (idx >= anchorPositions[a].idx && idx <= anchorPositions[a + 1].idx) {
          prevAnchor = anchorPositions[a];
          nextAnchor = anchorPositions[a + 1];
          break;
        }
      }
      const spanB = Math.max(0.001, nextAnchor.distB - prevAnchor.distB);
      const frac = (s.distance_km - prevAnchor.distB) / spanB;
      normKm = prevAnchor.normKm + frac * (nextAnchor.normKm - prevAnchor.normKm);
    }
    const roundedKm = Number(normKm.toFixed(2));
    eventsB.push({ ms: s.arrMs, km: roundedKm, station_code: s.station_code, station_name: s.station_name, lat: s.lat, lng: s.lng });
    if (s.depMs > s.arrMs) {
      eventsB.push({ ms: s.depMs, km: roundedKm, station_code: s.station_code, station_name: s.station_name, lat: s.lat, lng: s.lng });
    }
  }

  const crossings = [];
  for (let i = 0; i < eventsA.length - 1; i++) {
    const a1 = eventsA[i];
    const a2 = eventsA[i + 1];
    if (a2.ms === a1.ms) continue;

    for (let j = 0; j < eventsB.length - 1; j++) {
      const b1 = eventsB[j];
      const b2 = eventsB[j + 1];
      if (b2.ms === b1.ms) continue;

      const tMin = Math.max(a1.ms, b1.ms);
      const tMax = Math.min(a2.ms, b2.ms);
      if (tMin > tMax) continue;

      const va = (a2.km - a1.km) / (a2.ms - a1.ms);
      const vb = (b2.km - b1.km) / (b2.ms - b1.ms);

      const kmA_min = a1.km + va * (tMin - a1.ms);
      const kmB_min = b1.km + vb * (tMin - b1.ms);
      const kmA_max = a1.km + va * (tMax - a1.ms);
      const kmB_max = b1.km + vb * (tMax - b1.ms);

      const diffMin = kmA_min - kmB_min;
      const diffMax = kmA_max - kmB_max;

      if (diffMin * diffMax <= 0 && Math.abs(va - vb) > 1e-12) {
        const tMeet = tMin + (diffMin / (vb - va));
        if (tMeet >= tMin - 1 && tMeet <= tMax + 1) {
          const clampedMeet = Math.max(tMin, Math.min(tMax, tMeet));
          const meetKm = a1.km + va * (clampedMeet - a1.ms);
          const posA = getTrainPositionAt(timelineA, clampedMeet);
          const posB = getTrainPositionAt(timelineB, clampedMeet);
          const meetCoords = interpolateCoords(posA, posB, 0.5);

          const alreadyExists = crossings.some((c) => Math.abs(c.meetMs - clampedMeet) < 60000);
          if (!alreadyExists) {
            crossings.push({
              meetMs: Math.round(clampedMeet),
              meetFormatted: formatJourneyTimestamp(Math.round(clampedMeet)),
              corridorKm: Number(meetKm.toFixed(1)),
              corridorProgressPct: Number(((meetKm / corridorLengthKm) * 100).toFixed(1)),
              coords: meetCoords,
              kind: direction === 'OPPOSITE' ? 'CROSSING' : 'OVERTAKE',
              relativeSpeedKmh: Number((Math.abs(va - vb) * 3600000).toFixed(1)),
              posA,
              posB,
              segmentA: `${a1.station_code} → ${a2.station_code}`,
              segmentB: `${b1.station_code} → ${b2.station_code}`,
            });
          }
        }
      }
    }
  }

  const sharedAxisStations = ordered.map((c) => ({
    code: c.station_code,
    name: c.station_name,
    corridorKm: Number((c.trainA.distance_km - corridorStartKmA).toFixed(1)),
  }));

  return {
    corridorShared: true,
    direction,
    corridorLengthKm: Number(corridorLengthKm.toFixed(1)),
    sharedAxisStations,
    mareySeriesA: eventsA,
    mareySeriesB: eventsB,
    crossings,
  };
}

function findClosestGeographicApproach(timelineA, timelineB) {
  const overlapStart = Math.max(timelineA.startMs, timelineB.startMs);
  const overlapEnd = Math.min(timelineA.endMs, timelineB.endMs);

  if (overlapStart > overlapEnd) {
    return {
      hasTimeOverlap: false,
      gapHours: Number(((overlapStart - overlapEnd) / 3600000).toFixed(1)),
    };
  }

  const stepMs = 2 * 60 * 1000;
  let bestMs = overlapStart;
  let bestDistKm = Infinity;

  for (let t = overlapStart; t <= overlapEnd; t += stepMs) {
    const pA = getTrainPositionAt(timelineA, t);
    const pB = getTrainPositionAt(timelineB, t);
    const d = haversineKm(pA.lat, pA.lng, pB.lat, pB.lng);
    if (d < bestDistKm) {
      bestDistKm = d;
      bestMs = t;
    }
  }

  const fineStart = Math.max(overlapStart, bestMs - 3 * 60 * 1000);
  const fineEnd = Math.min(overlapEnd, bestMs + 3 * 60 * 1000);
  for (let t = fineStart; t <= fineEnd; t += 5000) {
    const pA = getTrainPositionAt(timelineA, t);
    const pB = getTrainPositionAt(timelineB, t);
    const d = haversineKm(pA.lat, pA.lng, pB.lat, pB.lng);
    if (d < bestDistKm) {
      bestDistKm = d;
      bestMs = t;
    }
  }

  const posA = getTrainPositionAt(timelineA, bestMs);
  const posB = getTrainPositionAt(timelineB, bestMs);

  return {
    hasTimeOverlap: true,
    closestMs: bestMs,
    closestFormatted: formatJourneyTimestamp(bestMs),
    minDistanceKm: Number(bestDistKm.toFixed(2)),
    midpointCoords: interpolateCoords(posA, posB, 0.5),
    posA,
    posB,
  };
}

function findNearestStation(lat, lng, stopsA, stopsB) {
  const seen = new Set();
  const candidates = [];
  for (const s of [...stopsA, ...stopsB]) {
    if (!seen.has(s.station_code)) {
      seen.add(s.station_code);
      candidates.push(s);
    }
  }
  let nearest = null;
  let minKm = Infinity;
  for (const st of candidates) {
    const d = haversineKm(lat, lng, st.lat, st.lng);
    if (d < minKm) {
      minKm = d;
      nearest = {
        code: st.station_code,
        name: st.station_name,
        city: st.city,
        distanceKm: Number(d.toFixed(1)),
      };
    }
  }
  return nearest;
}

// ---------------------------------------------------------------------------
// Feasibility: can the two travellers actually meet?
// ---------------------------------------------------------------------------
const FEASIBILITY_LABELS = {
  COMFORTABLE: 'Comfortable',
  TIGHT: 'Tight',
  WAVE_ONLY: 'Passing only',
  NOT_POSSIBLE: 'Not possible',
};

function rateStationOverlap(station) {
  const overlap = station.overlapMinutes;
  const pfKnown = Boolean(station.trainA.platform) && Boolean(station.trainB.platform);
  const samePlatform = pfKnown && String(station.trainA.platform) === String(station.trainB.platform);
  const reasons = [`Both trains halt together for ${formatDurationMinutes(overlap)} at ${station.station_name}.`];
  reasons.push(
    !pfKnown
      ? 'Platform numbers are not known yet — check the station display board and allow about 5 min to cross over.'
      : samePlatform
        ? `Same platform (PF ${station.trainA.platform}) — no bridge to cross.`
        : `Different platforms (PF ${station.trainA.platform} & PF ${station.trainB.platform}) — allow about 5 min to cross the foot over bridge.`
  );

  let level;
  if (overlap >= 10 || (overlap >= 6 && samePlatform)) level = 'COMFORTABLE';
  else if (overlap >= 4 || (overlap >= 1 && samePlatform)) level = 'TIGHT';
  else level = 'NOT_POSSIBLE';

  const score = Math.max(0, Math.min(100, 35 + overlap * 6 + (samePlatform ? 15 : 0)));
  return { level, score, samePlatform, reasons };
}

function assessFeasibility(verdictType, primaryMeet, commonStations, personA, personB) {
  const overlaps = commonStations.filter((c) => c.hasPlatformOverlap);
  const alternatives = overlaps
    .map((c) => ({
      station_code: c.station_code,
      station_name: c.station_name,
      overlapMinutes: c.overlapMinutes,
      window: `${c.overlapWindow.startDisplay.slice(-5)}–${c.overlapWindow.endDisplay.slice(-5)}`,
      ...rateStationOverlap(c),
    }))
    .sort((a, b) => b.score - a.score);

  let result;
  if (verdictType === 'STATION_MEETUP' && primaryMeet) {
    const station = overlaps.find((c) => c.station_code === primaryMeet.nearestStation.code) || overlaps[0];
    result = rateStationOverlap(station);
  } else if (verdictType === 'ON_TRACK_CROSSING' || verdictType === 'ON_TRACK_OVERTAKE') {
    result = {
      level: 'WAVE_ONLY',
      score: 30,
      reasons: [
        'The trains pass each other while moving, so you cannot get off and meet.',
        'You can see each other from the window — an alert is sent two minutes before.',
      ],
    };
  } else if (verdictType === 'STATION_WAIT_MEETUP' || verdictType === 'NEAR_PASS' || verdictType === 'CLOSEST_APPROACH') {
    result = {
      level: 'NOT_POSSIBLE',
      score: verdictType === 'NEAR_PASS' ? 15 : 10,
      reasons: ['The two trains are never at the same station at the same time.'],
    };
  } else {
    result = { level: 'NOT_POSSIBLE', score: 0, reasons: ['The journeys do not overlap in time on the selected dates.'] };
  }

  const primaryCode = primaryMeet && primaryMeet.nearestStation ? primaryMeet.nearestStation.code : null;
  const betterOption = alternatives.find((a) => a.station_code !== primaryCode && a.score > result.score) || null;

  let fallback = null;
  if (betterOption) {
    fallback = {
      kind: 'BETTER_STATION',
      message: `Better option: ${betterOption.station_name} (${betterOption.station_code}), ${formatDurationMinutes(betterOption.overlapMinutes)} together, ${betterOption.window}.`,
      station: betterOption,
    };
  } else if (result.level === 'NOT_POSSIBLE' || result.level === 'WAVE_ONLY') {
    const bestWait = commonStations
      .filter((c) => !c.hasPlatformOverlap && c.waitGapMinutes <= 90)
      .sort((a, b) => a.waitGapMinutes - b.waitGapMinutes)[0];
    if (bestWait) {
      const first = bestWait.firstArrivingTrain === 'A' ? personA : personB;
      fallback = {
        kind: 'BREAK_JOURNEY',
        message: `${first} can get down at ${bestWait.station_name} (${bestWait.station_code}) and wait ${formatDurationMinutes(bestWait.waitGapMinutes)} for the other train.`,
        station: { station_code: bestWait.station_code, station_name: bestWait.station_name, waitGapMinutes: bestWait.waitGapMinutes },
      };
    }
  }

  return {
    level: result.level,
    label: FEASIBILITY_LABELS[result.level],
    score: result.score,
    reasons: result.reasons,
    fallback,
    alternatives: alternatives.slice(0, 3),
  };
}

// ---------------------------------------------------------------------------
// Distance gap between the two trains over time
// ---------------------------------------------------------------------------
function buildGapSeries(timelineA, timelineB, points = 72) {
  const start = Math.max(timelineA.startMs, timelineB.startMs);
  const end = Math.min(timelineA.endMs, timelineB.endMs);
  if (start >= end) return { points: [], minKm: null, maxKm: null };
  const step = (end - start) / (points - 1);
  const series = [];
  for (let i = 0; i < points; i++) {
    const t = Math.round(start + step * i);
    const pA = getTrainPositionAt(timelineA, t);
    const pB = getTrainPositionAt(timelineB, t);
    series.push({ ms: t, km: Number(haversineKm(pA.lat, pA.lng, pB.lat, pB.lng).toFixed(1)) });
  }
  const kms = series.map((p) => p.km);
  return { points: series, minKm: Math.min(...kms), maxKm: Math.max(...kms) };
}

// ---------------------------------------------------------------------------
// Smart alerts (meeting reminders and crossing alerts)
// ---------------------------------------------------------------------------
function buildAlerts(verdictType, primaryMeet, platformMeetups, corridor, timelineA, timelineB) {
  const alerts = [];
  const push = (atMs, type, title, message) =>
    alerts.push({ atMs, display: formatJourneyTimestamp(atMs).display, type, title, message });

  if (verdictType === 'STATION_MEETUP' && platformMeetups.length > 0) {
    const m = platformMeetups.find((p) => primaryMeet && p.station_code === primaryMeet.nearestStation.code) || platformMeetups[0];
    push(m.overlapWindow.startMs - 30 * 60000, 'REMINDER', 'Meeting in 30 minutes', `Get ready for ${m.station_name}. Move towards the door of your coach.`);
    push(m.overlapWindow.startMs - 10 * 60000, 'GET_READY', 'Meeting in 10 minutes', `Platforms: Train ${timelineA.train_number} on PF ${m.trainA.platform}, Train ${timelineB.train_number} on PF ${m.trainB.platform}.`);
    push(m.overlapWindow.startMs, 'MEET_NOW', 'Both trains are at the station', `Meet now at ${m.station_name} — you have ${formatDurationMinutes(m.overlapMinutes)}.`);
  }

  for (const c of corridor.crossings || []) {
    const near = c.segmentA;
    push(
      c.meetMs - 2 * 60000,
      c.kind === 'CROSSING' ? 'CROSSING' : 'OVERTAKE',
      c.kind === 'CROSSING' ? 'Trains pass each other in 2 minutes' : 'Overtake in 2 minutes',
      `Look out of the window between ${near}. Relative speed ${c.relativeSpeedKmh} km/h.`
    );
  }

  return alerts.sort((a, b) => a.atMs - b.atMs);
}

function calculateMeetPoint({
  trainA,
  trainB,
  dateA,
  dateB,
  delayA = 0,
  delayB = 0,
  personA = 'Traveller A',
  personB = 'Traveller B',
}) {
  if (!trainA || !trainB) {
    throw new Error('Both Train A and Train B are required.');
  }
  if (!trainA.stops || trainA.stops.length < 2 || !trainB.stops || trainB.stops.length < 2) {
    throw new Error('Both trains must have at least 2 stops.');
  }
  if (trainA.train_number === trainB.train_number && String(dateA) === String(dateB)) {
    throw new Error('Both travellers are on the same train on the same date, so no meeting point is needed.');
  }

  const timelineA = buildTrainTimeline(trainA, dateA, delayA);
  const timelineB = buildTrainTimeline(trainB, dateB, delayB);

  const commonStations = analyzeCommonStations(timelineA, timelineB);
  const corridor = findCorridorMeetPoints(timelineA, timelineB, commonStations);
  const geoApproach = findClosestGeographicApproach(timelineA, timelineB);

  const platformMeetups = commonStations.filter((c) => c.hasPlatformOverlap);
  const sortedByGap = [...commonStations].sort((a, b) => a.waitGapMinutes - b.waitGapMinutes);

  let verdictType = 'NO_TIME_OVERLAP';
  let headline = 'No active journey overlap on selected dates';
  let subheadline = 'Adjust one of the travel dates so both trains are running at the same time.';
  let primaryMeet = null;

  if (platformMeetups.length > 0) {
    const m = platformMeetups[0];
    const midMs = Math.round((m.overlapWindow.startMs + m.overlapWindow.endMs) / 2);
    verdictType = 'STATION_MEETUP';
    headline = `Meet on platform at ${m.station_name} (${m.station_code})`;
    subheadline = `Both trains halt together for ${formatDurationMinutes(m.overlapMinutes)} (${m.overlapWindow.startDisplay} – ${m.overlapWindow.endDisplay}).`;
    primaryMeet = {
      meetMs: midMs,
      meetFormatted: formatJourneyTimestamp(midMs),
      coords: { lat: m.lat, lng: m.lng },
      nearestStation: { code: m.station_code, name: m.station_name, city: m.city, distanceKm: 0 },
      overlapMinutes: m.overlapMinutes,
      posA: getTrainPositionAt(timelineA, midMs),
      posB: getTrainPositionAt(timelineB, midMs),
    };
  } else if (corridor.crossings.length > 0) {
    const c = corridor.crossings[0];
    const nearest = findNearestStation(c.coords.lat, c.coords.lng, timelineA.stops, timelineB.stops);
    verdictType = c.kind === 'CROSSING' ? 'ON_TRACK_CROSSING' : 'ON_TRACK_OVERTAKE';
    headline =
      c.kind === 'CROSSING'
        ? `Trains cross on track near ${nearest.name} (${nearest.code})`
        : `${timelineA.train_number} & ${timelineB.train_number} overtake near ${nearest.name} (${nearest.code})`;
    subheadline = `Exact meet at ${c.meetFormatted.display} (${nearest.distanceKm} km from ${nearest.code}) with ${c.relativeSpeedKmh} km/h closing speed.`;
    primaryMeet = {
      meetMs: c.meetMs,
      meetFormatted: c.meetFormatted,
      coords: c.coords,
      nearestStation: nearest,
      relativeSpeedKmh: c.relativeSpeedKmh,
      segmentA: c.segmentA,
      segmentB: c.segmentB,
      posA: c.posA,
      posB: c.posB,
    };
  } else if (geoApproach.hasTimeOverlap) {
    const nearest = findNearestStation(
      geoApproach.midpointCoords.lat,
      geoApproach.midpointCoords.lng,
      timelineA.stops,
      timelineB.stops
    );
    verdictType = geoApproach.minDistanceKm <= 15 ? 'NEAR_PASS' : 'CLOSEST_APPROACH';
    headline = `Closest pass: ${geoApproach.minDistanceKm} km apart near ${nearest.name} (${nearest.code})`;
    subheadline =
      sortedByGap.length > 0
        ? `Or meet at common station ${sortedByGap[0].station_name} (${sortedByGap[0].station_code}) with a ${formatDurationMinutes(sortedByGap[0].waitGapMinutes)} wait gap.`
        : `Trains run on separate routes; closest geographic distance occurs at ${geoApproach.closestFormatted.display}.`;
    primaryMeet = {
      meetMs: geoApproach.closestMs,
      meetFormatted: geoApproach.closestFormatted,
      coords: geoApproach.midpointCoords,
      nearestStation: nearest,
      distanceApartKm: geoApproach.minDistanceKm,
      posA: geoApproach.posA,
      posB: geoApproach.posB,
    };
  } else if (sortedByGap.length > 0) {
    const best = sortedByGap[0];
    verdictType = 'STATION_WAIT_MEETUP';
    headline = `No moving overlap — nearest common station is ${best.station_name} (${best.station_code})`;
    subheadline = `${best.firstArrivingTrain === 'A' ? personA : personB} arrives first; wait time is ${formatDurationMinutes(best.waitGapMinutes)}.`;
  }

  const simStartMs = Math.min(timelineA.startMs, timelineB.startMs);
  const simEndMs = Math.max(timelineA.endMs, timelineB.endMs);
  const feasibility = assessFeasibility(verdictType, primaryMeet, commonStations, personA, personB);

  // The headline must agree with the feasibility rating shown next to it.
  if (verdictType === 'STATION_MEETUP' && feasibility.level === 'NOT_POSSIBLE' && primaryMeet) {
    const st = primaryMeet.nearestStation;
    const win = platformMeetups[0].overlapWindow;
    headline = `Only ${primaryMeet.overlapMinutes} min together at ${st.name} (${st.code})`;
    subheadline = `Both trains stop there from ${win.startDisplay} to ${win.endDisplay.slice(-5)}, which is too short to meet.`;
  }

  return {
    meta: {
      personA,
      personB,
      calculatedAt: new Date().toISOString(),
    },
    verdict: {
      type: verdictType,
      headline,
      subheadline,
      primaryMeet,
    },
    feasibility,
    gapSeries: buildGapSeries(timelineA, timelineB),
    alerts: buildAlerts(verdictType, primaryMeet, platformMeetups, corridor, timelineA, timelineB),
    timelineA,
    timelineB,
    commonStations,
    platformMeetups,
    bestStationWaitOption: sortedByGap[0] || null,
    corridor,
    geoApproach,
    simulation: {
      startMs: simStartMs,
      endMs: simEndMs,
      startFormatted: formatJourneyTimestamp(simStartMs),
      endFormatted: formatJourneyTimestamp(simEndMs),
      defaultCursorMs: primaryMeet ? primaryMeet.meetMs : Math.round((simStartMs + simEndMs) / 2),
    },
  };
}

module.exports = {
  buildTrainTimeline,
  getTrainPositionAt,
  analyzeCommonStations,
  findCorridorMeetPoints,
  findClosestGeographicApproach,
  assessFeasibility,
  buildGapSeries,
  buildAlerts,
  calculateMeetPoint,
};

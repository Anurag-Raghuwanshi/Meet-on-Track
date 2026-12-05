const { buildTrainTimeline } = require('./meetEngine');
const { haversineKm } = require('../utils/geo');

// Timetable times are stored as Indian local time (IST). The engine keeps them
// as "UTC labels", so the real clock must be shifted by +5:30 before comparing.
const IST_OFFSET_MS = 330 * 60000;
const MAX_OFF_ROUTE_KM = 30;
const STATION_RADIUS_KM = 2;

function nowAsJourneyLabelMs() {
  return Date.now() + IST_OFFSET_MS;
}

function projectOnSegment(p, a, b) {
  // Equirectangular projection around the segment start (accurate enough for < 300 km).
  const kx = 111.32 * Math.cos((a.lat * Math.PI) / 180);
  const ky = 110.57;
  const bx = (b.lng - a.lng) * kx;
  const by = (b.lat - a.lat) * ky;
  const px = (p.lng - a.lng) * kx;
  const py = (p.lat - a.lat) * ky;
  const len2 = bx * bx + by * by;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / len2));
  const dx = px - t * bx;
  const dy = py - t * by;
  return { t, offKm: Math.sqrt(dx * dx + dy * dy) };
}

/**
 * Match a GPS point to a train's route and estimate how late the train is.
 * nowLabelMs is the current time expressed in the same "IST as UTC" frame
 * as the timetable.
 */
function estimateDelayFromGps(train, startDate, { lat, lng }, nowLabelMs = nowAsJourneyLabelMs()) {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
    throw new Error('lat and lng must be valid numbers');
  }
  const point = { lat: Number(lat), lng: Number(lng) };
  const tl = buildTrainTimeline(train, startDate, 0);
  const stops = tl.stops;

  // 1. Is the traveller at (or very near) a station?
  let nearestStop = null;
  let nearestStopKm = Infinity;
  for (const s of stops) {
    const d = haversineKm(point.lat, point.lng, s.lat, s.lng);
    if (d < nearestStopKm) {
      nearestStopKm = d;
      nearestStop = s;
    }
  }

  let scheduledMs;
  let where;
  let offRouteKm;
  if (nearestStopKm <= STATION_RADIUS_KM) {
    offRouteKm = nearestStopKm;
    where = `At ${nearestStop.station_name} (${nearestStop.station_code})`;
    if (nowLabelMs < nearestStop.arrMs) scheduledMs = nearestStop.arrMs;
    else if (nowLabelMs > nearestStop.depMs) scheduledMs = nearestStop.depMs;
    else scheduledMs = nowLabelMs; // inside the scheduled halt: on time
  } else {
    // 2. Otherwise find the closest segment between two stops.
    let best = null;
    for (let i = 0; i < stops.length - 1; i++) {
      const proj = projectOnSegment(point, stops[i], stops[i + 1]);
      if (!best || proj.offKm < best.offKm) best = { ...proj, i };
    }
    offRouteKm = best.offKm;
    const a = stops[best.i];
    const b = stops[best.i + 1];
    scheduledMs = a.depMs + best.t * (b.arrMs - a.depMs);
    where = `Between ${a.station_code} and ${b.station_code}`;
  }

  if (offRouteKm > MAX_OFF_ROUTE_KM) {
    return {
      onRoute: false,
      offRouteKm: Number(offRouteKm.toFixed(1)),
      message: `This location is ${offRouteKm.toFixed(0)} km away from the route of train ${train.train_number}.`,
    };
  }

  const delayMinutes = Math.max(-60, Math.min(720, Math.round((nowLabelMs - scheduledMs) / 60000)));
  return {
    onRoute: true,
    where,
    offRouteKm: Number(offRouteKm.toFixed(1)),
    delayMinutes,
    message:
      delayMinutes > 0
        ? `${where} — running about ${delayMinutes} min late.`
        : delayMinutes < 0
          ? `${where} — running about ${-delayMinutes} min early.`
          : `${where} — on time.`,
  };
}

module.exports = { estimateDelayFromGps, nowAsJourneyLabelMs, IST_OFFSET_MS };

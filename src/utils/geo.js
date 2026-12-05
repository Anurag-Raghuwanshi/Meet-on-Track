const EARTH_RADIUS_KM = 6371;

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

function interpolateCoords(p1, p2, ratio) {
  const t = Math.max(0, Math.min(1, ratio));
  return {
    lat: Number((p1.lat + (p2.lat - p1.lat) * t).toFixed(5)),
    lng: Number((p1.lng + (p2.lng - p1.lng) * t).toFixed(5)),
  };
}

function parseTimeToMinutes(hhmm) {
  if (!hhmm || typeof hhmm !== 'string') {
    throw new Error(`Invalid time string: ${hhmm}`);
  }
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) {
    throw new Error(`Invalid HH:MM time format: ${hhmm}`);
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error(`Time out of range: ${hhmm}`);
  }
  return hours * 60 + minutes;
}

function toJourneyEpochMs(dateStr, dayOffset, hhmm, delayMinutes = 0) {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr).trim());
  if (!dateMatch) {
    throw new Error(`Invalid date format (expected YYYY-MM-DD): ${dateStr}`);
  }
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]) - 1;
  const day = Number(dateMatch[3]);
  const mins = parseTimeToMinutes(hhmm);
  const baseUtc = Date.UTC(year, month, day, 0, 0, 0, 0);
  // Reject dates that do not exist (for example 2026-13-45 or 2026-02-30).
  const check = new Date(baseUtc);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month || check.getUTCDate() !== day) {
    throw new Error(`Invalid date (this date does not exist): ${dateStr}`);
  }
  const totalMinutes = (Math.max(1, Number(dayOffset || 1)) - 1) * 1440 + mins + Number(delayMinutes || 0);
  return baseUtc + totalMinutes * 60 * 1000;
}

function formatJourneyTimestamp(epochMs) {
  const d = new Date(epochMs);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const min = String(d.getUTCMinutes()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return {
    iso: `${yyyy}-${mm}-${dd}T${hh}:${min}:00`,
    date: `${yyyy}-${mm}-${dd}`,
    time: `${hh}:${min}`,
    display: `${dd} ${months[d.getUTCMonth()]} ${yyyy}, ${hh}:${min}`,
  };
}

function formatDurationMinutes(totalMinutes) {
  const rounded = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

module.exports = {
  haversineKm,
  interpolateCoords,
  parseTimeToMinutes,
  toJourneyEpochMs,
  formatJourneyTimestamp,
  formatDurationMinutes,
};

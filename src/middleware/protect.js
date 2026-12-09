/*
 * Protection for a public site:
 *   - adminOnly: adding trains and changing a train's delay change the data for every user,
 *     so on the internet only the site admin (who knows ADMIN_KEY) may do them.
 *   - rateLimit: each visitor (IP address) may write only so many times in a time window,
 *     so nobody can fill the database with junk journeys or meetups.
 * No extra npm packages: a small in-memory counter is enough for one server.
 */
const crypto = require('node:crypto');

function sameText(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function adminOnly(req, res, next) {
  const key = process.env.ADMIN_KEY;
  if (!key) {
    // On a developer's own computer everything stays open; on the public site it is closed.
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ error: 'Adding or changing trains is turned off on this site.' });
    }
    return next();
  }
  if (sameText(req.get('x-admin-key') || '', key)) return next();
  return res.status(403).json({ error: 'Only the site admin can add or change trains.' });
}

function rateLimit({ name, windowMs, max }) {
  const hits = new Map();
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (now > v.reset) hits.delete(k);
  }, windowMs);
  sweep.unref();
  return function limit(req, res, next) {
    const key = `${name}:${req.ip}`;
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || now > entry.reset) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)));
      return res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
    }
    return next();
  };
}

// Writes are limited; reading pages and train data is not.
function writeLimits({ writes = 120, gps = 600, windowMs = 10 * 60 * 1000 } = {}) {
  const general = rateLimit({ name: 'write', windowMs, max: writes });
  // Phones sharing GPS send a point every few seconds, so location updates get a bigger allowance.
  const location = rateLimit({ name: 'gps', windowMs, max: gps });
  return (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
    return (/\/location$/.test(req.path) ? location : general)(req, res, next);
  };
}

module.exports = { adminOnly, rateLimit, writeLimits };

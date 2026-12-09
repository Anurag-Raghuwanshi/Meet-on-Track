/*
 * The all-India timetable (datameet/railways, CC0) ships with the app as data/timetable.sqlite.gz:
 * only stations, trains and stops, no user data. A new server (Render, a VPS) has no database yet,
 * so on start the file is unpacked into place and the app has all 5,190 trains straight away.
 *
 * cleanupOldData removes what people shared once it is no longer needed:
 * shared journeys after 4 days and meetup rooms after 30 days (check-ins, GPS points and
 * the list of friends go with them).
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const SHIPPED = path.join(__dirname, '..', '..', 'data', 'timetable.sqlite.gz');
const DEFAULT_DB = path.join(__dirname, '..', '..', 'data', 'meet-on-track.sqlite');

function databasePath() {
  return process.env.MEET_ON_TRACK_DB || DEFAULT_DB;
}

// Returns true when the database file was created from the shipped timetable.
function prepareDatabase(dbPath = databasePath(), shipped = SHIPPED) {
  if (dbPath === ':memory:' || fs.existsSync(dbPath) || !fs.existsSync(shipped)) return false;
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const tmp = `${dbPath}.unpacking`;
  fs.writeFileSync(tmp, zlib.gunzipSync(fs.readFileSync(shipped)));
  fs.renameSync(tmp, dbPath);
  return true;
}

function cleanupOldData(db, { tripDays = 4, meetupDays = 30 } = {}) {
  db.exec('PRAGMA foreign_keys = ON;');
  const trips = db.prepare(`DELETE FROM trips WHERE created_at < datetime('now', ?)`).run(`-${tripDays} days`).changes;
  const meetups = db.prepare(`DELETE FROM saved_meetups WHERE created_at < datetime('now', ?)`).run(`-${meetupDays} days`).changes;
  return { trips, meetups };
}

module.exports = { prepareDatabase, cleanupOldData, databasePath, SHIPPED };

/*
 * Makes data/timetable.sqlite.gz from this computer's database: stations, trains and stops only.
 * Run after `npm run import:india` whenever the timetable changes:
 *
 *   npm run build:timetable
 *
 * User data (meetups, check-ins, GPS points, shared journeys, friends) is removed from the copy,
 * so nothing personal ends up in the repository.
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');

const DATA = path.join(__dirname, '..', 'data');
const SRC = process.env.MEET_ON_TRACK_DB || path.join(DATA, 'meet-on-track.sqlite');
const TMP = path.join(DATA, 'timetable-build.sqlite');
const OUT = path.join(DATA, 'timetable.sqlite.gz');

if (!fs.existsSync(SRC)) {
  console.error(`No database at ${SRC}. Start the server once, or run npm run import:india first.`);
  process.exit(1);
}
fs.rmSync(TMP, { force: true });

const src = new DatabaseSync(SRC, { readOnly: true });
src.exec(`VACUUM INTO '${TMP.replace(/'/g, "''")}'`); // a clean, single-file copy
src.close();

const db = new DatabaseSync(TMP);
db.exec('PRAGMA foreign_keys = ON;');
for (const table of ['trip_watchers', 'trips', 'live_positions', 'meetup_checkins', 'saved_meetups']) {
  db.exec(`DELETE FROM ${table}`);
}
db.exec('UPDATE trains SET delay_minutes = 0');
db.exec("DELETE FROM sqlite_sequence WHERE name IN ('meetup_checkins', 'live_positions')");
db.exec('PRAGMA journal_mode = DELETE;');
db.exec('VACUUM');
const counts = ['stations', 'trains', 'train_stops'].map((t) => `${t} ${db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get().c}`);
db.close();

fs.writeFileSync(OUT, zlib.gzipSync(fs.readFileSync(TMP), { level: 9 }));
const mb = (f) => (fs.statSync(f).size / 1048576).toFixed(1);
console.log(`${counts.join(', ')}`);
console.log(`written ${path.relative(process.cwd(), OUT)}: ${mb(TMP)} MB database, ${mb(OUT)} MB packed`);
fs.rmSync(TMP, { force: true });

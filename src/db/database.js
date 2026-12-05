const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

let dbInstance = null;

function initDatabase(dbPath) {
  if (dbInstance && !dbPath) {
    return dbInstance;
  }

  const resolvedPath =
    dbPath ||
    process.env.MEET_ON_TRACK_DB ||
    path.join(__dirname, '..', '..', 'data', 'meet-on-track.sqlite');

  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (resolvedPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS stations (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      platforms INTEGER NOT NULL DEFAULT 4
    );

    CREATE TABLE IF NOT EXISTS trains (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      train_number TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'Express',
      operator TEXT NOT NULL DEFAULT 'Indian Railways',
      runs_on TEXT NOT NULL DEFAULT 'Daily',
      delay_minutes INTEGER NOT NULL DEFAULT 0,
      is_custom INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS train_stops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      train_id INTEGER NOT NULL,
      stop_order INTEGER NOT NULL,
      station_code TEXT NOT NULL,
      arrival_time TEXT NOT NULL,
      departure_time TEXT NOT NULL,
      day_offset INTEGER NOT NULL DEFAULT 1,
      distance_km REAL NOT NULL DEFAULT 0,
      halt_minutes INTEGER NOT NULL DEFAULT 0,
      platform TEXT NOT NULL DEFAULT '1',
      FOREIGN KEY (train_id) REFERENCES trains(id) ON DELETE CASCADE,
      FOREIGN KEY (station_code) REFERENCES stations(code) ON DELETE RESTRICT,
      UNIQUE (train_id, stop_order)
    );

    CREATE INDEX IF NOT EXISTS idx_train_stops_train_id ON train_stops(train_id);
    CREATE INDEX IF NOT EXISTS idx_train_stops_station_code ON train_stops(station_code);

    CREATE TABLE IF NOT EXISTS saved_meetups (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      person_a_name TEXT NOT NULL,
      person_a_train TEXT NOT NULL,
      person_a_date TEXT NOT NULL,
      person_b_name TEXT NOT NULL,
      person_b_train TEXT NOT NULL,
      person_b_date TEXT NOT NULL,
      delay_a INTEGER NOT NULL DEFAULT 0,
      delay_b INTEGER NOT NULL DEFAULT 0,
      meet_summary_json TEXT NOT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS meetup_checkins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      meetup_id TEXT NOT NULL,
      person_name TEXT NOT NULL,
      coach_seat TEXT DEFAULT '',
      status_text TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (meetup_id) REFERENCES saved_meetups(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_meetup_checkins_meetup_id ON meetup_checkins(meetup_id);

    CREATE TABLE IF NOT EXISTS live_positions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      meetup_id TEXT NOT NULL,
      person TEXT NOT NULL CHECK (person IN ('A', 'B')),
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      accuracy_m REAL,
      on_route INTEGER NOT NULL DEFAULT 1,
      delay_minutes INTEGER,
      recorded_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (meetup_id) REFERENCES saved_meetups(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_live_positions_meetup_id ON live_positions(meetup_id);

    -- A traveller shares one train journey; friends open the link to track it.
    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY,
      traveller_name TEXT NOT NULL,
      train_number TEXT NOT NULL,
      start_date TEXT NOT NULL,
      delay_minutes INTEGER NOT NULL DEFAULT 0,
      pickup_station TEXT,
      coach_seat TEXT DEFAULT '',
      last_lat REAL,
      last_lng REAL,
      last_accuracy_m REAL,
      last_on_route INTEGER,
      last_seen_at TEXT,
      sim_offset_ms INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Family and friends following a shared journey, and where each one is coming.
    CREATE TABLE IF NOT EXISTS trip_watchers (
      id TEXT PRIMARY KEY,
      trip_id TEXT NOT NULL,
      name TEXT NOT NULL,
      pickup_station TEXT,
      travel_minutes INTEGER NOT NULL DEFAULT 30,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_trip_watchers_trip_id ON trip_watchers(trip_id);
  `);

  if (!dbPath) {
    dbInstance = db;
  }
  return db;
}

function getDatabase() {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

function closeDatabase() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  initDatabase,
  getDatabase,
  closeDatabase,
};

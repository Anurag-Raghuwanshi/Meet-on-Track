const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { initDatabase } = require('../src/db/database');
const { seedDatabase } = require('../src/db/seed');
const { createTrainService } = require('../src/services/trainService');
const { calculateMeetPoint } = require('../src/services/meetEngine');

function setupTestService() {
  const db = initDatabase(':memory:');
  seedDatabase(db);
  return { db, service: createTrainService(db) };
}

describe('Meet Engine core calculations', () => {
  it('computes exact on-track crossing for opposite Howrah Rajdhani trains (12301 vs 12302)', () => {
    const { db, service } = setupTestService();
    try {
      const trainA = service.getTrainWithStops('12301');
      const trainB = service.getTrainWithStops('12302');

      const result = calculateMeetPoint({
        trainA,
        trainB,
        dateA: '2026-11-27',
        dateB: '2026-11-27',
        delayA: 0,
        delayB: 0,
        personA: 'Aarav',
        personB: 'Meera',
      });

      assert.equal(result.verdict.type, 'ON_TRACK_CROSSING');
      assert.ok(result.corridor.corridorShared);
      assert.equal(result.corridor.direction, 'OPPOSITE');
      assert.equal(result.corridor.crossings.length, 1);

      const crossing = result.corridor.crossings[0];
      assert.ok(crossing.relativeSpeedKmh > 130);
      assert.ok(result.verdict.primaryMeet.nearestStation);
    } finally {
      db.close();
    }
  });

  it('detects platform overlap for 12951 vs 12952 at Ratlam (00:27-00:28)', () => {
    const { db, service } = setupTestService();
    try {
      const trainA = service.getTrainWithStops('12951');
      const trainB = service.getTrainWithStops('12952');

      const result = calculateMeetPoint({
        trainA,
        trainB,
        dateA: '2026-11-27',
        dateB: '2026-11-27',
      });

      assert.equal(result.verdict.type, 'STATION_MEETUP');
      assert.equal(result.platformMeetups[0].station_code, 'RTM');
    } finally {
      db.close();
    }
  });

  it('shifts the crossing point when a live delay is applied', () => {
    const { db, service } = setupTestService();
    try {
      const trainA = service.getTrainWithStops('12951');
      const trainB = service.getTrainWithStops('12952');

      const onTime = calculateMeetPoint({
        trainA,
        trainB,
        dateA: '2026-11-27',
        dateB: '2026-11-27',
        delayA: 0,
        delayB: 0,
      });

      const delayedA = calculateMeetPoint({
        trainA,
        trainB,
        dateA: '2026-11-27',
        dateB: '2026-11-27',
        delayA: 90,
        delayB: 0,
      });

      assert.ok(delayedA.corridor.crossings[0].corridorKm < onTime.corridor.crossings[0].corridorKm);
      assert.ok(delayedA.verdict.primaryMeet.meetMs > onTime.verdict.primaryMeet.meetMs);
    } finally {
      db.close();
    }
  });

  it('detects same-direction overtake between Paschim Express (12925) and Rajdhani (12951)', () => {
    const { db, service } = setupTestService();
    try {
      const trainA = service.getTrainWithStops('12925');
      const trainB = service.getTrainWithStops('12951');

      const result = calculateMeetPoint({
        trainA,
        trainB,
        dateA: '2026-11-27',
        dateB: '2026-11-27',
      });

      assert.equal(result.corridor.direction, 'SAME_DIRECTION');
      assert.equal(result.verdict.type, 'ON_TRACK_OVERTAKE');
      assert.ok(result.corridor.crossings.length >= 1);
    } finally {
      db.close();
    }
  });

  it('detects simultaneous station platform meetup window when two trains halt together', () => {
    const { db, service } = setupTestService();
    try {
      const custom1 = service.createCustomTrain({
        train_number: '99001',
        name: 'Test Morning Express',
        stops: [
          { station_code: 'NDLS', arrival_time: '08:00', departure_time: '08:00', day_offset: 1, distance_km: 0 },
          { station_code: 'AGC', arrival_time: '10:00', departure_time: '10:20', day_offset: 1, distance_km: 195 },
          { station_code: 'BPL', arrival_time: '16:00', departure_time: '16:00', day_offset: 1, distance_km: 702 },
        ],
      });
      const custom2 = service.createCustomTrain({
        train_number: '99002',
        name: 'Test Return Express',
        stops: [
          { station_code: 'BPL', arrival_time: '04:00', departure_time: '04:00', day_offset: 1, distance_km: 0 },
          { station_code: 'AGC', arrival_time: '10:05', departure_time: '10:25', day_offset: 1, distance_km: 507 },
          { station_code: 'NDLS', arrival_time: '13:00', departure_time: '13:00', day_offset: 1, distance_km: 702 },
        ],
      });

      const result = calculateMeetPoint({
        trainA: custom1,
        trainB: custom2,
        dateA: '2026-11-27',
        dateB: '2026-11-27',
      });

      assert.equal(result.verdict.type, 'STATION_MEETUP');
      assert.equal(result.platformMeetups.length, 1);
      assert.equal(result.platformMeetups[0].station_code, 'AGC');
      assert.equal(result.platformMeetups[0].overlapMinutes, 15);
    } finally {
      db.close();
    }
  });
});

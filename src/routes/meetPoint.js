const express = require('express');
const { calculateMeetPoint, buildTrainTimeline, getTrainPositionAt } = require('../services/meetEngine');

function createMeetPointRouter(trainService) {
  const router = express.Router();

  // Short answer: can the two travellers actually meet?
  router.post('/feasibility', (req, res) => {
    try {
      const { train_a, train_b, date_a, date_b, delay_a, delay_b } = req.body || {};
      if (!train_a || !train_b || !date_a || !date_b) {
        return res.status(400).json({ error: 'train_a, train_b, date_a, and date_b are required' });
      }
      const trainA = trainService.getTrainWithStops(train_a);
      const trainB = trainService.getTrainWithStops(train_b);
      if (!trainA || !trainB) {
        return res.status(404).json({ error: 'One or both trains not found' });
      }
      const result = calculateMeetPoint({
        trainA,
        trainB,
        dateA: date_a,
        dateB: date_b,
        delayA: delay_a !== undefined && delay_a !== null ? Number(delay_a) : trainA.delay_minutes,
        delayB: delay_b !== undefined && delay_b !== null ? Number(delay_b) : trainB.delay_minutes,
      });
      res.json({ verdict: { type: result.verdict.type, headline: result.verdict.headline }, feasibility: result.feasibility });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/calculate', (req, res) => {
    try {
      const {
        train_a,
        train_b,
        date_a,
        date_b,
        delay_a,
        delay_b,
        person_a = 'Traveller A',
        person_b = 'Traveller B',
      } = req.body || {};

      if (!train_a || !train_b || !date_a || !date_b) {
        return res.status(400).json({
          error: 'train_a, train_b, date_a, and date_b are required',
        });
      }

      const trainA = trainService.getTrainWithStops(train_a);
      if (!trainA) {
        return res.status(404).json({ error: `Train A (${train_a}) not found` });
      }
      const trainB = trainService.getTrainWithStops(train_b);
      if (!trainB) {
        return res.status(404).json({ error: `Train B (${train_b}) not found` });
      }

      const effectiveDelayA = delay_a !== undefined && delay_a !== null ? Number(delay_a) : trainA.delay_minutes;
      const effectiveDelayB = delay_b !== undefined && delay_b !== null ? Number(delay_b) : trainB.delay_minutes;

      const result = calculateMeetPoint({
        trainA,
        trainB,
        dateA: date_a,
        dateB: date_b,
        delayA: effectiveDelayA,
        delayB: effectiveDelayB,
        personA: person_a,
        personB: person_b,
      });

      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/snapshot', (req, res) => {
    try {
      const { train_a, train_b, date_a, date_b, delay_a = 0, delay_b = 0, timestamp_ms } = req.query;
      if (!train_a || !train_b || !date_a || !date_b || !timestamp_ms) {
        return res.status(400).json({ error: 'train_a, train_b, date_a, date_b, and timestamp_ms are required' });
      }
      const trainA = trainService.getTrainWithStops(train_a);
      const trainB = trainService.getTrainWithStops(train_b);
      if (!trainA || !trainB) {
        return res.status(404).json({ error: 'One or both trains not found' });
      }
      const tlA = buildTrainTimeline(trainA, date_a, Number(delay_a));
      const tlB = buildTrainTimeline(trainB, date_b, Number(delay_b));
      const t = Number(timestamp_ms);
      res.json({
        timestamp_ms: t,
        posA: getTrainPositionAt(tlA, t),
        posB: getTrainPositionAt(tlB, t),
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}

module.exports = { createMeetPointRouter };

const { adminOnly } = require('../middleware/protect');
const express = require('express');
const { computeLiveStatus, chooseRunDate } = require('../services/trainStatus');
const { nowAsJourneyLabelMs } = require('../services/liveTracker');

function createTrainsRouter(trainService) {
  const router = express.Router();

  router.get('/stations', (req, res) => {
    const stations = trainService.listStations(req.query.q || '');
    res.json({ count: stations.length, stations });
  });

  router.get('/trains', (req, res) => {
    const trains = trainService.listTrains(req.query.q || '');
    res.json({ count: trains.length, trains });
  });

  router.get('/routes/check', (req, res) => {
    try {
      const from = req.query.from || req.query.station || '';
      const to = req.query.to || '';
      const matches = trainService.findTrainsByRoute({ from, to });
      res.json({
        mode: from && to ? 'POINT_TO_POINT' : 'STATION_PASSING',
        from: from ? String(from).trim().toUpperCase() : null,
        to: to ? String(to).trim().toUpperCase() : null,
        count: matches.length,
        trains: matches,
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/trains/:trainNumber', (req, res) => {
    const train = trainService.getTrainWithStops(req.params.trainNumber);
    if (!train) {
      return res.status(404).json({ error: `Train ${req.params.trainNumber} not found` });
    }
    res.json({ train });
  });

  // Live running status of one train (Live Train Status).
  // ?date=YYYY-MM-DD picks the run (default: the run that matters now),
  // ?delay=N overrides the stored delay, ?at=<ms> sets the clock (for demos/tests).
  router.get('/trains/:trainNumber/live', (req, res) => {
    try {
      const train = trainService.getTrainWithStops(req.params.trainNumber);
      if (!train) {
        return res.status(404).json({ error: `Train ${req.params.trainNumber} not found` });
      }
      const now = req.query.at ? Number(req.query.at) : nowAsJourneyLabelMs();
      const delay = req.query.delay !== undefined && req.query.delay !== '' ? Number(req.query.delay) : train.delay_minutes;
      const date = req.query.date || chooseRunDate(train, delay, now);
      res.json(computeLiveStatus(train, date, delay, now));
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/trains/:trainNumber/route', (req, res) => {
    const route = trainService.getTrainRouteDetails(req.params.trainNumber);
    if (!route) {
      return res.status(404).json({ error: `Train ${req.params.trainNumber} not found` });
    }
    res.json({ route });
  });

  router.post('/trains', adminOnly, (req, res) => {
    try {
      const train = trainService.createCustomTrain(req.body || {});
      res.status(201).json({ train });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.patch('/trains/:trainNumber/delay', adminOnly, (req, res) => {
    try {
      const { delay_minutes } = req.body || {};
      const updated = trainService.updateTrainDelay(req.params.trainNumber, delay_minutes);
      if (!updated) {
        return res.status(404).json({ error: `Train ${req.params.trainNumber} not found` });
      }
      res.json({ train: updated });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}

module.exports = { createTrainsRouter };

const express = require('express');
const { reversePlan, pickupPlan } = require('../services/planner');

function createPlannerRouter(trainService) {
  const router = express.Router();

  // Which train should I take to meet my friend's train?
  router.post('/reverse', (req, res) => {
    try {
      res.json(reversePlan(trainService, req.body || {}));
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  // When should I leave home to meet a train at a station?
  router.get('/pickup', (req, res) => {
    try {
      res.json(pickupPlan(trainService, req.query || {}));
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  return router;
}

module.exports = { createPlannerRouter };

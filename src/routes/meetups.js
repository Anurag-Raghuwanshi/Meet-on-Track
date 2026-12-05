const express = require('express');
const { calculateMeetPoint } = require('../services/meetEngine');
const { estimateDelayFromGps, nowAsJourneyLabelMs } = require('../services/liveTracker');

function summarize(calc) {
  return {
    verdictType: calc.verdict.type,
    headline: calc.verdict.headline,
    subheadline: calc.verdict.subheadline,
    meetDisplay: calc.verdict.primaryMeet ? calc.verdict.primaryMeet.meetFormatted.display : null,
    nearestStation: calc.verdict.primaryMeet ? calc.verdict.primaryMeet.nearestStation : null,
    feasibility: calc.feasibility ? { level: calc.feasibility.level, label: calc.feasibility.label, score: calc.feasibility.score } : null,
  };
}

function createMeetupsRouter(trainService, liveHub) {
  const router = express.Router();

  function calculateForMeetup(meetup) {
    const trainA = trainService.getTrainWithStops(meetup.person_a_train);
    const trainB = trainService.getTrainWithStops(meetup.person_b_train);
    if (!trainA || !trainB) return null;
    return calculateMeetPoint({
      trainA,
      trainB,
      dateA: meetup.person_a_date,
      dateB: meetup.person_b_date,
      delayA: meetup.delay_a,
      delayB: meetup.delay_b,
      personA: meetup.person_a_name,
      personB: meetup.person_b_name,
    });
  }

  router.get('/', (req, res) => {
    const meetups = trainService.listMeetups(req.query.limit || 20);
    res.json({ count: meetups.length, meetups });
  });

  router.post('/', (req, res) => {
    try {
      const {
        title,
        person_a_name = 'Traveller A',
        person_a_train,
        person_a_date,
        person_b_name = 'Traveller B',
        person_b_train,
        person_b_date,
        delay_a = 0,
        delay_b = 0,
        notes = '',
      } = req.body || {};

      if (!person_a_train || !person_a_date || !person_b_train || !person_b_date) {
        return res.status(400).json({
          error: 'person_a_train, person_a_date, person_b_train, and person_b_date are required',
        });
      }

      const trainA = trainService.getTrainWithStops(person_a_train);
      const trainB = trainService.getTrainWithStops(person_b_train);
      if (!trainA || !trainB) {
        return res.status(404).json({ error: 'One or both specified trains do not exist' });
      }

      const calc = calculateMeetPoint({
        trainA,
        trainB,
        dateA: person_a_date,
        dateB: person_b_date,
        delayA: Number(delay_a),
        delayB: Number(delay_b),
        personA: person_a_name,
        personB: person_b_name,
      });

      const meetup = trainService.createMeetup({
        title: title || `${person_a_name} (${person_a_train}) × ${person_b_name} (${person_b_train})`,
        person_a_name,
        person_a_train,
        person_a_date,
        person_b_name,
        person_b_train,
        person_b_date,
        delay_a: Number(delay_a),
        delay_b: Number(delay_b),
        meet_summary: summarize(calc),
        notes,
      });

      res.status(201).json({ meetup, calculation: calc });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/:id', (req, res) => {
    const meetup = trainService.getMeetupById(req.params.id);
    if (!meetup) {
      return res.status(404).json({ error: 'Meetup room not found' });
    }
    res.json({
      meetup,
      calculation: calculateForMeetup(meetup),
      livePositions: trainService.getLatestPositions(meetup.id),
      viewers: liveHub.viewerCount(meetup.id),
    });
  });

  // Live updates (Server-Sent Events). The browser keeps this connection open.
  router.get('/:id/stream', (req, res) => {
    const meetup = trainService.getMeetupById(req.params.id);
    if (!meetup) {
      return res.status(404).json({ error: 'Meetup room not found' });
    }
    liveHub.subscribe(meetup.id, res);
  });

  // A traveller's phone sends its GPS position. The delay of that train is
  // estimated from the position and the meet point is recalculated.
  router.post('/:id/location', (req, res) => {
    try {
      const meetup = trainService.getMeetupById(req.params.id);
      if (!meetup) {
        return res.status(404).json({ error: 'Meetup room not found' });
      }
      const { person, lat, lng, accuracy, timestamp_ms } = req.body || {};
      const who = String(person || '').toUpperCase();
      if (who !== 'A' && who !== 'B') {
        return res.status(400).json({ error: 'person must be "A" or "B"' });
      }
      const train = trainService.getTrainWithStops(who === 'A' ? meetup.person_a_train : meetup.person_b_train);
      const date = who === 'A' ? meetup.person_a_date : meetup.person_b_date;
      const nowLabel = timestamp_ms !== undefined && timestamp_ms !== null ? Number(timestamp_ms) : nowAsJourneyLabelMs();
      const estimate = estimateDelayFromGps(train, date, { lat, lng }, nowLabel);

      trainService.addLivePosition(meetup.id, {
        person: who,
        lat,
        lng,
        accuracy_m: accuracy,
        on_route: estimate.onRoute,
        delay_minutes: estimate.onRoute ? estimate.delayMinutes : null,
      });

      let updated = meetup;
      let calculation = null;
      let planChanged = false;
      if (estimate.onRoute) {
        const delays = {
          delay_a: who === 'A' ? estimate.delayMinutes : meetup.delay_a,
          delay_b: who === 'B' ? estimate.delayMinutes : meetup.delay_b,
        };
        calculation = calculateForMeetup({ ...meetup, ...delays });
        const summary = summarize(calculation);
        planChanged = summary.headline !== (meetup.meet_summary || {}).headline;
        updated = trainService.updateMeetupLive(meetup.id, { ...delays, meet_summary: summary });
      }

      const personName = who === 'A' ? meetup.person_a_name : meetup.person_b_name;
      liveHub.publish(meetup.id, 'location', {
        person: who,
        personName,
        estimate,
        planChanged,
        summary: updated.meet_summary,
        delay_a: updated.delay_a,
        delay_b: updated.delay_b,
      });

      res.json({ estimate, planChanged, meetup: updated, calculation });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/:id/checkins', (req, res) => {
    try {
      const checkin = trainService.addCheckin(req.params.id, req.body || {});
      if (!checkin) {
        return res.status(404).json({ error: 'Meetup room not found' });
      }
      liveHub.publish(req.params.id, 'checkin', checkin);
      res.status(201).json({ checkin });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.delete('/:id', (req, res) => {
    const deleted = trainService.deleteMeetup(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Meetup room not found' });
    }
    res.json({ deleted: true });
  });

  return router;
}

module.exports = { createMeetupsRouter, summarize };

/**
 * RecVerse Data Collection Service
 * Mirrors RecFlare apps/datacollection/src/datacollection.app.ts
 */

import express from 'express';

const router = express.Router();

// GET /datacollection
router.get('/', (_req, res) => {
  res.json({ service: 'datacollection', status: 'ok' });
});

// POST /data/event
router.post('/data/event', (_req, res) => {
  res.json({});
});

// POST /data/events
router.post('/data/events', (_req, res) => {
  res.json([]);
});

// GET /sampling
router.get('/sampling', (_req, res) => {
  res.json({});
});

export default router;

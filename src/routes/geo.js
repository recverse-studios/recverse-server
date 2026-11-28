/**
 * RecVerse Geo Service
 * Mirrors RecFlare apps/geo
 */

import express from 'express';

const router = express.Router();

// GET /geo - service status
router.get('/', (_req, res) => {
  res.json({ service: 'geo', status: 'ok' });
});

// GET /geo/region
router.get('/region', (_req, res) => {
  res.json({ region: 'us-east-1' });
});

// GET /geo/regions
router.get('/regions', (_req, res) => {
  res.json([{ id: 'us-east-1', name: 'US East' }]);
});

export default router;

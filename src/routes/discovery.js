/**
 * RecVerse Discovery Service
 * Mirrors RecFlare apps/discovery/src/discovery.app.ts
 */

import express from 'express';

const router = express.Router();

// GET /discovery
router.get('/', (_req, res) => {
  res.json({ service: 'discovery', status: 'ok' });
});

// GET /sections/bulk
router.get('/sections/bulk', (_req, res) => {
  res.json([]);
});

// GET /sections/pagesource/:type
router.get('/sections/pagesource/:type', (_req, res) => {
  res.json([]);
});

export default router;

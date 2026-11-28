/**
 * RecVerse Link Service
 * Mirrors RecFlare apps/link/src/link.app.ts
 */

import express from 'express';

const router = express.Router();

// GET /link
router.get('/', (_req, res) => {
  res.json({ service: 'link', status: 'ok' });
});

// POST /actionlink
router.post('/actionlink', (_req, res) => {
  res.json({});
});

// GET /actionlink/:code
router.get('/actionlink/:code', (_req, res) => {
  res.json({});
});

export default router;

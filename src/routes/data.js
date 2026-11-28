/**
 * RecVerse Data Service
 * Mirrors RecFlare apps/data
 */

import express from 'express';

const router = express.Router();

// GET /data - service status
router.get('/', (_req, res) => {
  res.json({ service: 'data', status: 'ok' });
});

// GET /data/export/:accountId
router.get('/export/:accountId', (_req, res) => {
  res.json({});
});

// POST /data/import
router.post('/import', (_req, res) => {
  res.json({ success: true });
});

export default router;

/**
 * RecVerse Thorn Service
 * Mirrors RecFlare apps/thorn
 */

import express from 'express';

const router = express.Router();

// GET /thorn - service status
router.get('/', (_req, res) => {
  res.json({ service: 'thorn', status: 'ok' });
});

// GET /thorn/config
router.get('/config', (_req, res) => {
  res.json({});
});

export default router;

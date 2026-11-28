/**
 * RecVerse StringsCDN Service
 * Mirrors RecFlare apps/strings-cdn
 */

import express from 'express';

const router = express.Router();

// GET /strings-cdn - service status
router.get('/', (_req, res) => {
  res.json({ service: 'strings-cdn', status: 'ok' });
});

// GET /strings-cdn/:locale/:key
router.get('/:locale/:key', (_req, res) => {
  res.json({});
});

export default router;

/**
 * RecVerse Strings Service
 * Mirrors RecFlare apps/strings
 */

import express from 'express';

const router = express.Router();

// GET /strings - service status
router.get('/', (_req, res) => {
  res.json({ service: 'strings', status: 'ok' });
});

// GET /strings/:locale
router.get('/:locale', (_req, res) => {
  res.json({});
});

export default router;

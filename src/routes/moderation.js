/**
 * RecVerse Moderation Service
 * Mirrors RecFlare apps/moderation/src/moderation.app.ts
 */

import express from 'express';

const router = express.Router();

// GET /moderation
router.get('/', (_req, res) => {
  res.json({ service: 'moderation', status: 'ok' });
});

// GET /voice/config
router.get('/voice/config', (_req, res) => {
  res.json({});
});

export default router;

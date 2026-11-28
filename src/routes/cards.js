/**
 * RecVerse Cards Service
 * Mirrors RecFlare apps/cards/src/cards.app.ts
 */

import express from 'express';

const router = express.Router();

// GET /cards
router.get('/', (_req, res) => {
  res.json({ service: 'cards', status: 'ok' });
});

// GET /iam/me/channels/:channel
router.get('/iam/me/channels/:channel', (_req, res) => {
  res.json([]);
});

export default router;

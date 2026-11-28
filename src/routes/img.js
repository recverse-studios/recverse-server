/**
 * RecVerse Image Service
 * Mirrors RecFlare apps/img/src/img.app.ts
 */

import express from 'express';

const router = express.Router();

// GET /img
router.get('/', (_req, res) => {
  res.json({ service: 'img', status: 'ok' });
});

// GET /:key
router.get('/:key', (_req, res) => {
  res.status(404).send();
});

export default router;

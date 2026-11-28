/**
 * RecVerse Videos Service
 * Mirrors RecFlare apps/videos
 */

import express from 'express';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// GET /videos - service status
router.get('/', (_req, res) => {
  res.json({ service: 'videos', status: 'ok' });
});

// GET /videos/:videoId
router.get('/:videoId', (_req, res) => {
  res.json({});
});

// POST /videos/upload
router.post('/upload', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ uploadUrl: '', key: '' });
});

export default router;

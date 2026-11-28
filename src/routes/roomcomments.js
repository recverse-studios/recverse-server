/**
 * RecVerse Room Comments Service
 * Mirrors RecFlare apps/roomcomments/src/roomcomments.app.ts
 */

import express from 'express';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// GET /roomcomments
router.get('/', (_req, res) => {
  res.json({ service: 'roomcomments', status: 'ok' });
});

// GET /comments/get/:roomId
router.get('/comments/get/:roomId', (_req, res) => {
  res.json([]);
});

// POST /comments/create/:roomId
router.post('/comments/create/:roomId', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

export default router;

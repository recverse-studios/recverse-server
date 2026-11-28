/**
 * RecVerse GameLogs Service
 * Mirrors RecFlare apps/gamelogs
 */

import express from 'express';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// GET /gamelogs - service status
router.get('/', (_req, res) => {
  res.json({ service: 'gamelogs', status: 'ok' });
});

// GET /gamelogs/room/:roomId
router.get('/room/:roomId', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// GET /gamelogs/player/:playerId
router.get('/player/:playerId', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

export default router;

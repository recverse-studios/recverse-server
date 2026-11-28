/**
 * RecVerse Leaderboard Service
 * Mirrors RecFlare apps/leaderboard/src/leaderboard.app.ts
 */

import express from 'express';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// GET /leaderboard
router.get('/', (_req, res) => {
  res.json({ service: 'leaderboard', status: 'ok' });
});

// POST /leaderboard/GetNearbyScores
router.post('/GetNearbyScores', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ Results: [], TotalResults: 0 });
});

// POST /leaderboard/GetRanks
router.post('/GetRanks', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ Results: [], TotalResults: 0 });
});

// POST /leaderboard/GetPlayerRank
router.post('/GetPlayerRank', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ Rank: 99999, Score: 0 });
});

// POST /leaderboard/CheckAndSetStat
router.post('/CheckAndSetStat', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

export default router;

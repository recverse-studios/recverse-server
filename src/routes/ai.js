/**
 * RecVerse AI Service
 * Mirrors RecFlare apps/ai/src/ai.app.ts
 */

import express from 'express';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// GET /ai
router.get('/', (_req, res) => {
  res.json({ service: 'ai', status: 'ok' });
});

// GET /gameai/user/access
router.get('/gameai/user/access', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({
    success: false,
    error_id: 'AI.RoomDoesNotSupportGameAI',
    error: 'This room does not support Rec Room Game AI',
  });
});

// GET /gameai/room/:roomId/spendsummary
router.get('/gameai/room/:roomId/spendsummary', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({
    success: false,
    error_id: 'AI.RoomDoesNotSupportGameAI',
    error: 'This room does not support Rec Room Game AI',
    value: null,
  });
});

// GET /roomieai/user/access
router.get('/roomieai/user/access', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({
    success: true,
    error_id: null,
    error: null,
    value: {
      MaxEnergyFromSubscriptions: 2147483647,
      EnergyLeft: 2147483647,
      NextSubscriptionEnergyRechargeAt: null,
      OutputAudioEnabled: true,
    },
  });
});

// GET /roomieai/user/facts
router.get('/roomieai/user/facts', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ UserContext: '', UserFacts: [] });
});

// GET /makerai/user/balances
router.get('/makerai/user/balances', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({
    UsageDollars: 0,
    UsersMaxUsageDollars: 0,
    RRPlusUsageDollars: 0,
    UsersMaxRRPlusUsageDollars: 0,
    TimeBalanceStatus: 'Empty',
    TimeExpiresAt: '0001-01-01T00:00:00',
    UsageBalanceStatus: 'Good',
    UsagePercent: 0,
    RRPlusUsageBalanceStatus: 'Good',
    RRPlusUsagePercent: 0,
  });
});

// POST /realtime-session/create
router.post('/realtime-session/create', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({
    success: false,
    error: 'Realtime AI sessions are not available on this server',
    error_id: '',
    value: null,
  });
});

export default router;

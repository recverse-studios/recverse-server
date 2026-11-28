/**
 * RecVerse Platform Notifications Service
 * Mirrors RecFlare apps/platformnotifications/src/platformnotifications.app.ts
 */

import express from 'express';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// GET /platformnotifications
router.get('/', (_req, res) => {
  res.json({ service: 'platformnotifications', status: 'ok' });
});

// GET /accounts/:id/receives/GameplayInvites
router.get('/accounts/:id/receives/GameplayInvites', (_req, res) => {
  res.json({ receives: true });
});

// GET /config/categories
router.get('/config/categories', (_req, res) => {
  res.json([]);
});

// GET /crm/me/config/v3
router.get('/crm/me/config/v3', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /preferences
router.get('/preferences', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

export default router;

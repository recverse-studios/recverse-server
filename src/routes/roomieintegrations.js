/**
 * RecVerse RoomieIntegrations Service
 * Mirrors RecFlare apps/roomieintegrations
 */

import express from 'express';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// GET /roomieintegrations - service status
router.get('/', (_req, res) => {
  res.json({ service: 'roomieintegrations', status: 'ok' });
});

// GET /roomieintegrations/user/:accountId
router.get('/user/:accountId', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

export default router;

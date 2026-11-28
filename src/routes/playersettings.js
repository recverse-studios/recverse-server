/**
 * RecVerse Player Settings Service
 * Mirrors RecFlare apps/playersettings/src/playersettings.app.ts
 */

import express from 'express';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// GET /playersettings
router.get('/', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// PUT /playersettings
router.put('/', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.status(200).send();
});

// DELETE /playersettings
router.delete('/', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.status(200).send();
});

// GET /playersettings/key (single key)
router.get('/key', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

export default router;

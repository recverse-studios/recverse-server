/**
 * RecVerse BugReporting Service
 * Mirrors RecFlare apps/bugreporting
 */

import express from 'express';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// GET /bugreporting - service status
router.get('/', (_req, res) => {
  res.json({ service: 'bugreporting', status: 'ok' });
});

// POST /bugreporting/report - submit a bug report
router.post('/report', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, reportId: 0 });
});

// GET /bugreporting/report/:id
router.get('/report/:id', async (req, res) => {
  res.json({ id: parseInt(req.params.id, 10), status: 'open' });
});

export default router;

/**
 * RecVerse Studio Service
 * Mirrors RecFlare apps/studio/src/studio.app.ts
 */

import express from 'express';

const router = express.Router();

// GET /studio
router.get('/', (_req, res) => {
  res.json({ service: 'studio', status: 'ok' });
});

// POST /avatar-items
router.post('/avatar-items', (_req, res) => {
  res.json({});
});

// GET /access/override/:accountId
router.get('/access/override/:accountId', (_req, res) => {
  res.json({});
});

// GET /commonQuery/rrstudio/chiprecommendations
router.get('/commonQuery/rrstudio/chiprecommendations', (_req, res) => {
  res.json([]);
});

// GET /cloud-builds/for-room
router.get('/cloud-builds/for-room', (_req, res) => {
  res.json([]);
});

// POST /cloud-builds/from-editor
router.post('/cloud-builds/from-editor', (_req, res) => {
  res.json({});
});

// GET /cloud-builds/get-rate-limit-config
router.get('/cloud-builds/get-rate-limit-config', (_req, res) => {
  res.json({});
});

// GET /cloud-builds/get-build-count-for-user
router.get('/cloud-builds/get-build-count-for-user', (_req, res) => {
  res.json({ count: 0 });
});

// GET /collaboration/owners-in-room
router.get('/collaboration/owners-in-room', (_req, res) => {
  res.json([]);
});

export default router;

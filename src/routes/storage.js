/**
 * RecVerse Storage Service
 * Mirrors RecFlare apps/storage/src/storage.app.ts
 */

import express from 'express';

const router = express.Router();

// GET /storage
router.get('/', (_req, res) => {
  res.json({ service: 'storage', status: 'ok' });
});

// POST /upload/unityassets
router.post('/upload/unityassets', (_req, res) => {
  res.json([]);
});

// PUT unityasset/${name}
router.put('/unityasset/:name', (_req, res) => {
  res.status(503).send();
});

// POST /upload/video
router.post('/upload/video', (_req, res) => {
  res.status(503).send();
});

// POST /upload
router.post('/upload', (_req, res) => {
  res.status(415).send();
});

// PUT ${subfolder}/${filename}
router.put('/:subfolder/:filename', (_req, res) => {
  res.status(503).send();
});

export default router;

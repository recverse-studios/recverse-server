/**
 * RecVerse CDN Service
 * Mirrors RecFlare apps/cdn/src/cdn.app.ts
 */

import express from 'express';

const router = express.Router();

// GET /cdn
router.get('/', (_req, res) => {
  res.json({ service: 'cdn', status: 'ok' });
});

// GET /config/LoadingScreenTipData
router.get('/config/LoadingScreenTipData', (_req, res) => {
  res.json([]);
});

// GET /config/:name
router.get('/config/:name', (_req, res) => {
  res.status(404).send();
});

// GET /sigs/:sigName
router.get('/sigs/:sigName', (_req, res) => {
  res.status(404).send();
});

// GET /room/:dataBlob
router.get('/room/:dataBlob', (_req, res) => {
  res.status(404).send();
});

// GET /invention/:dataBlob
router.get('/invention/:dataBlob', (_req, res) => {
  res.status(404).send();
});

// GET /data/:id
router.get('/data/:id', (_req, res) => {
  res.status(404).send();
});

// GET /video/:name
router.get('/video/:name', (_req, res) => {
  res.status(404).send();
});

// GET /avatar/:asset
router.get('/avatar/:asset', (_req, res) => {
  res.status(404).send();
});

// GET /avatarunityasset/:filename
router.get('/avatarunityasset/:filename', (_req, res) => {
  res.status(404).send();
});

// GET /roomunityasset/:filename
router.get('/roomunityasset/:filename', (_req, res) => {
  res.status(404).send();
});

// GET /unityasset/:filename
router.get('/unityasset/:filename', (_req, res) => {
  res.status(404).send();
});

export default router;

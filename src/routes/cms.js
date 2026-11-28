/**
 * RecVerse CMS Service
 * Mirrors RecFlare apps/cms
 */

import express from 'express';

const router = express.Router();

// GET /cms - service status
router.get('/', (_req, res) => {
  res.json({ service: 'cms', status: 'ok' });
});

// GET /cms/content/:type
router.get('/content/:type', (_req, res) => {
  res.json([]);
});

// GET /cms/page/:slug
router.get('/page/:slug', (_req, res) => {
  res.json({});
});

export default router;

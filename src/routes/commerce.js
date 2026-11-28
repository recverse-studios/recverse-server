/**
 * RecVerse Commerce Service
 * Mirrors RecFlare apps/commerce/src/commerce.app.ts
 */

import express from 'express';

const router = express.Router();

// GET /commerce
router.get('/', (_req, res) => {
  res.json({ service: 'commerce', status: 'ok' });
});

// GET /purchase/v1/hasspentmoney
router.get('/purchase/v1/hasspentmoney', (_req, res) => {
  res.json({ hasSpentMoney: false });
});

// GET /purchaseRestriction/isplayerrestricted
router.get('/purchaseRestriction/isplayerrestricted', (_req, res) => {
  res.json({ isRestricted: false });
});

// POST /purchase/v1/initiatepurchase
router.post('/purchase/v1/initiatepurchase', (_req, res) => {
  res.json({ transactionId: 1234567890 });
});

// GET /api/catalog/v1/all
router.get('/api/catalog/v1/all', (_req, res) => {
  res.json([]);
});

// GET /purchasecampaign/allcurrent/v2
router.get('/purchasecampaign/allcurrent/v2', (_req, res) => {
  res.json([]);
});

// GET /reminder/currentTokenBundles/v2
router.get('/reminder/currentTokenBundles/v2', (_req, res) => {
  res.json([]);
});

export default router;

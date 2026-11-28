/**
 * RecVerse Chat Service
 * Mirrors RecFlare apps/chat/src/chat.app.ts
 */

import express from 'express';
import {
  getDb, dbRun, dbGet, dbAll, databaseClient, IS_PG,
} from '../database/index.js';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// GET /chat
router.get('/', (_req, res) => {
  res.json({ service: 'chat', status: 'ok' });
});

// GET /chat/thread
router.get('/thread', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// POST /chat/thread
router.post('/thread', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /chat/settings/partyinvite
router.get('/settings/partyinvite', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /chat/thread/party
router.get('/thread/party', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// POST /chat/thread/party
router.post('/thread/party', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /chat/thread/chatPrivacySetting
router.get('/thread/chatPrivacySetting', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// PUT /chat/thread/chatPrivacySetting
router.put('/thread/chatPrivacySetting', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /chat/thread/checkCanSendDirectMessageWithPrivacySetting
router.get('/thread/checkCanSendDirectMessageWithPrivacySetting', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ canSend: true });
});

// POST /chat/thread/withmembers
router.post('/thread/withmembers', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /chat/thread/:id
router.get('/thread/:id', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// POST /chat/thread/:id
router.post('/thread/:id', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// POST /chat/thread/:id/message
router.post('/thread/:id/message', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// POST /chat/thread/:id/member/:playerId
router.post('/thread/:id/member/:playerId', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// GET /chat/thread/:id/message
router.get('/thread/:id/message', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

export default router;

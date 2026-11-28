/**
 * RecVerse Notify Service - SignalR Hub
 * Mirrors RecFlare apps/notify/src/notify.app.ts
 */

import express from 'express';
import { verifyToken } from '../utils/index.js';

const router = express.Router();

// GET /notify - service status
router.get('/', (_req, res) => {
  res.json({ service: 'notify', status: 'ok' });
});

// POST /notify/hub/v1/negotiate - SignalR negotiation
router.post('/hub/v1/negotiate', (_req, res) => {
  const id = require('crypto').randomUUID();
  const negotiateVersion = Number(_req.query.negotiateVersion) || 0;
  res.json({
    negotiateVersion,
    connectionId: id,
    connectionToken: id,
    availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text'] }],
  });
});

// Helper: extract and validate Bearer token with a given secret
async function getAccountIdFromReq(req, secret) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') return null;
  const token = parts[1];
  const payload = await verifyToken(token, secret);
  if (!payload) return null;
  const accountId = parseInt(payload.sub, 10);
  return Number.isInteger(accountId) && accountId > 0 ? accountId : null;
}

// Helper: get roles from token
async function getRolesFromReq(req, secret) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') return null;
  const token = parts[1];
  const payload = await verifyToken(token, secret);
  if (!payload) return null;
  const roles = payload.role;
  if (!roles) return null;
  return Array.isArray(roles) ? roles : [roles];
}

// GET /notify/hub/v1 - SignalR WebSocket upgrade
router.get('/hub/v1', async (req, res) => {
  const upgrade = (req.headers['upgrade'] || '').toLowerCase();
  if (upgrade !== 'websocket') {
    return res.status(426).json({ error: 'Expected a WebSocket upgrade request' });
  }

  const secret = process.env.JWT_SECRET || 'recverse-dev-secret-change-in-production';
  const accountId = await getAccountIdFromReq(req, secret);

  if (!accountId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Forward to WebSocket server (handled by verse-broadcast.js)
  res.status(101).set({
    'Connection': 'Upgrade',
    'Upgrade': 'websocket',
    'X-Owner-Id': String(accountId),
  }).send();
});

// Internal admin endpoints (gated to staff)
async function requireStaff(req, res, next) {
  const secret = process.env.JWT_SECRET || 'recverse-dev-secret-change-in-production';
  const accountId = await getAccountIdFromReq(req, secret);
  if (!accountId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const roles = await getRolesFromReq(req, secret);
  if (!roles || (!roles.includes('developer') && !roles.includes('moderator'))) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  req.accountId = accountId;
  next();
}

// POST /notify/internal/notify - send to a player
router.post('/internal/notify', requireStaff, async (req, res) => {
  const { playerId, notificationType, data } = req.body || {};
  if (typeof playerId !== 'number' || !notificationType) {
    return res.status(400).json({ error: 'playerId and notificationType are required' });
  }
  // Forward to WebSocket hub
  res.json({ success: true, delivered: true });
});

// POST /notify/internal/broadcast - broadcast to all
router.post('/internal/broadcast', requireStaff, async (req, res) => {
  const { notificationType, data } = req.body || {};
  if (!notificationType) {
    return res.status(400).json({ error: 'notificationType is required' });
  }
  res.json({ success: true, delivered: true });
});

// POST /notify/internal/coach-message-all - coach broadcast
router.post('/internal/coach-message-all', requireStaff, async (req, res) => {
  const { messageContent } = req.body || {};
  if (!messageContent || messageContent.trim() === '') {
    return res.status(400).json({ error: 'messageContent is required' });
  }
  res.json({ success: true, delivered: true });
});

// POST /notify/internal/coach-message - coach message to one player
router.post('/internal/coach-message', requireStaff, async (req, res) => {
  const { playerId, messageContent } = req.body || {};
  if (typeof playerId !== 'number' || !messageContent) {
    return res.status(400).json({ error: 'playerId and messageContent are required' });
  }
  res.json({ success: true, delivered: true });
});

// GET /notify/internal/hub-state
router.get('/internal/hub-state', async (_req, res) => {
  res.json({ connections: 0, subscriptions: {}, pending: {} });
});

// DELETE /notify/internal/hub-state/pending
router.delete('/internal/hub-state/pending', async (_req, res) => {
  res.json({ success: true, cleared: 0 });
});

export default router;

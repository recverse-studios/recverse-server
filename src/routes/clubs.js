/**
 * RecVerse Clubs Service
 * Mirrors RecFlare apps/clubs/src/clubs.app.ts
 */

import express from 'express';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// GET /clubs
router.get('/', (_req, res) => {
  res.json({ service: 'clubs', status: 'ok' });
});

// GET /club/home/me
router.get('/club/home/me', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.status(404).send();
});

// PUT /club/home/me
router.put('/club/home/me', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.status(404).send();
});

// DELETE /club/home/me
router.delete('/club/home/me', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.status(404).send();
});

// GET /subscription/mine/member
router.get('/subscription/mine/member', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /subscription/details/:accountId
router.get('/subscription/details/:accountId', (_req, res) => {
  res.json({});
});

// GET /subscription/details/:subscription
router.get('/subscription/details/:subscription', (_req, res) => {
  res.json({});
});

// POST /subscription/:accountId
router.post('/subscription/:accountId', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /subscription/subscriberCount/:accountId
router.get('/subscription/subscriberCount/:accountId', (_req, res) => {
  res.json({ subscriberCount: 0 });
});

// GET /announcements/v2/mine/unread
router.get('/announcements/v2/mine/unread', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// GET /announcements/v2/subscription/mine/unread
router.get('/announcements/v2/subscription/mine/unread', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// GET /announcements/club/:clubId
router.get('/announcements/club/:clubId', (_req, res) => {
  res.json([]);
});

// POST /announcements/club/:clubId
router.post('/announcements/club/:clubId', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// DELETE /announcements/club/:clubId/:announcementId
router.delete('/announcements/club/:clubId/:announcementId', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// GET /club/mine/member
router.get('/club/mine/member', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// GET /club/mine/created
router.get('/club/mine/created', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// GET /account/:accountId/clubs
router.get('/account/:accountId/clubs', (_req, res) => {
  res.json([]);
});

// GET /club/account/:accountId/created
router.get('/club/account/:accountId/created', (_req, res) => {
  res.json([]);
});

// GET /club/search
router.get('/club/search', (_req, res) => {
  res.json([]);
});

// GET /club/categoryTags
router.get('/club/categoryTags', (_req, res) => {
  res.json([]);
});

// POST /club/create
router.post('/club/create', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /club/:clubId/details
router.get('/club/:clubId/details', (_req, res) => {
  res.json({});
});

// GET /club/:clubId/hasDisabledClubChat
router.get('/club/:clubId/hasDisabledClubChat', (_req, res) => {
  res.json({ disabled: false });
});

// GET /club/:clubId/members
router.get('/club/:clubId/members', (_req, res) => {
  res.json([]);
});

// PUT /club/:clubId/minlevel
router.put('/club/:clubId/minlevel', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// GET /club/:clubId/mainimage
router.get('/club/:clubId/mainimage', (_req, res) => {
  res.json({});
});

// PUT /club/:clubId/mainimage
router.put('/club/:clubId/mainimage', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// GET /club/:clubId
router.get('/club/:clubId', (_req, res) => {
  res.json({});
});

// DELETE /club/:clubId
router.delete('/club/:clubId', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// PUT /club/:clubId/members/requesttojoin
router.put('/club/:clubId/members/requesttojoin', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// PUT /club/:clubId/members/invite
router.put('/club/:clubId/members/invite', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// POST /club/:clubId/members/leave
router.post('/club/:clubId/members/leave', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// POST /club/:clubId/join
router.post('/club/:clubId/join', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// POST /club/:clubId/leave
router.post('/club/:clubId/leave', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

export default router;

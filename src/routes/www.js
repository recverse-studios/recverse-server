/**
 * RecVerse WWW Service - Website
 * Mirrors RecFlare apps/www/src/www.app.ts
 */

import express from 'express';

const router = express.Router();

// GET /www - service status
router.get('/', (_req, res) => {
  res.json({ service: 'www', status: 'ok' });
});

// API config for the SPA
router.get('/api/config', (_req, res) => {
  res.json({
    turnstileSiteKey: '',
    authBase: 'http://auth.localhost:3000',
    accountsBase: 'http://accounts.localhost:3000',
    apiBase: 'http://api.localhost:3000',
    roomsBase: 'http://rooms.localhost:3000',
    matchBase: 'http://match.localhost:3000',
    notifyBase: 'http://notify.localhost:3000',
    cdnBase: 'http://cdn.localhost:3000',
    imgBase: 'http://img.localhost:3000',
    storageBase: 'http://storage.localhost:3000',
    studioBase: 'http://studio.localhost:3000',
  });
});

// Server status
router.get('/server-status', (_req, res) => {
  res.json({ status: 'ok', version: '1.0.0' });
});

// Stats online
router.get('/api/stats/online', (_req, res) => {
  res.json({ online: 0 });
});

// Signup
router.post('/api/signup', (_req, res) => {
  res.status(403).json({ error: 'Signup not available on www' });
});

// Login discord
router.post('/api/login/discord', (_req, res) => {
  res.status(403).json({ error: 'Discord login not available' });
});

// Benefits
router.get('/api/benefits/status', (_req, res) => {
  res.json({ hasPlus: false });
});

router.post('/api/benefits/unlink', (_req, res) => {
  res.json({ success: true });
});

router.post('/api/benefits/claim', (_req, res) => {
  res.json({ success: true, hasPlus: false });
});

// Account
router.post('/api/account/delete', (_req, res) => {
  res.json({ success: true });
});

router.put('/api/account/showcase', (_req, res) => {
  res.json({ success: true });
});

// Studio access
router.get('/api/studio-access', (_req, res) => {
  res.json({ hasAccess: false });
});

// Staff reports
router.get('/api/staff/reports/top-reported', (_req, res) => {
  res.json([]);
});

router.get('/api/staff/reports', (_req, res) => {
  res.json([]);
});

router.get('/api/staff/reports/:id', (_req, res) => {
  res.json({});
});

router.post('/api/staff/reports/:id/ban', (_req, res) => {
  res.json({ success: true });
});

router.delete('/api/staff/reports/:id', (_req, res) => {
  res.json({ success: true });
});

// Staff bans
router.get('/api/staff/bans', (_req, res) => {
  res.json([]);
});

// Staff players
router.get('/api/staff/players/:id', (_req, res) => {
  res.json({});
});

router.get('/api/staff/players/:id/linked', (_req, res) => {
  res.json([]);
});

router.post('/api/staff/players/:id/gift-tokens', (_req, res) => {
  res.json({ success: true });
});

router.post('/api/staff/players/:id/gift-item', (_req, res) => {
  res.json({ success: true });
});

router.post('/api/staff/players/:id/gift-xp', (_req, res) => {
  res.json({ success: true });
});

// Staff rooms
router.post('/api/staff/rooms/:roomId/gift-tokens', (_req, res) => {
  res.json({ success: true });
});

// Staff online
router.post('/api/staff/online/gift-tokens', (_req, res) => {
  res.json({ success: true });
});

// Staff discord roles
router.post('/api/staff/discord-roles/:roleId/gift-tokens', (_req, res) => {
  res.json({ success: true });
});

router.post('/api/staff/discord-roles/sync', (_req, res) => {
  res.json({ success: true });
});

router.post('/api/staff/discord-roles/supporter-gift', (_req, res) => {
  res.json({ success: true });
});

// Staff plus
router.post('/api/staff/players/:id/grant-plus', (_req, res) => {
  res.json({ success: true });
});

router.post('/api/staff/players/:id/username-changes', (_req, res) => {
  res.json({ success: true });
});

router.post('/api/staff/players/:id/clear-password', (_req, res) => {
  res.json({ success: true });
});

router.post('/api/staff/players/:id/clear-dorm', (_req, res) => {
  res.json({ success: true });
});

// Staff sandbox
router.get('/api/staff/sandbox', (_req, res) => {
  res.json({ enabled: false });
});

router.put('/api/staff/sandbox', (_req, res) => {
  res.json({ success: true });
});

// Staff account flags
router.get('/api/staff/account-flags', (_req, res) => {
  res.json([]);
});

router.put('/api/staff/account-flags', (_req, res) => {
  res.json({ success: true });
});

// Staff studio access
router.get('/api/staff/studio-access', (_req, res) => {
  res.json([]);
});

router.post('/api/staff/studio-access', (_req, res) => {
  res.json({ success: true });
});

router.delete('/api/staff/studio-access/:id', (_req, res) => {
  res.json({ success: true });
});

// Staff lists
router.get('/api/staff/lists', (_req, res) => {
  res.json([]);
});

router.get('/api/staff/lists/:slug', (_req, res) => {
  res.json({});
});

router.put('/api/staff/lists/:slug', (_req, res) => {
  res.json({ success: true });
});

// Privacy
router.get('/privacy', (_req, res) => {
  res.send('<html><body>Privacy Policy</body></html>');
});

// Docs
router.get('/docs', (_req, res) => {
  res.send('<html><body>Docs</body></html>');
});

router.get('/docs/openapi/:service', (_req, res) => {
  res.json({});
});

// Catch-all for SPA
router.all('*', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

export default router;

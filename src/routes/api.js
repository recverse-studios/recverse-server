/**
 * RecVerse API Service
 * Mirrors RecFlare apps/api/ - config, social, progression, images, moderation, etc.
 */

import express from 'express';
import {
  getDb,
  dbRun,
  dbGet,
  dbAll,
  databaseClient,
  IS_PG,
} from '../database/index.js';
import { validateAndGetAccountId } from '../middleware/auth.js';

const router = express.Router();

// ============================================================================
// CONFIG ROUTES (from RecFlare apps/api/src/routes/config.ts)
// ============================================================================

// GET /api/config/v1/amplitude
router.get('/config/v1/amplitude', (_req, res) => {
  res.json({
    AmplitudeKey: '',
    UseRudderStack: false,
    RudderStackKey: '',
    UseStatSig: false,
    StatSigKey: '',
    StatSigEnvironment: 0,
  });
});

// GET /api/config/v1/azurespeech
router.get('/config/v1/azurespeech', (_req, res) => {
  res.json({
    Key: 'dce8de5b297747d9b5bddcc7f19e8c5b',
    Region: 'eastus',
    Enabled: false,
  });
});

// GET /api/config/v1/backtrace
router.get('/config/v1/backtrace', (_req, res) => {
  res.json({
    ReportBudget: 0,
    FilterType: 0,
    SampleRate: 0,
    LogLineCount: 0,
    CaptureNativeCrashes: 0,
    ANRThresholdMs: 0,
    MessageCount: 0,
    MessageRegex: '',
    VersionRegex: '',
  });
});

// GET /api/config/v2
router.get('/config/v2', (_req, res) => {
  res.json({
    ShareBaseUrl: 'https://www.localhost:3000/{0}',
  });
});

// GET /api/versioncheck/v4
router.get('/versioncheck/v4', (_req, res) => {
  res.json({
    VersionStatus: 0,
    UpdateNotificationStage: 0,
    IsVersionIslanded: false,
    IsCrossPlayDisabled: false,
  });
});

// GET /api/versioncheck/islandedversions
router.get('/versioncheck/islandedversions', (_req, res) => {
  res.json([]);
});

// GET /api/gameconfigs/v1/all
router.get('/gameconfigs/v1/all', (_req, res) => {
  res.json([]);
});

// POST /statsigUserProperties
router.post('/statsigUserProperties', (_req, res) => {
  res.json({ success: true });
});

// GET /voice/config
router.get('/voice/config', (_req, res) => {
  res.json({});
});

// ============================================================================
// SOCIAL ROUTES (from RecFlare apps/api/src/routes/social.ts)
// ============================================================================

// GET /api/relationships/v2/get
router.get('/relationships/v2/get', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// GET /api/relationships/mutualfriends
router.get('/relationships/mutualfriends', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// POST /api/messages/v2/send
router.post('/messages/v2/send', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// POST /api/messages/v1/sendMultiple
router.post('/messages/v1/sendMultiple', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// GET /api/messages/v2/get
router.get('/messages/v2/get', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// POST /api/messages/v3/delete
router.post('/messages/v3/delete', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.status(200).send();
});

// POST /api/messages/v1/friendOnlineStatus
router.post('/messages/v1/friendOnlineStatus', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, value: { FriendsOnlineCount: 0 } });
});

// GET /api/messages/v1/favoriteFriendOnlineStatus
router.get('/messages/v1/favoriteFriendOnlineStatus', (_req, res) => {
  res.json([]);
});

// Friend graph mutations (GET or POST)
const friendMutations = [
  '/relationships/v2/sendfriendrequest',
  '/relationships/v2/acceptfriendrequest',
  '/relationships/v2/removefriend',
  '/relationships/v2/addfriend',
];
for (const path of friendMutations) {
  router.all(path, (_req, res) => {
    res.json({ Success: true, Message: '' });
  });
}

// Flag toggles (ignore/unignore/mute/unmute/favorite/unfavorite)
const flagToggles = [
  '/relationships/v1/ignore',
  '/relationships/v1/unignore',
  '/relationships/v1/mute',
  '/relationships/v1/unmute',
  '/relationships/v1/favorite',
  '/relationships/v1/unfavorite',
];
for (const path of flagToggles) {
  router.all(path, (_req, res) => {
    res.json({ Success: true, Message: '' });
  });
}

// ============================================================================
// PROGRESSION ROUTES (from RecFlare apps/api/src/routes/progression.ts)
// ============================================================================

// GET /api/playerReputation/v1/:id
router.get('/playerReputation/v1/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  res.json({
    AccountId: id,
    Noteriety: 0,
    SubscriberCount: 0,
    SubscribedCount: 0,
    IsCheerful: true,
    SelectedCheer: 0,
    CheerCredit: 3,
    CheerGeneral: 0,
    CheerHelpful: 0,
    CheerCreative: 0,
    CheerGreatHost: 0,
    CheerSportsman: 0,
  });
});

// GET /api/players/v1/progression/xpEarnedToday
router.get('/players/v1/progression/xpEarnedToday', (_req, res) => {
  res.json(0);
});

// GET /api/players/v1/progression/:id
router.get('/players/v1/progression/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  res.json({
    PlayerId: id,
    Level: 1,
    XP: 0,
  });
});

// POST /api/playerReputation/v1/bulk
router.post('/playerReputation/v1/bulk', (_req, res) => {
  res.json([]);
});

// POST /api/playerReputation/v2/bulk
router.post('/playerReputation/v2/bulk', async (req, res) => {
  res.json([]);
});

// GET /api/playerReputation/v2/bulk
router.get('/playerReputation/v2/bulk', async (req, res) => {
  res.json([]);
});

// POST /api/PlayerCheer/v1/create
router.post('/PlayerCheer/v1/create', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ Success: true, Message: null });
});

// POST /api/PlayerCheer/v1/SetSelectedCheer
router.post('/PlayerCheer/v1/SetSelectedCheer', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ Success: true, Message: null });
});

// POST /api/players/v1/progression/bulk
router.post('/players/v1/progression/bulk', (_req, res) => {
  res.json([]);
});

// POST /api/players/v2/progression/bulk
router.post('/players/v2/progression/bulk', (_req, res) => {
  res.json([]);
});

// GET /api/players/v2/progression/bulk
router.get('/players/v2/progression/bulk', async (req, res) => {
  res.json([]);
});

// POST /api/v1/progression/bulk
router.post('/v1/progression/bulk', (_req, res) => {
  res.json([]);
});

// GET /api/progressionEvents/active
router.get('/progressionEvents/active', (_req, res) => {
  res.json(18);
});

// GET /api/progressionEvents/event/:id
router.get('/progressionEvents/event/:id', (req, res) => {
  res.status(404).send();
});

// GET /api/progressionEvents/record/:id
router.get('/progressionEvents/record/:id', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({
    AccountId: accountId,
    ProgressionEventId: parseInt(req.params.id, 10),
    Xp: 0,
    GameMinutesToday: 0,
    RewardsCollected: 0,
    BonusRewardsCollected: 0,
    XpBoostLastPurchasedAt: null,
    PremiumRewardsCollected: 0,
    LimitedRewardCollectionState: 0,
  });
});

// GET /api/purchasableXpBoosts/activations
router.get('/purchasableXpBoosts/activations', (_req, res) => {
  res.json({ Results: [], TotalResults: 0 });
});

// ============================================================================
// MODERATION ROUTES (from RecFlare apps/api/src/routes/moderation.ts)
// ============================================================================

// GET /api/PlayerReporting/v1/voteToKickReasons
router.get('/PlayerReporting/v1/voteToKickReasons', (_req, res) => {
  res.json([]);
});

// POST /api/PlayerReporting/v1/referee
router.post('/PlayerReporting/v1/referee', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// GET /api/referee/files
router.get('/referee/files', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// POST /api/PlayerReporting/v1/hile
router.post('/PlayerReporting/v1/hile', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// POST /api/PlayerReporting/v3/create
router.post('/PlayerReporting/v3/create', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// POST /api/chatreport/createChatReport
router.post('/chatreport/createChatReport', async (req, res) => {
  res.json({ success: true, error: '' });
});

// POST /api/PlayerReporting/v3/voteToKick
router.post('/PlayerReporting/v3/voteToKick', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ Success: true, Message: null });
});

// POST /api/PlayerReporting/v1/instantKick
router.post('/PlayerReporting/v1/instantKick', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// POST /api/PlayerReporting/v1/roomModKick
router.post('/PlayerReporting/v1/roomModKick', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// POST /api/playerwarnings
router.post('/playerwarnings', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// POST /api/PlayerReporting/v1/deviceId
router.post('/PlayerReporting/v1/deviceId', async (req, res) => {
  res.json({ success: true, error: '' });
});

// ============================================================================
// IMAGES ROUTES (from RecFlare apps/api/src/routes/images.ts)
// ============================================================================

// GET /api/images/v2/named
router.get('/images/v2/named', (_req, res) => {
  res.json([]);
});

// POST /api/images/v4/uploadsaved
router.post('/images/v4/uploadsaved', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ Success: true, Value: null, ErrorId: null, Error: null });
});

// POST /api/images/v1/deletesaved
router.post('/images/v1/deletesaved', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// POST /api/images/v2/modifyaccessibility
router.post('/images/v2/modifyaccessibility', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// POST /api/images/v1/modifydescription
router.post('/images/v1/modifydescription', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// GET /api/images/v4/room/:roomId
router.get('/images/v4/room/:roomId', (_req, res) => {
  res.json([]);
});

// GET /api/images/v4/player/:playerId
router.get('/images/v4/player/:playerId', (_req, res) => {
  res.json([]);
});

// GET /api/images/v5/player/:playerId
router.get('/images/v5/player/:playerId', (_req, res) => {
  res.json([]);
});

// GET /api/images/v3/feed/player/:playerId
router.get('/images/v3/feed/player/:playerId', (_req, res) => {
  res.json([]);
});

// GET /api/images/v1/slideshow
router.get('/images/v1/slideshow', (_req, res) => {
  res.json([]);
});

// GET /api/images/v5/bulk
router.get('/images/v5/bulk', (_req, res) => {
  res.json([]);
});

// GET /api/images/v6
router.get('/images/v6', (_req, res) => {
  res.json([]);
});

// GET /api/images/v6/:id
router.get('/images/v6/:id', (_req, res) => {
  res.json({});
});

// POST /api/images/v1/:id/report
router.post('/images/v1/:id/report', async (req, res) => {
  res.json({ success: true, error: '' });
});

// POST /api/images/v1/cheer
router.post('/images/v1/cheer', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// GET /api/images/v5/cheered/bulk
router.get('/images/v5/cheered/bulk', (_req, res) => {
  res.json([]);
});

// POST /api/images/v5/cheered/bulk
router.post('/images/v5/cheered/bulk', (_req, res) => {
  res.json([]);
});

// GET /api/players/v1/playerPhotoTaggingSetting
router.get('/players/v1/playerPhotoTaggingSetting', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ AllowTagging: true });
});

// PUT /api/players/v1/playerPhotoTaggingSetting
router.put('/players/v1/playerPhotoTaggingSetting', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// ============================================================================
// INVENTORY ROUTES (from RecFlare apps/api/src/routes/inventory.ts)
// ============================================================================

// GET /api/equipment/v2/getUnlocked
router.get('/equipment/v2/getUnlocked', (_req, res) => {
  res.json([]);
});

// GET /api/consumables/v2/getUnlocked
router.get('/consumables/v2/getUnlocked', (_req, res) => {
  res.json([]);
});

// ============================================================================
// API ROOMS ROUTES (from RecFlare apps/api/src/routes/rooms.ts)
// ============================================================================

// GET /api/roomkeys/v1/mine
router.get('/roomkeys/v1/mine', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// GET /api/roomkeys/v1/room
router.get('/roomkeys/v1/room', (_req, res) => {
  res.json([]);
});

// GET /api/quickPlay/v1/getandclear
router.get('/quickPlay/v1/getandclear', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ roomId: 0, subRoomId: 0 });
});

// GET /api/rooms/v1/filters
router.get('/rooms/v1/filters', (_req, res) => {
  res.json([]);
});

// POST /api/rooms/v1/verifyRole
router.post('/rooms/v1/verifyRole', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ verified: true });
});

// ============================================================================
// ACCOUNT ROUTES (from RecFlare apps/api/src/routes/account.ts)
// ============================================================================

// GET /iam/me/channels/:type
router.get('/iam/me/channels/:type', (_req, res) => {
  res.json([]);
});

// ============================================================================
// EVENTS ROUTES (from RecFlare apps/api/src/routes/events.ts)
// ============================================================================

// GET /api/playerevents/v1
router.get('/playerevents/v1', (_req, res) => {
  res.json([]);
});

// GET /api/playerevents/v1/all
router.get('/playerevents/v1/all', (_req, res) => {
  res.json([]);
});

// GET /api/playerevents/v1/all/:playerId
router.get('/playerevents/v1/all/:playerId', (_req, res) => {
  res.json([]);
});

// GET /api/playerevents/v1/tagfilters
router.get('/playerevents/v1/tagfilters', (_req, res) => {
  res.json([]);
});

// GET /api/playerevents/v1/clubs
router.get('/playerevents/v1/clubs', (_req, res) => {
  res.json([]);
});

// GET /api/playerevents/v1/club/:clubId
router.get('/playerevents/v1/club/:clubId', (_req, res) => {
  res.json([]);
});

// GET /api/playerevents/v1/room/:roomId
router.get('/playerevents/v1/room/:roomId', (_req, res) => {
  res.json([]);
});

// GET /api/playerevents/v1/searchlive
router.get('/playerevents/v1/searchlive', (_req, res) => {
  res.json([]);
});

// GET /api/playerevents/v1/search
router.get('/playerevents/v1/search', (_req, res) => {
  res.json([]);
});

// POST /api/playerevents/v1/bulk
router.post('/playerevents/v1/bulk', (_req, res) => {
  res.json([]);
});

// GET /api/playerevents/v1/bulk
router.get('/playerevents/v1/bulk', (_req, res) => {
  res.json([]);
});

// POST /api/playerevents/v1/respond
router.post('/playerevents/v1/respond', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// POST /api/playerevents/v1/report
router.post('/playerevents/v1/report', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// POST /api/playerevents/v1/bulkInvite
router.post('/playerevents/v1/bulkInvite', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// POST /api/playerevents/v2
router.post('/playerevents/v2', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// GET /api/playerevents/v2/:eventId
router.get('/playerevents/v2/:eventId', (_req, res) => {
  res.json({});
});

// POST /api/playerevents/v2/:eventId
router.post('/playerevents/v2/:eventId', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// PUT /api/playerevents/v2/:eventId/time
router.put('/playerevents/v2/:eventId/time', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// PUT /api/playerevents/v2/:eventId/accessibility
router.put('/playerevents/v2/:eventId/accessibility', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// PUT /api/playerevents/v2/:eventId/tags
router.put('/playerevents/v2/:eventId/tags', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// PUT /api/playerevents/v2/:eventId/description
router.put('/playerevents/v2/:eventId/description', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// PUT /api/playerevents/v2/:eventId/name
router.put('/playerevents/v2/:eventId/name', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// GET /api/playerevents/v1/:eventId/responses
router.get('/playerevents/v1/:eventId/responses', (_req, res) => {
  res.json([]);
});

// GET /api/playerevents/v1/:eventId
router.get('/playerevents/v1/:eventId', (_req, res) => {
  res.json({});
});

// ============================================================================
// GAMEPLAY ROUTES (from RecFlare apps/api/src/routes/gameplay.ts)
// ============================================================================

// POST /api/sanitize/v1
router.post('/sanitize/v1', (_req, res) => {
  res.json({ isPure: true });
});

// POST /api/sanitize/v1/isPure
router.post('/sanitize/v1/isPure', (_req, res) => {
  res.json({ isPure: true });
});

// POST /api/sanitize/v2/isAllowed/bulk
router.post('/sanitize/v2/isAllowed/bulk', (_req, res) => {
  res.json([]);
});

// GET /api/activities/charades/v1/words/:activity
router.get('/activities/charades/v1/words/:activity', (_req, res) => {
  res.json([]);
});

// GET /api/keepsakes/globalconfig
router.get('/keepsakes/globalconfig', (_req, res) => {
  res.json({});
});

// GET /api/keepsakes/rooms/:roomId
router.get('/keepsakes/rooms/:roomId', (_req, res) => {
  res.json([]);
});

// GET /api/keepsakes/categories
router.get('/keepsakes/categories', (_req, res) => {
  res.json([]);
});

// GET /api/communityboard/v2/current
router.get('/communityboard/v2/current', (_req, res) => {
  res.json({});
});

// GET /api/CircuitChipLists/:list
router.get('/CircuitChipLists/:list', (_req, res) => {
  res.json([]);
});

// GET /api/announcement/v1/get
router.get('/announcement/v1/get', (_req, res) => {
  res.json([]);
});

// POST /api/gamesight/event
router.post('/gamesight/event', (_req, res) => {
  res.json({ success: true });
});

// ============================================================================
// AVATAR STUDIO ROUTES (from RecFlare apps/api/src/routes/avatar-studio.ts)
// ============================================================================

// GET /api/customAvatarItems/v1/me
router.get('/customAvatarItems/v1/me', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// GET /api/customAvatarItems/v1/:id
router.get('/customAvatarItems/v1/:id', (_req, res) => {
  res.json({});
});

// POST /api/customAvatarItems/v1
router.post('/customAvatarItems/v1', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// PUT /api/customAvatarItems/v1/:id
router.put('/customAvatarItems/v1/:id', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /api/customAvatarItems/:id/saves
router.get('/customAvatarItems/:id/saves', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// POST /api/customAvatarItems/:id/saves
router.post('/customAvatarItems/:id/saves', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET avatarunityasset/
router.get('/avatarunityasset/', (_req, res) => {
  res.json([]);
});

// GET unityasset/
router.get('/unityasset/', (_req, res) => {
  res.json([]);
});

// GET image/
router.get('/image/', (_req, res) => {
  res.json([]);
});

// POST /api/customAvatarItems/:id/saves/:saveId/publish
router.post('/api/customAvatarItems/:id/saves/:saveId/publish', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// ============================================================================
// AVATAR ROUTES (from RecFlare apps/api/src/routes/avatar.ts)
// ============================================================================

// POST /api/avatar/v2/gifts/generate
router.post('/avatar/v2/gifts/generate', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// POST /api/avatar/v1/lockeditems/bulk
router.post('/avatar/v1/lockeditems/bulk', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /api/customAvatarItems/v1/isCreationAllowedForAccount
router.get('/customAvatarItems/v1/isCreationAllowedForAccount', (_req, res) => {
  res.json({ allowed: true });
});

// GET /api/customAvatarItems/v1/isCreationEnabled
router.get('/customAvatarItems/v1/isCreationEnabled', (_req, res) => {
  res.json({ enabled: true });
});

// GET /api/customAvatarItems/v1/isRenderingEnabled
router.get('/customAvatarItems/v1/isRenderingEnabled', (_req, res) => {
  res.json({ enabled: true });
});

// GET /api/customAvatarItems/v1/minPriceForPublicItem
router.get('/customAvatarItems/v1/minPriceForPublicItem', (_req, res) => {
  res.json({ minPrice: 0 });
});

// POST /api/customAvatarItems/v1 (duplicate path, different handler)
router.post('/api/customAvatarItems/v1', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// PUT /api/customAvatarItems/v1/:id
router.put('/api/customAvatarItems/v1/:id', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// DELETE /api/customAvatarItems/v1/:id
router.delete('/api/customAvatarItems/v1/:id', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// GET /api/customAvatarItems/v1/featured
router.get('/customAvatarItems/v1/featured', (_req, res) => {
  res.json([]);
});

// GET /api/customAvatarItems/v1/search
router.get('/customAvatarItems/v1/search', (_req, res) => {
  res.json([]);
});

// GET /api/customAvatarItems/v1/hot
router.get('/customAvatarItems/v1/hot', (_req, res) => {
  res.json([]);
});

// POST /api/customAvatarItems/v1/bulk
router.post('/customAvatarItems/v1/bulk', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// GET /api/customAvatarItems/v2/fromCreator/:accountId
router.get('/customAvatarItems/v2/fromCreator/:accountId', (_req, res) => {
  res.json([]);
});

// POST /api/customAvatarItems/GetCustomAvatarItemCurrentSavesForLegacyAvatarItems
router.post('/api/customAvatarItems/GetCustomAvatarItemCurrentSavesForLegacyAvatarItems', (_req, res) => {
  res.json([]);
});

// GET /outfits/me
router.get('/outfits/me', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// PUT /outfits/me
router.put('/outfits/me', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// POST /outfits/bulk
router.post('/outfits/bulk', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// GET /outfits/me/saved
router.get('/outfits/me/saved', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// GET /api/inventions/v1
router.get('/api/inventions/v1', (_req, res) => {
  res.json([]);
});

// GET /api/inventions/v1/tagfilters
router.get('/api/inventions/v1/tagfilters', (_req, res) => {
  res.json([]);
});

// GET /api/inventions/v2/batch
router.get('/api/inventions/v2/batch', (_req, res) => {
  res.json([]);
});

// POST /api/inventions/v2/batch
router.post('/api/inventions/v2/batch', (_req, res) => {
  res.json([]);
});

// GET /api/inventions/v1/fulllineageowner
router.get('/api/inventions/v1/fulllineageowner', (_req, res) => {
  res.json({});
});

// GET /api/inventions/v1/room
router.get('/api/inventions/v1/room', (_req, res) => {
  res.json([]);
});

// GET /api/inventions/v1/personaldetails/:inventionId
router.get('/api/inventions/v1/personaldetails/:inventionId', (_req, res) => {
  res.json({});
});

// GET /api/inventions/v1/version
router.get('/api/inventions/v1/version', (_req, res) => {
  res.json({ version: 0 });
});

// GET /api/inventions/v3/publish
router.get('/api/inventions/v3/publish', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// POST /api/inventions/v1/updateprice
router.post('/api/inventions/v1/updateprice', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// POST /api/inventions/v1/settags
router.post('/api/inventions/v1/settags', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// GET /api/inventions/v1/details
router.get('/api/inventions/v1/details', (_req, res) => {
  res.json({});
});

// GET /api/inventions/v1/toptoday
router.get('/api/inventions/v1/toptoday', (_req, res) => {
  res.json([]);
});

// GET /api/inventions/v1/featured
router.get('/api/inventions/v1/featured', (_req, res) => {
  res.json([]);
});

// GET /api/inventions/v1/featureddormskins
router.get('/api/inventions/v1/featureddormskins', (_req, res) => {
  res.json([]);
});

// GET /api/inventions/v1/fromcreators
router.get('/api/inventions/v1/fromcreators', (_req, res) => {
  res.json([]);
});

// GET /api/inventions/v2/search
router.get('/api/inventions/v2/search', (_req, res) => {
  res.json([]);
});

// GET /api/inventions/v2/mine
router.get('/api/inventions/v2/mine', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json([]);
});

// POST /api/customAvatarItems/v1/:id/report
router.post('/api/customAvatarItems/v1/:id/report', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// POST /api/inventions/v1/cheer
router.post('/api/inventions/v1/cheer', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ Success: true, Message: null });
});

// POST /api/inventions/v2/cheer
router.post('/api/inventions/v2/cheer', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ Success: true, Message: null });
});

// POST /api/inventions/v1/report
router.post('/api/inventions/v1/report', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true, error: '' });
});

// POST /api/inventions/v6/save
router.post('/api/inventions/v6/save', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// POST /api/inventions/v9/save
router.post('/api/inventions/v9/save', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// PUT /api/inventions/v2/metadata
router.put('/api/inventions/v2/metadata', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// POST /api/inventions/v2/update
router.post('/api/inventions/v2/update', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// POST /api/inventions/v4/publish
router.post('/api/inventions/v4/publish', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({});
});

// POST /api/inventions/v2/unpublish
router.post('/api/inventions/v2/unpublish', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

// POST /api/inventions/v2/delete
router.post('/api/inventions/v2/delete', async (req, res) => {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) return res.status(401).send();
  res.json({ success: true });
});

export default router;


/**
 * RecVerse Accounts Service
 * Account management, profiles, lookups - compatible with February 2023 client
 */

import express from 'express';
import {
  getAccountById,
  getAccountByUsername,
  getAccountByEmail,
  getAccountsByIds,
  defaultAccount,
  updateAccount,
  createAccount,
  isUsernameTaken,
  isEmailTaken,
  countAccountsForPlatformIdentity,
  linkPlatformIdentity,
} from '../middleware/auth.js';
import { isDbInitialized } from '../database/index.js';
import { hashPassword, verifyPassword, generateToken, now } from '../utils/index.js';
import config from '../config.js';
import logger from '../utils/logger.js';

const router = express.Router();

// GET /health
router.get('/health', (req, res) => {
  res.json({ service: 'accounts', status: 'ok', version: '1.0.0', gameVersion: config.game.version });
});

// GET /emojiConfig/whitelistedEmojis - Get whitelisted emojis
router.get('/emojiConfig/whitelistedEmojis', (req, res) => {
  const emojis = [
    '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇',
    '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚',
    '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩',
    '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣',
    '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬',
    '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗',
    '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯',
    '😦', '😧', '😮', '😲', '😴', '🤤', '😪', '😵', '🤐', '🥴',
    '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠', '😈', '👿',
    '👹', '👺', '💀', '☠️', '👻', '👽', '👾', '🤖', '💩', '😺',
    '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '🙌', '👏',
    '👋', '🤝', '👍', '👎', '👊', '✊', '🤛', '🤜', '🤞', '✌️',
    '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👌',
    '🤌', '🤏', '✍️', '🙏', '💅', '💪', '🦾', '🦿', '🦵', '🦶',
    '👂', '🦻', '👃', '🧠', '🦷', '🦴', '👀', '👁️', '👅', '👄',
    '💋', '🩸', '🫀', '🫁', '🧬', '🦠', '💊', '💉', '🩹', '🩺',
  ];
  res.json(emojis);
});

// GET /account/me - Get caller's own account (private)
router.get('/account/me', async (req, res) => {
  try {
    const accountId = req.accountId;
    if (!accountId) {
      return res.status(401).send(); // Empty body per RecNet convention
    }

    const account = await getAccountById(accountId) || defaultAccount(accountId);
    res.json(toSelfAccountDto(account));
  } catch (error) {
    logger.error('ACCOUNTS', 'Failed to get self account', { error: error.message, accountId: req.accountId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /account/search - Prefix search accounts by username
router.get('/account/search', async (req, res) => {
  try {
    const name = (req.query.name || '').toLowerCase().trim();
    const take = Math.min(parseInt(req.query.take) || 20, 50);
    
    if (!name) {
      return res.json([]);
    }

    const db = await getDb();
    const accounts = await db.dbAll(`
      SELECT * FROM accounts 
      WHERE username_lower LIKE ? AND is_deleted = 0
      ORDER BY username_lower
      LIMIT ?
    `, [`${name}%`, take]);

    res.json(accounts.map(toAccountDto));
  } catch (error) {
    logger.error('ACCOUNTS', 'Search failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /account/username/:name - Exact username lookup
router.get('/account/username/:name', async (req, res) => {
  try {
    const name = req.params.name.replace(/^@/, '').trim();
    if (!name) {
      return res.status(404).json({ error: `There's no player called @${name}.` });
    }

    const account = await getAccountByUsername(name);
    if (!account) {
      return res.status(404).json({ error: `There's no player called @${name}.` });
    }

    res.json(toAccountDto(account));
  } catch (error) {
    logger.error('ACCOUNTS', 'Username lookup failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /account - Exact username lookup (query form)
router.get('/account', async (req, res) => {
  try {
    const name = req.query.username.replace(/^@/, '').trim();
    if (!name) {
      return res.status(404).json({ error: `There's no player called @${name}.` });
    }

    const account = await getAccountByUsername(name);
    if (!account) {
      return res.status(404).json({ error: `There's no player called @${name}.` });
    }

    res.json(toAccountDto(account));
  } catch (error) {
    logger.error('ACCOUNTS', 'Username lookup (query) failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /account/bulk - Bulk account lookup (GET)
router.get('/account/bulk', async (req, res) => {
  try {
    const ids = (req.query.id || [])
      .flatMap(v => v.split(','))
      .map(v => parseInt(v.trim(), 10))
      .filter(n => !isNaN(n));
    
    const uniqueIds = [...new Set(ids)];
    const accounts = await getAccountsByIds(uniqueIds);
    const accountMap = new Map(accounts.map(a => [a.account_id, a]));
    
    const results = uniqueIds.map(id => toAccountDto(accountMap.get(id) || defaultAccount(id)));
    res.json(results);
  } catch (error) {
    logger.error('ACCOUNTS', 'Bulk lookup (GET) failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /account/bulk - Bulk account lookup (POST form)
router.post('/account/bulk', async (req, res) => {
  try {
    const body = req.body || {};
    const ids = (body.id || [])
      .flatMap(v => (Array.isArray(v) ? v : [v]))
      .flatMap(v => v.split(','))
      .map(v => parseInt(v.trim(), 10))
      .filter(n => !isNaN(n));
    
    const uniqueIds = [...new Set(ids)];
    const accounts = await getAccountsByIds(uniqueIds);
    const accountMap = new Map(accounts.map(a => [a.account_id, a]));
    
    const results = uniqueIds.map(id => toAccountDto(accountMap.get(id) || defaultAccount(id)));
    res.json(results);
  } catch (error) {
    logger.error('ACCOUNTS', 'Bulk lookup (POST) failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /account/:id/bio - Get player bio
router.get('/account/:id/bio', async (req, res) => {
  try {
    const accountId = parseInt(req.params.id, 10);
    const account = await getAccountById(accountId);
    res.json({ accountId, bio: account?.bio || '' });
  } catch (error) {
    logger.error('ACCOUNTS', 'Bio lookup failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /account/:id - Get public account by ID
router.get('/account/:id', async (req, res) => {
  try {
    const accountId = parseInt(req.params.id, 10);
    const account = await getAccountById(accountId) || defaultAccount(accountId);
    res.json(toAccountDto(account));
  } catch (error) {
    logger.error('ACCOUNTS', 'Account lookup by ID failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /account/create - Create new account
router.post('/account/create', async (req, res) => {
  try {
    const platform = parseInt(req.body.platform) || 0;
    
    const account = await createAccount({ platforms: platform });
    logger.accounts('Account created', { accountId: account.account_id, platform });
    
    res.json({ success: true, value: toAccountDto(account) });
  } catch (error) {
    logger.error('ACCOUNTS', 'Account creation failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /parentalcontrol/me - Get parental control settings
 */
router.get('/parentalcontrol/me', async (req, res) => {
  const account = await getAccountById(req.accountId) || defaultAccount(req.accountId);
  res.json({ accountId: req.accountId, disallowInAppPurchases: true });
});

/**
 * GET /accountprivacysettings/:id - Get privacy settings
 */
router.get('/accountprivacysettings/:id', async (req, res) => {
  const accountId = parseInt(req.params.id, 10);
  res.json({ accountId, isRecentHistoryVisible: true });
});

/**
 * PUT /account/me/displayname - Set display name
 */
router.put('/account/me/displayname', async (req, res) => {
  try {
    const { displayName } = req.body;
    const account = await updateAccount(req.accountId, { display_name: displayName });
    
    if (!account) {
      return res.status(500).json({ success: false, error: 'Failed to update display name' });
    }
    
    logger.accounts('Display name updated', { accountId: req.accountId, displayName });
    res.json({ success: true });
  } catch (error) {
    logger.error('ACCOUNTS', 'Display name update failed', { error: error.message });
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * PUT /account/me/username - Change username
 */
router.put('/account/me/username', async (req, res) => {
  try {
    const { username } = req.body;
    const account = await getAccountById(req.accountId) || defaultAccount(req.accountId);
    
    // Check if username is taken by another account
    const existing = await getAccountByUsername(username);
    if (existing && existing.account_id !== req.accountId) {
      return res.json({ success: false, error: 'That username is already taken.', value: '' });
    }
    
    // Check remaining changes
    const remaining = account.available_username_changes ?? 3;
    if (remaining <= 0) {
      return res.json({ success: false, error: 'You have no username changes remaining.', value: '' });
    }
    
    // Update
    const updated = await updateAccount(req.accountId, {
      username,
      username_lower: username.toLowerCase(),
      available_username_changes: remaining - 1,
    });
    
    if (!updated) {
      return res.json({ success: false, error: 'That username is already taken.', value: '' });
    }
    
    logger.accounts('Username changed', { accountId: req.accountId, username });
    res.json({ success: true, error: '', value: toAccountDto(updated) });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.json({ success: false, error: 'That username is already taken.', value: '' });
    }
    logger.error('ACCOUNTS', 'Username change failed', { error: error.message });
    res.status(500).json({ success: false, error: 'Internal server error', value: '' });
  }
});

/**
 * POST /account/me/email - Change email (staged)
 */
router.post('/account/me/email', async (req, res) => {
  try {
    const { email } = req.body;
    const account = await getAccountById(req.accountId) || defaultAccount(req.accountId);
    const current = account.email?.toLowerCase().trim() || null;
    const newEmail = email.toLowerCase().trim();
    
    // Check if email is on another account
    const holder = await getAccountByEmail(newEmail);
    if (holder && holder.account_id !== req.accountId) {
      return res.status(400).json({ success: false, error: 'That email address is already on another account.' });
    }
    
    // Same email - apply immediately
    if (current === newEmail) {
      await updateAccount(req.accountId, { email: newEmail });
      return res.json({ success: true });
    }
    
    // TODO: Implement email code staging
    // For now, just apply directly (dev mode)
    await updateAccount(req.accountId, { email: newEmail });
    
    logger.accounts('Email changed', { accountId: req.accountId, email: newEmail });
    res.json({ success: true });
  } catch (error) {
    logger.error('ACCOUNTS', 'Email change failed', { error: error.message });
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * GET /account/me/email/pending - Get pending email change
 */
router.get('/account/me/email/pending', async (req, res) => {
  res.json({ pending: null, sentTo: null });
});

/**
 * POST /account/me/email/confirm - Confirm email change
 */
router.post('/account/me/email/confirm', async (req, res) => {
  // TODO: Implement email confirmation
  res.json({ success: true, applied: true, pending: null, sentTo: null });
});

/**
 * POST /account/me/phone - Set phone number
 */
router.post('/account/me/phone', async (req, res) => {
  try {
    const { phone } = req.body;
    await updateAccount(req.accountId, { phone: sanitizeString(phone) });
    res.json({ success: true });
  } catch (error) {
    logger.error('ACCOUNTS', 'Phone update failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /account/me/identityflags - Set identity flags
 */
router.put('/account/me/identityflags', async (req, res) => {
  try {
    const identityFlags = parseInt(req.body.identityFlags, 10);
    const account = await updateAccount(req.accountId, { identity_flags: identityFlags });
    res.json({ success: true });
  } catch (error) {
    logger.error('ACCOUNTS', 'Identity flags update failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /account/me/personalpronouns - Set personal pronouns
 */
router.put('/account/me/personalpronouns', async (req, res) => {
  try {
    const personalPronouns = parseInt(req.body.pronounFlags, 10);
    const account = await updateAccount(req.accountId, { personal_pronouns: personalPronouns });
    res.json({ success: true });
  } catch (error) {
    logger.error('ACCOUNTS', 'Pronouns update failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /account/me/bio - Set bio
 */
router.put('/account/me/bio', async (req, res) => {
  try {
    const { bio } = req.body;
    const account = await updateAccount(req.accountId, { bio: sanitizeString(bio, 255) });
    res.json({ success: true });
  } catch (error) {
    logger.error('ACCOUNTS', 'Bio update failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /account/me/emoji - Set display emoji
 */
router.put('/account/me/emoji', async (req, res) => {
  try {
    const submitted = req.body.displayEmoji.trim();
    const displayEmoji = submitted === '' ? '' : submitted;
    
    // Check if emoji is whitelisted (simplified - accept any for now)
    if (displayEmoji !== '' && !config.features.enableImageSigning) {
      // In production, validate against whitelist
    }
    
    const account = await updateAccount(req.accountId, { display_emoji: displayEmoji });
    res.json({ success: true });
  } catch (error) {
    logger.error('ACCOUNTS', 'Emoji update failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /account/me/bannerimage - Set banner image
 */
router.put('/account/me/bannerimage', async (req, res) => {
  try {
    const { imageName } = req.body;
    const account = await updateAccount(req.accountId, { banner_image: imageName });
    res.json({ success: true });
  } catch (error) {
    logger.error('ACCOUNTS', 'Banner image update failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /account/me/profileimage - Set profile image
 */
router.put('/account/me/profileimage', async (req, res) => {
  try {
    const { imageName } = req.body;
    const account = await updateAccount(req.accountId, { profile_image: imageName });
    res.json({ success: true });
  } catch (error) {
    logger.error('ACCOUNTS', 'Profile image update failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper functions
function toAccountDto(account) {
  return {
    accountId: account.account_id,
    username: account.username,
    displayName: account.display_name,
    profileImage: account.profile_image || '',
    bannerImage: (account.banner_image !== undefined && account.banner_image !== null) ? account.banner_image : '',
    displayEmoji: (account.display_emoji !== undefined && account.display_emoji !== null) ? account.display_emoji : '',
    isJunior: account.is_junior === 1,
    platforms: (account.platforms !== undefined && account.platforms !== null) ? account.platforms : 0,
    personalPronouns: (account.personal_pronouns !== undefined && account.personal_pronouns !== null) ? account.personal_pronouns : 0,
    identityFlags: (account.identity_flags !== undefined && account.identity_flags !== null) ? account.identity_flags : 0,
    createdAt: account.created_at,
  };
}

function toSelfAccountDto(account) {
  return {
    ...toAccountDto(account),
    email: (account.email !== undefined && account.email !== null) ? account.email : '',
    birthday: (account.birthday !== undefined && account.birthday !== null) ? account.birthday : '1904-01-01T00:00:00.000Z',
    availableUsernameChanges: (account.available_username_changes !== undefined && account.available_username_changes !== null) ? account.available_username_changes : 3,
    isDeleted: account.is_deleted === 1,
    ...(account.is_deleted === 1 && account.deleted_at ? { deletedAt: account.deleted_at } : {}),
  };
}

function sanitizeString(str, maxLength = 1000) {
  if (typeof str !== 'string') return '';
  return str.slice(0, maxLength).replace(/[\x00-\x1F\x7F]/g, '');
}

export default router;
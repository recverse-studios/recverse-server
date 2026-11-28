/**
 * RecVerse Server Authentication Middleware
 * JWT validation and account lookup
 */

import { verifyToken } from '../utils/index.js';
import { getDb, dbGet, dbAll, isDbInitialized } from '../database/index.js';
import logger from '../utils/logger.js';

/**
 * Extract Bearer token from Authorization header
 */
export function extractBearerToken(authHeader) {
  if (!authHeader) return null;
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') return null;
  return parts[1];
}

/**
 * Validate JWT and return account ID
 */
export function validateAndGetAccountId(req) {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const accountId = parseInt(payload.sub, 10);
  return Number.isInteger(accountId) && accountId > 0 ? accountId : null;
}

/**
 * Validate JWT and return full payload
 */
export function validateAndGetPayload(req) {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return null;
  return verifyToken(token);
}

/**
 * Check if account has Plus subscription
 */
export async function validateAndGetPlus(req) {
  const payload = validateAndGetPayload(req);
  if (!payload) return false;
  return payload['rn.plus'] === true;
}

/**
 * Validate JWT and return roles array
 */
export function validateAndGetRoles(req) {
  const payload = validateAndGetPayload(req);
  if (!payload) return null;
  const roles = payload.role;
  if (!roles) return null;
  return Array.isArray(roles) ? roles : [roles];
}

/**
 * Check if account has specific role
 */
export function hasRole(payload, role) {
  if (!payload || !payload.role) return false;
  const roles = Array.isArray(payload.role) ? payload.role : [payload.role];
  return roles.includes(role);
}

/**
 * Check if account is staff (developer or moderator)
 */
export function isStaff(payload) {
  return hasRole(payload, 'developer') || hasRole(payload, 'moderator');
}

/**
 * Authentication middleware - requires valid JWT
 */
export function requireAuth(req, res, next) {
  const accountId = validateAndGetAccountId(req);
  if (!accountId) {
    return res.status(401).send(); // Empty body per RecNet convention
  }
  req.accountId = accountId;
  next();
}

/**
 * Optional authentication middleware - doesn't fail if no auth
 */
export function optionalAuth(req, res, next) {
  const accountId = validateAndGetAccountId(req);
  if (accountId) {
    req.accountId = accountId;
  }
  next();
}

/**
 * Require specific role
 */
export function requireRole(role) {
  return (req, res, next) => {
    const payload = validateAndGetPayload(req);
    if (!payload || !hasRole(payload, role)) {
      return res.status(403).send();
    }
    next();
  };
}

/**
 * Require staff role
 */
export function requireStaff(req, res, next) {
  const payload = validateAndGetPayload(req);
  if (!payload || !isStaff(payload)) {
    return res.status(403).send();
  }
  next();
}

/**
 * Get database connection helper
 */
async function getDatabase() {
  return getDb();
}

/**
 * Get account by ID from database
 */
export async function getAccountById(accountId) {
  if (!isDbInitialized()) return defaultAccount(accountId);
  const db = await getDb();
  return db.get('SELECT * FROM accounts WHERE account_id = ?', [accountId]);
}

/**
 * Get account by username from database
 */
export async function getAccountByUsername(username) {
  if (!isDbInitialized()) return null;
  const db = await getDb();
  return db.get('SELECT * FROM accounts WHERE username_lower = ?', [username.toLowerCase()]);
}

/**
 * Get account by email from database
 */
export async function getAccountByEmail(email) {
  if (!isDbInitialized()) return null;
  const db = await getDb();
  return db.get('SELECT * FROM accounts WHERE email_lower = ?', [email.toLowerCase()]);
}

/**
 * Get multiple accounts by IDs
 */
export async function getAccountsByIds(accountIds) {
  if (!isDbInitialized() || !accountIds.length) return [];
  const db = await getDb();
  const placeholders = accountIds.map(() => '?').join(',');
  return db.all(`SELECT * FROM accounts WHERE account_id IN (${placeholders})`, accountIds);
}

/**
 * Create a default account object (for accounts not in DB)
 */
export function defaultAccount(accountId) {
  return {
    account_id: accountId,
    username: `Player${accountId}`,
    username_lower: `player${accountId}`,
    display_name: `Player${accountId}`,
    email: '',
    email_lower: '',
    password_hash: '',
    bio: '',
    profile_image: '',
    banner_image: '',
    display_emoji: '',
    identity_flags: 0,
    personal_pronouns: 0,
    platforms: 0,
    platform_id: '',
    platform: 0,
    is_junior: 0,
    is_developer: 0,
    is_moderator: 0,
    is_influencer: 0,
    has_screenshare: 0,
    has_plus: 0,
    available_username_changes: 3,
    created_at: new Date().toISOString(),
    last_login_time: null,
    last_login_ip: '',
    signup_ip: '',
    is_deleted: 0,
    deleted_at: null,
  };
}

/**
 * Update account in database
 */
export async function updateAccount(accountId, updates) {
  const db = await getDb();
  const allowedFields = [
    'username', 'username_lower', 'display_name', 'email', 'email_lower',
    'password_hash', 'bio', 'profile_image', 'banner_image', 'display_emoji',
    'identity_flags', 'personal_pronouns', 'platforms', 'platform_id', 'platform',
    'is_junior', 'is_developer', 'is_moderator', 'is_influencer', 'has_screenshare',
    'has_plus', 'available_username_changes', 'last_login_time', 'last_login_ip',
    'signup_ip', 'is_deleted', 'deleted_at', 'birthday'
  ];

  const fields = [];
  const values = [];
  for (const [key, value] of Object.entries(updates)) {
    if (allowedFields.includes(key) && value !== undefined) {
      fields.push(`${key} = ?`);
      values.push(value);
    }
  }

  if (!fields.length) return null;

  values.push(accountId);
  await db.run(`UPDATE accounts SET ${fields.join(', ')} WHERE account_id = ?`, values);
  return db.get('SELECT * FROM accounts WHERE account_id = ?', [accountId]);
}

/**
 * Create new account
 */
export async function createAccount(data = {}) {
  const db = await getDb();
  const { platforms = 0, lastLoginTime, signupIp, lastLoginIp } = data;

  const now = new Date().toISOString();
  const runResult = await db.run(`
    INSERT INTO accounts (platforms, last_login_time, signup_ip, last_login_ip, created_at)
    VALUES (?, ?, ?, ?, ?)
  `, [platforms, lastLoginTime || now, signupIp || '', lastLoginIp || '', now]);

  const accountId = runResult.lastID;

  return db.get('SELECT * FROM accounts WHERE account_id = ?', [accountId]);
}

/**
 * Check if username is taken
 */
export async function isUsernameTaken(username, excludeAccountId = null) {
  const db = await getDb();
  let query = 'SELECT account_id FROM accounts WHERE username_lower = ?';
  const params = [username.toLowerCase()];
  if (excludeAccountId) {
    query += ' AND account_id != ?';
    params.push(excludeAccountId);
  }
  return !!(await db.get(query, params));
}

/**
 * Check if email is taken
 */
export async function isEmailTaken(email, excludeAccountId = null) {
  const db = await getDb();
  let query = 'SELECT account_id FROM accounts WHERE email_lower = ?';
  const params = [email.toLowerCase()];
  if (excludeAccountId) {
    query += ' AND account_id != ?';
    params.push(excludeAccountId);
  }
  return !!(await db.get(query, params));
}

/**
 * Count accounts for platform identity
 */
export async function countAccountsForPlatformIdentity(platform, platformId) {
  const db = await getDb();
  return (await db.get('SELECT COUNT(*) as count FROM platform_links WHERE platform = ? AND platform_id = ?', [platform, platformId]))?.count || 0;
}

/**
 * Count accounts by signup IP
 */
export async function countAccountsBySignupIp(ip) {
  if (!ip) return 0;
  const db = await getDb();
  return (await db.get('SELECT COUNT(*) as count FROM accounts WHERE signup_ip = ?', [ip])).count;
}

/**
 * Count accounts by device ID
 */
export async function countAccountsByDeviceId(deviceId) {
  if (!deviceId) return 0;
  const db = await getDb();
  return (await db.get('SELECT COUNT(*) as count FROM accounts WHERE platform_id = ?', [deviceId])).count;
}

/**
 * Link platform identity to account
 */
export async function linkPlatformIdentity(accountId, platform, platformId, roles = []) {
  const db = await getDb();
  try {
    await db.run(`
      INSERT OR IGNORE INTO platform_links (account_id, platform, platform_id, roles)
      VALUES (?, ?, ?, ?)
    `, [accountId, platform, platformId, JSON.stringify(roles)]);

    // Update account's primary platform if not set
    const account = await db.get('SELECT platform_id FROM accounts WHERE account_id = ?', [accountId]);
    if (account && !account.platform_id) {
      await db.run('UPDATE accounts SET platform = ?, platform_id = ? WHERE account_id = ?', [platform, platformId, accountId]);
    }
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Check if platform identity is linked to account
 */
export async function isPlatformIdentityLinked(accountId, platform, platformId) {
  const db = await getDb();
  return !!(await db.get('SELECT 1 FROM platform_links WHERE account_id = ? AND platform = ? AND platform_id = ?', [accountId, platform, platformId]));
}

/**
 * Get links for platform identity
 */
export async function getLinksForPlatformIdentity(platform, platformId) {
  const db = await getDb();
  return db.all('SELECT * FROM platform_links WHERE platform = ? AND platform_id = ?', [platform, platformId]);
}

/**
 * Get links for platform ID
 */
export async function getLinksForPlatformId(platformId) {
  const db = await getDb();
  return db.all('SELECT * FROM platform_links WHERE platform_id = ?', [platformId]);
}

/**
 * Get links for identity
 */
export async function getLinksForIdentity(platform, platformId) {
  return getLinksForPlatformIdentity(platform, platformId);
}

/**
 * Get links for account
 */
export async function getLinksForAccount(accountId) {
  const db = await getDb();
  return db.all('SELECT * FROM platform_links WHERE account_id = ?', [accountId]);
}

/**
 * Set last login time
 */
export async function setLastLoginTime(accountId, time) {
  const db = await getDb();
  await db.run('UPDATE accounts SET last_login_time = ? WHERE account_id = ?', [time, accountId]);
}

/**
 * Set login context (IP, etc.)
 */
export async function setLoginContext(accountId, context) {
  const db = await getDb();
  if (context.ip) {
    await db.run('UPDATE accounts SET last_login_ip = ? WHERE account_id = ?', [context.ip, accountId]);
  }
}

/**
 * Record account IP
 */
export async function recordAccountIp(accountId, ip, meta = {}) {
  // Could store in a separate table for IP history
  // For now just update last_login_ip
  if (ip) {
    const db = await getDb();
    await db.run('UPDATE accounts SET last_login_ip = ? WHERE account_id = ?', [ip, accountId]);
  }
}

/**
 * Get request country
 */
export function requestCountry(req) {
  return req.headers['cf-ipcountry'] || req.headers['x-country'] || 'US';
}

/**
 * Write audit log
 */
export async function writeAuditLog(data) {
  const db = await getDb();
  await db.run(`
    INSERT INTO audit_logs (player_id, action, data)
    VALUES (?, ?, ?)
  `, [data.playerId, data.action, JSON.stringify(data.data)]);
}
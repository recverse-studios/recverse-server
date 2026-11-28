/**
 * RecVerse Auth Service
 * OAuth2 token endpoints, authentication, device authorization - compatible with February 2023 client
 */

import express from 'express';
import { body, query, validationResult } from 'express-validator';
import crypto from 'crypto';

import {
  validateAndGetAccountId,
  requireAuth,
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
  countAccountsBySignupIp,
  countAccountsByDeviceId,
  linkPlatformIdentity,
  isPlatformIdentityLinked,
  getLinksForPlatformIdentity,
  getLinksForPlatformId,
  getLinksForIdentity,
  setLastLoginTime,
  setLoginContext,
  recordAccountIp,
  requestCountry,
  writeAuditLog,
  validateAndGetPlus,
} from '../middleware/auth.js';

import {
  generateCode,
  hashCode,
  now,
  parsePlatformType,
  getPlatformName,
  isSupportedGameVersion,
  isRolloutGameVersion,
  hashPassword,
  verifyPassword,
  generateToken,
} from '../utils/index.js';

import { getDb } from '../database/index.js';
import config from '../config.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      error: 'invalid_grant', 
      error_description: errors.array()[0].msg 
    });
  }
  next();
};

// OAuth error response
function oauthError(res, error, description, status = 400) {
  return res.status(status).json({ error, error_description: description });
}

// Token scope
const TOKEN_SCOPE = 'offline_access profile rn rn.accounts rn.accounts.gc rn.api rn.chat rn.clubs rn.commerce rn.match.read rn.match.write rn.notify rn.rooms rn.storage';
const TOKEN_TTL = config.jwt.accessTokenTtl;

/**
 * GET /eac/challenge - EAC challenge (stub)
 */
router.get('/eac/challenge', (req, res) => {
  res.type('text/plain').send('"AA=="');
});

/**
 * GET/POST /cachedlogin/forplatformid/:platform/:id - Cached login lookup
 */
const cachedLoginHandler = async (req, res) => {
  try {
    const platform = parseInt(req.params.platform, 10);
    const id = req.params.id;
    
    logger.auth('Cached login lookup', { platform, id });
    
    // Sideloaded Oculus placeholder (platform 1, id "1")
    if (platform === 1 && id === '1') {
      return res.json([{
        platform: 1,
        platformId: '1',
        accountId: 1,
        lastLoginTime: '2026-07-19T17:13:29.225Z',
        requirePassword: true,
      }]);
    }
    
    const links = isNaN(platform) 
      ? await getLinksForPlatformId(id)
      : await getLinksForPlatformIdentity(platform, id);
    
    const results = [];
    for (const link of links) {
      const account = await getAccountById(link.account_id);
      if (account) {
        results.push({
          platform: link.platform,
          platformId: link.platform_id,
          accountId: account.account_id,
          lastLoginTime: account.last_login_time || account.created_at,
          requirePassword: true,
        });
      }
    }
    
    res.json(results);
  } catch (error) {
    logger.error('AUTH', 'Cached login failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
};

router.get('/cachedlogin/forplatformid/:platform/:id', cachedLoginHandler);
router.post('/cachedlogin/forplatformid/:platform/:id', cachedLoginHandler);

/**
 * POST /connect/token - OAuth2 token endpoint (RFC 6749)
 * Supports: password, refresh_token, client_credentials, authorization_code, device_code, urn:ietf:params:oauth:grant-type:device_code
 */
router.post('/connect/token',
  body('grant_type').notEmpty().withMessage('grant_type is required'),
  body('scope').optional().isString(),
  validate,
  async (req, res) => {
    const { grant_type, scope, client_id, client_secret } = req.body;

    logger.auth('Token request', { grant_type, client_id });

    try {
      switch (grant_type) {
        case 'password': {
          const { username, password } = req.body;
          if (!username || !password) {
            return oauthError(res, 'invalid_grant', 'username and password required');
          }

          const account = await getAccountByUsername(username);
          if (!account || !account.password_hash) {
            return oauthError(res, 'invalid_grant', 'Invalid credentials');
          }

          const valid = await verifyPassword(password, account.password_hash);
          if (!valid) {
            return oauthError(res, 'invalid_grant', 'Invalid credentials');
          }

          if (account.is_deleted) {
            return oauthError(res, 'invalid_grant', 'Account deleted', 403);
          }

          const payload = {
            sub: String(account.account_id),
            username: account.username,
            role: ['player'],
            'rn.plus': account.has_plus === 1,
            'rn.accounts.gc': true,
          };

          const accessToken = await generateToken(payload);
          const refreshToken = await generateToken({ ...payload, type: 'refresh' }, { expiresIn: config.jwt.refreshTokenTtl });

          await setLastLoginTime(account.account_id, now());
          await setLoginContext(account.account_id, { ip: req.ip });

          return res.json({
            access_token: accessToken,
            token_type: 'Bearer',
            expires_in: TOKEN_TTL,
            refresh_token: refreshToken,
            scope: TOKEN_SCOPE,
          });
        }

        case 'refresh_token': {
          const { refresh_token } = req.body;
          if (!refresh_token) {
            return oauthError(res, 'invalid_grant', 'refresh_token required');
          }

          const payload = verifyToken(refresh_token);
          if (!payload || payload.type !== 'refresh') {
            return oauthError(res, 'invalid_grant', 'Invalid refresh token');
          }

          const account = await getAccountById(payload.sub);
          if (!account || account.is_deleted) {
            return oauthError(res, 'invalid_grant', 'Account not found or deleted');
          }

          const newPayload = {
            sub: String(account.account_id),
            username: account.username,
            role: ['player'],
            'rn.plus': account.has_plus === 1,
            'rn.accounts.gc': true,
          };

          const accessToken = await generateToken(newPayload);
          const newRefreshToken = await generateToken({ ...newPayload, type: 'refresh' }, { expiresIn: config.jwt.refreshTokenTtl });

          return res.json({
            access_token: accessToken,
            token_type: 'Bearer',
            expires_in: TOKEN_TTL,
            refresh_token: newRefreshToken,
            scope: TOKEN_SCOPE,
          });
        }

        case 'client_credentials': {
          // For service-to-service auth
          const payload = {
            sub: 'service',
            role: ['service'],
            client_id: client_id || 'unknown',
          };
          const accessToken = await generateToken(payload);
          return res.json({
            access_token: accessToken,
            token_type: 'Bearer',
            expires_in: TOKEN_TTL,
            scope: TOKEN_SCOPE,
          });
        }

        case 'authorization_code': {
          // Not fully implemented - would need auth code storage
          return oauthError(res, 'unsupported_grant_type', 'authorization_code not implemented');
        }

        case 'device_code':
        case 'urn:ietf:params:oauth:grant-type:device_code': {
          const { device_code } = req.body;
          if (!device_code) {
            return oauthError(res, 'invalid_grant', 'device_code required');
          }

          // Check device code - would need device code storage
          return oauthError(res, 'authorization_pending', 'Device authorization pending');
        }

        default:
          return oauthError(res, 'unsupported_grant_type', `Grant type ${grant_type} not supported`);
      }
    } catch (error) {
      logger.error('AUTH', 'Token endpoint error', { error: error.message, stack: error.stack });
      return oauthError(res, 'server_error', 'Internal server error', 500);
    }
  }
);

/**
 * POST /device/authorization - Device authorization endpoint (RFC 8628)
 */
router.post('/device/authorization',
  body('client_id').notEmpty().withMessage('client_id required'),
  body('scope').optional().isString(),
  validate,
  async (req, res) => {
    const { client_id, scope } = req.body;

    const deviceCode = generateCode();
    const userCode = generateCode();
    const expiresIn = 1800; // 30 minutes

    // Store device code - would need database table
    // For now return mock response

    logger.auth('Device authorization', { client_id, deviceCode: deviceCode.slice(0, 4) + '...' });

    return res.json({
      device_code: deviceCode,
      user_code: userCode,
      verification_uri: `${config.server.baseUrl}/device`,
      verification_uri_complete: `${config.server.baseUrl}/device?user_code=${userCode}`,
      expires_in: expiresIn,
      interval: 5,
    });
  }
);

/**
 * POST /account/create - Create new account
 */
router.post('/account/create',
  body('username').isLength({ min: 3, max: 20 }).withMessage('Username must be 3-20 characters'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('email').optional().isEmail().withMessage('Invalid email'),
  body('platform').optional().isInt({ min: 0, max: 101 }).withMessage('Invalid platform'),
  body('platform_id').optional().isString(),
  body('display_name').optional().isLength({ max: 32 }).withMessage('Display name too long'),
  validate,
  async (req, res) => {
    if (!config.accountLimits.passwordSignupEnabled) {
      return oauthError(res, 'invalid_grant', 'Password signup disabled', 403);
    }

    const { username, password, email, platform, platform_id, display_name } = req.body;

    try {
      // Check username availability
      if (await isUsernameTaken(username)) {
        return oauthError(res, 'invalid_grant', 'Username already taken');
      }

      if (email && await isEmailTaken(email)) {
        return oauthError(res, 'invalid_grant', 'Email already registered');
      }

      // Check platform identity limits
      if (platform && platform_id) {
        const count = await countAccountsForPlatformIdentity(platform, platform_id);
        if (count >= config.accountLimits.maxPerPlatformId) {
          return oauthError(res, 'invalid_grant', 'Too many accounts for this platform identity');
        }
      }

      // Check signup IP limits
      const ipCount = await countAccountsBySignupIp(req.ip);
      if (ipCount >= config.accountLimits.maxPerIp) {
        return oauthError(res, 'invalid_grant', 'Too many accounts from this IP');
      }

      // Hash password
      const passwordHash = await hashPassword(password);

      // Create account
      const account = await createAccount({
        platforms: platform || 0,
        lastLoginTime: now(),
        signupIp: req.ip,
        lastLoginIp: req.ip,
      });

      // Update with provided data
      await updateAccount(account.account_id, {
        username,
        username_lower: username.toLowerCase(),
        display_name: display_name || username,
        email: email || '',
        email_lower: email ? email.toLowerCase() : '',
        password_hash: passwordHash,
        platform: platform || 0,
        platform_id: platform_id || '',
      });

      // Link platform identity if provided
      if (platform && platform_id) {
        await linkPlatformIdentity(account.account_id, platform, platform_id);
      }

      logger.auth('Account created', { accountId: account.account_id, username });

      // Return token
      const payload = {
        sub: String(account.account_id),
        username,
        role: ['player'],
        'rn.plus': false,
        'rn.accounts.gc': true,
      };

      const accessToken = await generateToken(payload);
      const refreshToken = await generateToken({ ...payload, type: 'refresh' }, { expiresIn: config.jwt.refreshTokenTtl });

      return res.json({
        accountId: account.account_id,
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: TOKEN_TTL,
        refresh_token: refreshToken,
        scope: TOKEN_SCOPE,
      });
    } catch (error) {
      logger.error('AUTH', 'Account creation failed', { error: error.message });
      return oauthError(res, 'server_error', 'Failed to create account', 500);
    }
  }
);

/**
 * POST /account/recoverpassword - Password recovery
 */
router.post('/account/recoverpassword',
  body('email').isEmail().withMessage('Valid email required'),
  validate,
  async (req, res) => {
    const { email } = req.body;

    const account = await getAccountByEmail(email);
    if (!account) {
      // Don't reveal if email exists
      return res.json({ success: true });
    }

    // Generate reset code
    const code = generateCode();
    const hashedCode = hashCode(code);

    // Store reset code - would need database
    // For now just log
    logger.auth('Password reset requested', { accountId: account.account_id, code: code.slice(0, 2) + '...' });

    return res.json({ success: true, message: 'If the email exists, a reset code has been sent' });
  }
);

/**
 * GET /account/checkusername - Check username availability
 */
router.get('/account/checkusername',
  query('username').isLength({ min: 3, max: 20 }).withMessage('Username must be 3-20 characters'),
  validate,
  async (req, res) => {
    const { username } = req.query;
    const taken = await isUsernameTaken(username);
    res.json({ available: !taken });
  }
);

/**
 * GET /account/checkemail - Check email availability
 */
router.get('/account/checkemail',
  query('email').isEmail().withMessage('Valid email required'),
  validate,
  async (req, res) => {
    const { email } = req.query;
    const taken = await isEmailTaken(email);
    res.json({ available: !taken });
  }
);

/**
 * GET /account/lookup - Lookup account by platform identity
 */
router.get('/account/lookup',
  query('platform').isInt({ min: 0, max: 101 }).withMessage('Valid platform required'),
  query('platform_id').notEmpty().withMessage('platform_id required'),
  validate,
  async (req, res) => {
    const platform = parseInt(req.query.platform, 10);
    const platformId = req.query.platform_id;

    const links = await getLinksForPlatformIdentity(platform, platformId);
    if (!links.length) {
      return res.status(404).json({ error: 'not_found', error_description: 'No account linked to this identity' });
    }

    const accounts = [];
    for (const link of links) {
      const account = await getAccountById(link.account_id);
      if (account) {
        accounts.push({
          accountId: account.account_id,
          username: account.username,
          displayName: account.display_name,
        });
      }
    }

    res.json({ accounts });
  }
);

/**
 * POST /account/link - Link platform identity to account
 */
router.post('/account/link',
  requireAuth,
  body('platform').isInt({ min: 0, max: 101 }).withMessage('Valid platform required'),
  body('platform_id').notEmpty().withMessage('platform_id required'),
  validate,
  async (req, res) => {
    const { platform, platform_id } = req.body;

    // Check if already linked to another account
    const existingLinks = await getLinksForPlatformIdentity(platform, platform_id);
    for (const link of existingLinks) {
      if (link.account_id !== req.accountId) {
        return oauthError(res, 'invalid_grant', 'This identity is already linked to another account', 409);
      }
    }

    const success = await linkPlatformIdentity(req.accountId, platform, platform_id);
    if (!success) {
      return oauthError(res, 'server_error', 'Failed to link identity', 500);
    }

    res.json({ success: true });
  }
);

/**
 * GET /health - Health check
 */
router.get('/health', (req, res) => {
  res.json({
    service: 'auth',
    status: 'ok',
    version: '1.0.0',
  });
});

export default router;
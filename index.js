/**
 * RecVerse Server
 * Monolithic Node.js server for Rec Room private server (February 2023 build)
 * Cloudflare Workers compatible via Express integration
 */

import 'dotenv/config';

import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

// Cloudflare Workers integration - only available in Workers runtime
let httpServerHandler = null;
if (process.env.WRANGLER_DEV || process.env.NODE_ENV === 'production') {
  try {
    const cloudflareNode = await import('cloudflare:node');
    httpServerHandler = cloudflareNode.httpServerHandler;
  } catch (e) {
    // cloudflare:node not available in local Node.js environment
    httpServerHandler = null;
  }
}

import config from './src/config.js';
import logger from './src/utils/logger.js';
import { getDb, closeDb } from './src/database/index.js';
import { buildEndpoints } from './src/utils/index.js';

// Import service routers
import nsRouter from './src/routes/ns.js';
import accountsRouter from './src/routes/accounts.js';
import authRouter from './src/routes/auth.js';
import apiRouter from './src/routes/api.js';
import roomsRouter from './src/routes/rooms.js';
import matchRouter from './src/routes/match.js';
import chatRouter from './src/routes/chat.js';
import econRouter from './src/routes/econ.js';
import clubsRouter from './src/routes/clubs.js';
import listsRouter from './src/routes/lists.js';
import leaderboardRouter from './src/routes/leaderboard.js';
import discoveryRouter from './src/routes/discovery.js';
import playersettingsRouter from './src/routes/playersettings.js';
import roomcommentsRouter from './src/routes/roomcomments.js';
import commerceRouter from './src/routes/commerce.js';
import datacollectionRouter from './src/routes/datacollection.js';
import linkRouter from './src/routes/link.js';
import cardsRouter from './src/routes/cards.js';
import imgRouter from './src/routes/img.js';
import cdnRoutesRouter from './src/routes/cdn.js';
import storageRouter from './src/routes/storage.js';
import studioRouter from './src/routes/studio.js';
import aiRouter from './src/routes/ai.js';
import moderationRouter from './src/routes/moderation.js';
import platformnotificationsRouter from './src/routes/platformnotifications.js';
import notifyRouter from './src/routes/notify.js';
import bugreportingRouter from './src/routes/bugreporting.js';
import cmsRouter from './src/routes/cms.js';
import dataRouter from './src/routes/data.js';
import gamelogsRouter from './src/routes/gamelogs.js';
import geoRouter from './src/routes/geo.js';
import roomieintegrationsRouter from './src/routes/roomieintegrations.js';
import stringsRouter from './src/routes/strings.js';
import stringscdnRouter from './src/routes/strings-cdn.js';
import thornRouter from './src/routes/thorn.js';
import videosRouter from './src/routes/videos.js';
import wwwRouter from './src/routes/www.js';

// Import system modules
import {
  initializeWebSocketServer,
  shutdown as shutdownBroadcast,
  getTotalLiveConnections,
} from './src/systems/verse-broadcast.js';
import {
  initialize as initializeMaintenance,
  shutdown as shutdownMaintenance,
} from './src/systems/verse-maintenance.js';
import adminRouter from './src/systems/verse-admin.js';
import { subdomainRoutingMiddleware, registerSubdomain } from './src/systems/verse-subdomain.js';
import cdnRouter from './src/systems/verse-cdn.js';
import { photonManager } from './src/systems/verse-photon.js';
import matchmaking from './src/systems/verse-matchmaking.js';

// Create Express app
const app = express();

// Trust proxy for correct IP detection behind load balancers
// Set to false since we're not behind a proxy (causes rate limiter warning)
app.set('trust proxy', false);

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
  origin: config.cors.origin,
  credentials: config.cors.credentials,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) },
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: { error: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: config.rateLimit.authMaxRequests,
  message: { error: 'Too many authentication attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting
app.use('/auth/connect/token', authLimiter);
app.use('/account/create', authLimiter);
app.use('/account/recoverpassword', authLimiter);
app.use(limiter);

// Request ID middleware
app.use((req, res, next) => {
  req.id = crypto.randomUUID();
  res.setHeader('X-Request-ID', req.id);
  next();
});

// Health check (no auth, no rate limit)
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'recverse-server',
    version: '1.0.0',
    gameVersion: config.game.version,
    timestamp: new Date().toISOString(),
  });
});

// Service Discovery (Name Server) - MUST be first for root path
app.use('/', nsRouter);

// Mount service routers
app.use('/accounts', accountsRouter);
app.use('/auth', authRouter);
app.use('/api', apiRouter);
app.use('/rooms', roomsRouter);
app.use('/match', matchRouter);
app.use('/chat', chatRouter);
app.use('/econ', econRouter);
app.use('/clubs', clubsRouter);
app.use('/lists', listsRouter);
app.use('/leaderboard', leaderboardRouter);
app.use('/discovery', discoveryRouter);
app.use('/playersettings', playersettingsRouter);
app.use('/roomcomments', roomcommentsRouter);
app.use('/commerce', commerceRouter);
app.use('/datacollection', datacollectionRouter);
app.use('/link', linkRouter);
app.use('/cards', cardsRouter);
app.use('/img', imgRouter);
app.use('/cdn', cdnRoutesRouter);
app.use('/storage', storageRouter);
app.use('/studio', studioRouter);
app.use('/ai', aiRouter);
app.use('/moderation', moderationRouter);
app.use('/platformnotifications', platformnotificationsRouter);
app.use('/notify', notifyRouter);
app.use('/bugreporting', bugreportingRouter);
app.use('/cms', cmsRouter);
app.use('/data', dataRouter);
app.use('/gamelogs', gamelogsRouter);
app.use('/geo', geoRouter);
app.use('/roomieintegrations', roomieintegrationsRouter);
app.use('/strings', stringsRouter);
app.use('/strings-cdn', stringscdnRouter);
app.use('/thorn', thornRouter);
app.use('/videos', videosRouter);
app.use('/www', wwwRouter);

// Admin routes
app.use('/admin', adminRouter);

// Subdomain routing middleware (must be after service routes)
app.use(subdomainRoutingMiddleware);

// 404 handler
app.use((req, res) => {
  logger.warn('HTTP', '404 Not Found', { path: req.path, method: req.method, ip: req.ip });
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error('HTTP', 'Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    requestId: req.id,
  });

  // Don't leak error details in production
  const message = config.server.env === 'production' ? 'Internal server error' : err.message;
  res.status(500).json({ error: message });
});

// Initialize database and start server
async function start() {
  try {
    logger.startup('Starting RecVerse Server...');

    // Initialize database
    await getDb();
    logger.startup('Database initialized');

    // Initialize maintenance system
    await initializeMaintenance();
    logger.startup('Maintenance system initialized');

    // Initialize WebSocket server
    const server = http.createServer(app);

    initializeWebSocketServer(server, { path: '/hub/v1' });
    logger.startup('WebSocket/SignalR server initialized at /hub/v1');

    // Start HTTP server
    server.listen(config.server.port, config.server.host, () => {
      logger.startup(`Server listening on ${config.server.host}:${config.server.port}`);
      logger.startup(`Base URL: ${config.server.baseUrl}`);
      logger.startup(`Game version: ${config.game.version}`);
      logger.startup(`Supported versions: ${config.game.supportedVersions.join(', ')}`);
      if (config.game.rolloutVersions.length > 0) {
        logger.startup(`Rollout versions: ${config.game.rolloutVersions.join(', ')}`);
      }

      // Log service endpoints
      const endpoints = buildEndpoints(config.server.domain);
      logger.startup('Service endpoints:');
      for (const [service, url] of Object.entries(endpoints)) {
        logger.startup(`  ${service}: ${url}`);
      }

      logger.startup(`  WebSocket/SignalR: ws://${config.server.host}:${config.server.port}/hub/v1`);
      logger.startup(`  Admin API: http://${config.server.host}:${config.server.port}/admin`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.shutdown(`${signal} received, shutting down...`);
      shutdownBroadcast();
      shutdownMaintenance();

      server.close(async () => {
        logger.shutdown('HTTP server closed');
        await closeDb();
        process.exit(0);
      });

      // Force close after 10 seconds
      setTimeout(() => {
        logger.error('SHUTDOWN', 'Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('STARTUP', 'Failed to start server', { error: error.message, stack: error.stack });
    process.exit(1);
  }
}

// Start the server for local development
if (process.env.NODE_ENV !== 'production' || process.env.WRANGLER_DEV) {
  start();
}

// Export for Cloudflare Workers
let cfHandler = null;
if (httpServerHandler) {
  cfHandler = httpServerHandler({ port: config.server.port });
}

export { app, cfHandler as default };
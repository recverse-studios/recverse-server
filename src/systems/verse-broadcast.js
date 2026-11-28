/**
 * RecVerse Broadcast System
 * Real WebSocket/SignalR-compatible notification delivery
 * Compatible with Rec Room client February 2023 build
 */

import { WebSocketServer } from 'ws';
import crypto from 'crypto';
import logger from '../utils/logger.js';

// SignalR protocol constants
export const RS = '\u001e'; // Record Separator (0x1E)
export const MSG_TYPE_INVOCATION = 1;
export const MSG_TYPE_COMPLETION = 3;
export const MSG_TYPE_PING = 6;
export const MSG_TYPE_CLOSE = 7;

export const HUB_TARGET_NOTIFICATION = 'Notification';
export const HUB_TARGET_ON_CONNECT = 'OnConnect';
export const HUB_NAME = 'notificationHub';

// Notification types
export const NOTIFICATION_TYPE_SERVER_MAINTENANCE = 25;

// Connection registry: playerId -> Set<WebSocket>
const playerConnections = new Map(); // playerId -> Set<WebSocket>
const socketPlayerId = new WeakMap(); // WebSocket -> playerId
const handshakenSockets = new Set(); // WebSockets that completed handshake

// Delivery stats
const deliveryStats = {
  totalSent: 0,
  totalDelivered: 0,
  totalFailed: 0,
  totalQueued: 0,
  byType: new Map(),
};

/**
 * Build SignalR invocation frame: { type: 1, target: "Notification", arguments: [payload] } + RS
 */
function buildInvocation(target, args) {
  return JSON.stringify({ type: 1, target, arguments: args }) + '\u001e';
}

/**
 * Build SignalR completion frame
 */
function buildCompletion(invocationId, result) {
  return JSON.stringify({ type: 3, invocationId, result }) + '\u001e';
}

/**
 * Build notification payload: { Id: "<type>", Msg: {...data} }
 */
function buildNotificationPayload(notificationType, data) {
  const msg = {};
  if (data && typeof data === 'object') {
    for (const [key, value] of Object.entries(data)) {
      if (value === null || value === undefined) continue;
      msg[key] = value;
    }
  }
  return JSON.stringify({ Id: String(notificationType), Msg: msg });
}

/**
 * Send framed message over WebSocket
 */
function sendFramed(ws, framedMessage) {
  if (ws.readyState !== 1) return false; // WebSocket.OPEN = 1
  try {
    ws.send(framedMessage);
    return true;
  } catch (err) {
    return false;
  }
}

/**
 * Register a WebSocket connection for a player
 */
function registerConnection(ws, playerId) {
  if (!playerConnections.has(playerId)) {
    playerConnections.set(playerId, new Set());
  }
  playerConnections.get(playerId).add(ws);
  socketPlayerId.set(ws, playerId);
}

/**
 * Unregister a WebSocket connection
 */
function unregisterConnection(ws) {
  const playerId = socketPlayerId.get(ws);
  if (playerId !== undefined && playerConnections.has(playerId)) {
    playerConnections.get(playerId).delete(ws);
    if (playerConnections.get(playerId).size === 0) {
      playerConnections.delete(playerId);
    }
  }
  handshakenSockets.delete(ws);
  socketPlayerId.delete(ws);
}

/**
 * Get connection count for a player
 */
export function getConnectionCountForPlayer(playerId) {
  return playerConnections.get(playerId)?.size || 0;
}

/**
 * Get total live connections
 */
export function getTotalLiveConnections() {
  let count = 0;
  for (const sockets of playerConnections.values()) {
    for (const ws of sockets) {
      if (ws.readyState === 1 && handshakenSockets.has(ws)) count++;
    }
  }
  return count;
}

/**
 * Deliver notification to specific player
 */
function deliverToPlayer(playerId, payload) {
  const sockets = playerConnections.get(playerId);
  if (!sockets) return 0;

  const framed = buildInvocation('Notification', [payload]);
  let delivered = 0;
  const dead = [];

  for (const ws of sockets) {
    if (ws.readyState !== 1) {
      dead.push(ws);
      continue;
    }
    if (sendFramed(ws, framed)) {
      delivered++;
    } else {
      dead.push(ws);
    }
  }

  for (const ws of dead) {
    unregisterConnection(ws);
  }

  return delivered;
}

/**
 * Broadcast notification to all connected (handshaken) clients
 */
function broadcastToConnected(payload) {
  const framed = buildInvocation('Notification', [payload]);
  let delivered = 0;
  const dead = [];

  for (const ws of handshakenSockets) {
    if (ws.readyState !== 1) {
      dead.push(ws);
      continue;
    }
    if (sendFramed(ws, framed)) {
      delivered++;
    } else {
      dead.push(ws);
    }
  }

  for (const ws of dead) {
    unregisterConnection(ws);
  }

  return delivered;
}

/**
 * Public API: Broadcast notification to all connected clients
 */
export function broadcastNotification(notificationType, data) {
  if (notificationType === undefined || notificationType === null) {
    throw new Error('notificationType is required');
  }
  const payload = buildNotificationPayload(notificationType, data);
  const delivered = broadcastToConnected(payload);

  // Track stats
  deliveryStats.totalSent++;
  deliveryStats.totalDelivered += delivered;
  deliveryStats.totalFailed += (deliveryStats.totalSent - deliveryStats.totalDelivered);
  const typeKey = String(notificationType);
  const current = deliveryStats.byType.get(typeKey) || { sent: 0, delivered: 0 };
  current.sent++;
  current.delivered += delivered;
  deliveryStats.byType.set(typeKey, current);

  logger.info('BROADCAST', 'Notification broadcast', {
    notificationType: String(notificationType),
    delivered,
    totalLiveConnections: getTotalLiveConnections(),
  });

  return { delivered };
}

/**
 * Send notification to specific player
 */
export function notifyPlayer(playerId, notificationType, data) {
  if (!playerId || typeof playerId !== 'number') {
    throw new Error('playerId is required and must be a number');
  }
  if (notificationType === undefined || notificationType === null) {
    throw new Error('notificationType is required');
  }
  const payload = buildNotificationPayload(notificationType, data);
  const delivered = deliverToPlayer(playerId, payload);
  const queued = delivered === 0;

  if (queued) {
    deliveryStats.totalQueued++;
    logger.warn('BROADCAST', 'Notification queued (player offline)', {
      playerId,
      notificationType: String(notificationType),
    });
  }

  logger.debug('BROADCAST', 'Notification sent to player', {
    playerId,
    notificationType: String(notificationType),
    delivered,
    queued,
  });

  return { delivered, queued };
}

/**
 * Broadcast maintenance notification (type 25)
 */
export function broadcastMaintenance(startsInMinutes) {
  if (typeof startsInMinutes !== 'number' || startsInMinutes < 0) {
    throw new Error('startsInMinutes must be a non-negative number');
  }
  return broadcastNotification(25, { StartsInMinutes: startsInMinutes });
}

/**
 * Send maintenance notification to specific player
 */
export function notifyPlayerMaintenance(playerId, startsInMinutes) {
  if (typeof startsInMinutes !== 'number' || startsInMinutes < 0) {
    throw new Error('startsInMinutes must be a non-negative number');
  }
  return notifyPlayer(playerId, 25, { StartsInMinutes: startsInMinutes });
}

/**
 * Get delivery statistics
 */
export function getDeliveryStats() {
  return {
    totalSent: deliveryStats.totalSent,
    totalDelivered: deliveryStats.totalDelivered,
    totalFailed: deliveryStats.totalFailed,
    totalQueued: deliveryStats.totalQueued,
    byType: Object.fromEntries(deliveryStats.byType),
  };
}

/**
 * Inspect hub routing state (for debugging)
 */
export function inspectHub() {
  const connections = [];
  for (const [playerId, sockets] of playerConnections.entries()) {
    let live = 0;
    for (const ws of sockets) {
      if (ws.readyState === 1 && handshakenSockets.has(ws)) live++;
    }
    connections.push({
      playerId,
      totalConnections: sockets.size,
      liveConnections: live,
      handshaken: live,
    });
  }
  return {
    connections,
    totalPlayers: playerConnections.size,
    totalConnections: connections.reduce((sum, c) => sum + c.totalConnections, 0),
    liveConnections: connections.reduce((sum, c) => sum + c.liveConnections, 0),
  };
}

/**
 * Initialize WebSocket server on HTTP server
 */
export function initializeWebSocketServer(server, options = {}) {
  const path = options.path || '/hub/v1';
  const wss = new WebSocketServer({ server, path });

  wss.on('connection', (ws, req) => {
    const connectionId = crypto.randomUUID();
    logger.debug('WS', 'New WebSocket connection', { connectionId, path: req.url });

    ws.on('message', (message) => {
      const text = message.toString();
      const records = text.split('\u001e').filter(r => r.length > 0);

      for (const record of records) {
        try {
          const msg = JSON.parse(record);

          if (!handshakenSockets.has(ws)) {
            // First message should be handshake
            if (msg.type === 1 && msg.target === 'handshake') {
              // Handshake request: {"protocol":"json","version":1}
              // Respond with handshake success
              ws.send('{}' + '\u001e');
              handshakenSockets.add(ws);
              // Send OnConnect
              ws.send(buildInvocation('OnConnect', []));
              logger.debug('WS', 'Handshake completed', { connectionId: crypto.randomUUID() });
            }
          } else {
            // Handle client invocations (SubscribeTo, SubscribeToPlayers, etc.)
            handleClientInvocation(ws, msg);
          }
        } catch (err) {
          logger.warn('WS', 'Failed to parse message', { error: err.message });
        }
      }
    });

    ws.on('close', () => {
      unregisterConnection(ws);
      logger.debug('WS', 'WebSocket connection closed');
    });

    ws.on('error', (err) => {
      logger.warn('WS', 'WebSocket error', { error: err.message });
      unregisterConnection(ws);
      try { ws.close(); } catch (_) {}
    });
  });

  wss.on('error', (err) => {
    logger.error('WS', 'WebSocket server error', { error: err.message });
  });

  logger.startup(`WebSocket/SignalR server initialized at ${options.path || '/hub/v1'}`);
  return wss;
}

function handleClientInvocation(ws, msg) {
  if (msg.type !== 1) return; // Only handle invocations

  const playerId = socketPlayerId.get(ws);
  if (!playerId) return; // Not authenticated yet

  switch (msg.target) {
    case 'SubscribeTo':
    case 'UnsubscribeFrom': {
      const argument = msg.arguments?.[0];
      const channels = argument?.Channels ?? argument?.channels;
      if (Array.isArray(channels)) {
        const state = ws.deserializeAttachment?.() || {};
        const current = new Set(state.channels || []);
        for (const channel of channels) {
          if (msg.target === 'SubscribeTo') current.add(channel);
          else current.delete(channel);
        }
        state.channels = [...current];
        ws.serializeAttachment(state);
      }
      break;
    }
    case 'SubscribeToPlayers': {
      const playerIds = parsePlayerIds(msg.arguments);
      if (playerIds !== null) {
        subscribeToPlayers(ws, playerIds);
      }
      break;
    }
    case 'GetSubscriptions': {
      const playerIds = getSubscribedPlayers(socketPlayerId.get(ws) || 0);
      if (msg.invocationId) {
        ws.send(buildCompletion(msg.invocationId, playerIds));
      }
      break;
    }
    case 'Ping': // Type 6
      ws.send(JSON.stringify({ type: 6 }) + '\u001e');
      break;
    case 'Close': // Type 7
      ws.close(1000, 'Client requested close');
      break;
  }
}

function parsePlayerIds(args) {
  if (!args || args.length === 0) return [];
  const first = args[0];
  const candidate = (typeof first === 'object' && first !== null && !Array.isArray(first))
    ? first.playerIds
    : Array.isArray(first) ? first : args;
  if (!Array.isArray(candidate)) return null;
  const ids = candidate
    .map(v => (typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN))
    .filter(v => Number.isInteger(v));
  return ids.length === 0 && candidate.length > 0 ? null : ids;
}

function subscribeToPlayers(ws, playerIds) {
  const state = ws.deserializeAttachment?.() || {};
  state.channels = state.channels || [];
  for (const pid of playerIds) {
    if (!state.channels.includes(`player:${pid}`)) {
      state.channels.push(`player:${pid}`);
    }
  }
  ws.serializeAttachment(state);
}

function getSubscribedPlayers(connectionId) {
  // Implementation would query subscriptions table
  return [];
}

/**
 * Close all WebSocket connections and clear registry
 */
export function shutdown() {
  logger.info('BROADCAST', 'Shutting down broadcast system', {
    totalPlayers: playerConnections.size,
    totalConnections: getTotalLiveConnections(),
  });

  for (const ws of handshakenSockets) {
    try { ws.close(1001, 'Server shutting down'); } catch (_) {}
  }

  playerConnections.clear();
  handshakenSockets.clear();

  // Reset stats
  deliveryStats.totalSent = 0;
  deliveryStats.totalDelivered = 0;
  deliveryStats.totalFailed = 0;
  deliveryStats.totalQueued = 0;
  deliveryStats.byType.clear();
}

// Exported functions (non-exported functions)
export {
  buildNotificationPayload,
  buildInvocation,
  sendFramed,
  registerConnection,
  unregisterConnection,
};

export default {
  initializeWebSocketServer,
  broadcastNotification,
  notifyPlayer,
  broadcastMaintenance,
  notifyPlayerMaintenance,
  shutdown,
  getDeliveryStats,
  inspectHub,
  registerConnection,
  unregisterConnection,
  getConnectionCountForPlayer,
  getTotalLiveConnections,
  NOTIFICATION_TYPE_SERVER_MAINTENANCE,
  HUB_TARGET_NOTIFICATION,
  HUB_TARGET_ON_CONNECT,
  RS,
};
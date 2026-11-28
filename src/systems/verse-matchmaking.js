/**
 * RecVerse Matchmaking System
 * Complete matchmaking implementation compatible with February 2023 client
 */

import logger from '../utils/logger.js';
import { dbGet, dbRun, dbAll, isDbInitialized } from '../database/index.js';
import { photonManager } from './verse-photon.js';
import config from '../config.js';

// Matchmaking state
const matchmakingQueue = new Map(); // queueKey -> { players: [], createdAt, options }
const activeMatches = new Map(); // matchId -> matchState
const playerMatchmakingState = new Map(); // accountId -> { queueKey, matchId, joinedAt }

/**
 * Matchmaking configuration
 */
const MATCHMAKING_CONFIG = {
  maxWaitTime: 30000, // 30 seconds max wait
  minPlayers: 2,
  maxPlayers: 4,
  skillRange: 500, // MMR range for matching
  regionPreference: 'us', // Default region
  pingThreshold: 150, // Max ping in ms
};

/**
 * Queue key for matchmaking
 */
function getQueueKey(options) {
  return `${options.mode || 'public'}_${options.region || 'us'}_${options.minPlayers || 2}_${options.maxPlayers || 4}`;
}

/**
 * Add player to matchmaking queue
 */
export async function joinMatchmaking(accountId, options = {}) {
  if (!isDbInitialized()) {
    return { success: false, error: 'Database not initialized' };
  }

  // Check if player is already in queue or match
  const existingState = playerMatchmakingState.get(accountId);
  if (existingState) {
    return { success: false, error: 'Already in matchmaking queue or match' };
  }

  // Check if player is banned
  const account = await dbGet('SELECT * FROM accounts WHERE account_id = ?', [accountId]);
  if (!account) {
    return { success: false, error: 'Account not found' };
  }

  // Check for ban
  const ban = await dbGet(
    'SELECT * FROM bans WHERE account_id = ? AND (expires_at IS NULL OR expires_at > NOW())',
    [accountId]
  );
  if (ban) {
    return { success: false, error: 'Account is banned' };
  }

  // Create matchmaking options
  const matchOptions = {
    mode: options.mode || 'public',
    region: options.region || 'us',
    minPlayers: options.minPlayers || 2,
    maxPlayers: options.maxPlayers || 4,
    skillRating: options.skillRating || 1000,
    preferredMap: options.preferredMap,
    preferredMode: options.preferredMode,
    partyId: options.partyId,
    partyLeader: options.partyLeader || false,
  };

  const queueKey = getQueueKey(matchOptions);
  let queue = matchmakingQueue.get(queueKey);

  if (!queue) {
    queue = {
      players: [],
      createdAt: Date.now(),
      options: matchOptions,
    };
    matchmakingQueue.set(queueKey, queue);
  }

  // Add player to queue
  const playerEntry = {
    accountId,
    skillRating: matchOptions.skillRating || 1000,
    joinedAt: Date.now(),
    partyId: matchOptions.partyId,
    isPartyLeader: matchOptions.partyLeader,
  };

  queue.players.push(playerEntry);
  playerMatchmakingState.set(accountId, { queueKey, matchId: null, joinedAt: Date.now() });

  // Try to form match
  await tryFormMatch(queueKey);

  logger.info('MATCH', 'Player joined matchmaking queue', {
    accountId,
    queueKey,
    queueSize: matchmakingQueue.get(queueKey).players.length,
  });

  return { success: true, queueKey, estimatedWait: estimateWaitTime(queueKey) };
}

/**
 * Remove player from matchmaking queue
 */
export async function leaveMatchmaking(accountId) {
  const state = playerMatchmakingState.get(accountId);
  if (!state) {
    return { success: false, error: 'Not in matchmaking queue' };
  }

  const queue = matchmakingQueue.get(state.queueKey);
  if (queue) {
    queue.players = queue.players.filter(p => p.accountId !== accountId);
    if (queue.players.length === 0) {
      matchmakingQueue.delete(state.queueKey);
    }
  }

  playerMatchmakingState.delete(accountId);

  logger.info('MATCH', 'Player left matchmaking queue', { accountId });
  return { success: true };
}

/**
 * Try to form a match from queue
 */
async function tryFormMatch(queueKey) {
  const queue = matchmakingQueue.get(queueKey);
  if (!queue || queue.players.length < 2) return;

  // Sort by skill rating for better matching
  queue.players.sort((a, b) => Math.abs(a.skillRating - queue.players[0].skillRating) - 
                            Math.abs(b.skillRating - queue.players[0].skillRating));

  // Try to form groups of maxPlayers
  const maxPlayers = queue.options.maxPlayers || 4;
  const minPlayers = queue.options.minPlayers || 2;

  while (queue.players.length >= minPlayers) {
    const matchPlayers = queue.players.splice(0, Math.min(maxPlayers, queue.players.length));
    
    if (matchPlayers.length < 2) {
      // Put back if not enough players
      queue.players.unshift(...matchPlayers);
      break;
    }

    // Create match
    const matchId = `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const match = {
      id: matchId,
      players: matchPlayers.map(p => ({
        accountId: p.accountId,
        skillRating: p.skillRating,
        joinedAt: p.joinedAt,
      })),
      status: 'forming',
      createdAt: Date.now(),
      region: queue.options.region,
      mode: queue.options.mode,
      serverId: null,
      photonGameId: null,
    };

    // Create Photon game
    const photonGameId = `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Store match
    activeMatches.set(matchId, {
      ...match,
      photonGameId: photonGameId,
      status: 'creating_server',
      createdAt: Date.now(),
    });

    // Update player states
    for (const player of matchPlayers) {
      playerMatchmakingState.set(player.accountId, { queueKey: null, matchId, joinedAt: Date.now() });
    }

    // Remove from queue
    queue.players = queue.players.filter(p => !matchPlayers.some(m => m.accountId === p.accountId));
    if (queue.players.length === 0) {
      matchmakingQueue.delete(queueKey);
    }

    // Assign to Photon game server (in real implementation, this would coordinate with Photon)
    setTimeout(() => {
      finalizeMatch(match.id);
    }, 1000);

    logger.info('MATCH', 'Match formed', {
      matchId,
      playerCount: matchPlayers.length,
      queueKey,
    });
  }
}

/**
 * Finalize match and notify players
 */
async function finalizeMatch(matchId) {
  const match = activeMatches.get(matchId);
  if (!match) return;

  match.status = 'ready';
  match.serverId = 'photon-us-1'; // In production, this would be assigned by Photon
  match.photonGameId = `photon_${match.id}`;

  // Notify all players (in real implementation, send WebSocket notification)
  logger.info('MATCH', 'Match ready', { matchId, playerCount: match.players.length });

  // Update player states
  for (const player of match.players) {
    const state = playerMatchmakingState.get(player.accountId);
    if (state && state.matchId === match.id) {
      state.status = 'matched';
      state.serverId = 'photon-us-1';
      state.photonGameId = match.photonGameId;
    }
  }

  logger.info('MATCH', 'Match ready', { matchId, playerCount: match.players.length });
}

/**
 * Get matchmaking status for a player
 */
export function getMatchmakingStatus(accountId) {
  const state = playerMatchmakingState.get(accountId);
  if (!state) return { inQueue: false };

  if (state.matchId) {
    const match = activeMatches.get(state.matchId);
    return {
      inQueue: false,
      matched: true,
      matchId: state.matchId,
      status: match?.status || 'unknown',
      serverId: match?.serverId,
      photonGameId: match?.photonGameId,
    };
  }

  const queue = matchmakingQueue.get(state.queueKey);
  return {
    inQueue: true,
    queueKey: state.queueKey,
    queuePosition: getQueuePosition(accountId, state.queueKey),
    estimatedWait: estimateWaitTime(state.queueKey),
    joinedAt: state.joinedAt,
  };
}

/**
 * Get player's position in queue
 */
function getQueuePosition(accountId, queueKey) {
  const queue = matchmakingQueue.get(queueKey);
  if (!queue) return -1;
  const index = queue.players.findIndex(p => p.accountId === accountId);
  return index >= 0 ? index + 1 : -1;
}

/**
 * Estimate wait time for queue
 */
function estimateWaitTime(queueKey) {
  const queue = matchmakingQueue.get(queueKey);
  if (!queue || queue.players.length < 2) return -1;
  
  // Simple estimation based on queue size and average match time
  const avgMatchTime = 30000; // 30 seconds average
  const playersAhead = queue.players.length;
  const matchesAhead = Math.ceil(playersAhead / 4);
  return matchesAhead * avgMatchTime;
}

/**
 * Cancel matchmaking for player
 */
export async function cancelMatchmaking(accountId) {
  const state = playerMatchmakingState.get(accountId);
  if (!state) return { success: false, error: 'Not in matchmaking' };

  if (state.matchId) {
    // In a match, can't cancel
    return { success: false, error: 'Already in a match' };
  }

  return leaveMatchmaking(accountId);
}

/**
 * Get active matches (for admin)
 */
export function getActiveMatches() {
  const matches = [];
  for (const [matchId, match] of activeMatches.entries()) {
    matches.push({
      id: match.id,
      status: match.status,
      playerCount: match.players.length,
      region: match.region,
      mode: match.mode,
      createdAt: match.createdAt,
      serverId: match.serverId,
      photonGameId: match.photonGameId,
    });
  }
  return matches;
}

/**
 * Get match details
 */
export function getMatchDetails(matchId) {
  return activeMatches.get(matchId) || null;
}

/**
 * Force end a match (admin)
 */
export async function forceEndMatch(matchId) {
  const match = activeMatches.get(matchId);
  if (!match) return { success: false, error: 'Match not found' };

  // Notify players
  // Clean up
  activeMatches.delete(matchId);
  
  return { success: true };
}

/**
 * Get matchmaking queue stats
 */
export function getQueueStats() {
  const stats = {
    totalQueued: 0,
    activeMatches: activeMatches.size,
    queues: [],
  };

  for (const [queueKey, queue] of matchmakingQueue.entries()) {
    stats.totalQueued += queue.players.length;
    stats.queues.push({
      queueKey,
      playersWaiting: queue.players.length,
      options: queue.options,
      estimatedWait: estimateWaitTime(queueKey),
    });
  }

  return stats;
}

export default {
  joinMatchmaking,
  leaveMatchmaking,
  cancelMatchmaking,
  getMatchmakingStatus,
  getActiveMatches,
  getMatchDetails,
  forceEndMatch,
  getQueueStats,
};
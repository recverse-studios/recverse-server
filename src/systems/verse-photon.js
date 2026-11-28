/**
 * RecVerse Photon System
 * Photon networking integration for Rec Room
 * Handles Photon authentication, room creation, matchmaking, and real-time sync
 */

import logger from '../utils/logger.js';
import { dbGet, dbRun, dbAll, isDbInitialized } from '../database/index.js';
import config from '../config.js';

// Photon protocol constants
const PHOTON_OPERATIONS = {
  AUTHENTICATE: 230,
  JOIN: 255,
  CREATE_GAME: 254,
  LEAVE: 253,
  GET_PROPERTIES: 251,
  SET_PROPERTIES: 252,
  RAISE_EVENT: 250,
  CHANGE_GROUPS: 248,
};

// Photon error codes
const PHOTON_ERRORS = {
  OK: 0,
  INVALID_OPERATION: -1,
  INVALID_PARAMETER: -2,
  NOT_FOUND: -3,
  ALREADY_EXISTS: -4,
  AUTHENTICATION_FAILED: -5,
  INVALID_REGION: -6,
  GAME_CLOSED: -7,
  GAME_FULL: -8,
  PLUGIN_ERROR: -7,
  PLUGIN_REPORTED_ERROR: -8,
};

// Photon event codes
const PHOTON_EVENTS = {
  GAME_CREATED: 200,
  GAME_CLOSED: 201,
  PLAYER_JOINED: 202,
  PLAYER_LEFT: 203,
  PROPERTIES_CHANGED: 204,
  PLAYER_PROPERTIES_CHANGED: 205,
  MASTER_CLIENT_CHANGED: 206,
  CUSTOM_EVENT: 210,
};

// Photon operation parameters
const PHOTON_PARAMS = {
  OPERATION_CODE: 255,
  REQUEST_ID: 254,
  GAME_ID: 253,
  ACTOR_NR: 252,
  TARGET_ACTOR_NR: 251,
  ACTOR_LIST: 250,
  ACTOR_PROPERTIES: 249,
  GAME_PROPERTIES: 248,
  PLAYER_PROPERTIES: 247,
  RECEIVER_GROUP: 246,
  CACHE: 247,
  DATA: 245,
  EVENT_CODE: 244,
  INTEREST_GROUPS: 239,
  APP_VERSION: 220,
  USER_ID: 225,
  AUTH_TOKEN: 221,
  REGION: 210,
  LOBBY_ID: 213,
  LOBBY_NAME: 211,
  LOBBY_TYPE: 212,
  PLAYER_TTL: 235,
  EMPTY_ROOM_TTL: 236,
  IS_PERSISTENT: 237,
  CHECK_USER_ON_JOIN: 238,
  DELETE_CACHE_ON_LEAVE: 239,
  SUPPRESS_ROOM_EVENTS: 240,
  PLUGINS: 204,
  PLUGIN_NAME: 205,
  PLUGIN_VERSION: 206,
  EXPECTED_USERS: 238,
  UNIQUE_USER_ID: 239,
  NICKNAME: 230,
  ROOM_NAME: 227,
  ROOM_OPTIONS: 215,
  PLAYER_COUNT: 228,
  MASTER_CLIENT_ID: 229,
};

// PhotonPeer class
class PhotonPeer {
  constructor(ws, peerId) {
    this.ws = ws;
    this.peerId = peerId;
    this.accountId = null;
    this.authenticated = false;
    this.gameId = null;
    this.actorNr = 0;
    this.joinedGameId = null;
    this.interestGroups = new Set([0]);
    this.properties = {};
    this.pendingRequests = new Map();
    this.requestIdCounter = 0;
  }

  sendOperation(operationCode, parameters) {
    if (this.ws.readyState !== 1) return false;
    try {
      const payload = JSON.stringify({ op: operationCode, params: parameters });
      this.ws.send(payload);
      return true;
    } catch (err) {
      logger.warn('PHOTON', 'Failed to send operation', { peerId: this.peerId, error: err.message });
      return false;
    }
  }

  sendEvent(eventCode, data, options = {}) {
    if (this.ws.readyState !== 1) return false;
    try {
      const payload = JSON.stringify({
        ev: true,
        eventCode,
        data,
        options,
      });
      this.ws.send(payload);
      return true;
    } catch (err) {
      logger.warn('PHOTON', 'Failed to send event', { peerId: this.peerId, error: err.message });
      return false;
    }
  }

  sendOperationResponse(requestId, errorCode, debugMsg, parameters = {}) {
    if (this.ws.readyState !== 1) return false;
    try {
      const payload = JSON.stringify({
        op: 'response',
        requestId,
        errorCode,
        debugMsg,
        params: parameters,
      });
      this.ws.send(payload);
      return true;
    } catch (err) {
      logger.warn('PHOTON', 'Failed to send response', { peerId: this.peerId, error: err.message });
      return false;
    }
  }

  sendOperationError(requestId, errorCode, debugMsg) {
    return this.sendOperationResponse(requestId, errorCode, debugMsg);
  }
}

// PhotonGame class
class PhotonGame {
  constructor(gameId, creatorPeerId, options = {}) {
    this.gameId = gameId;
    this.creatorPeerId = creatorPeerId;
    this.actors = new Map(); // actorNr -> { peerId, accountId, properties }
    this.properties = {};
    this.eventCache = [];
    this.isOpen = true;
    this.isVisible = true;
    this.maxPlayers = options.maxPlayers || 10;
    this.playerTtl = options.playerTtl || -1;
    this.emptyRoomTtl = options.emptyRoomTtl || 0;
    this.createdAt = Date.now();
    this.nextActorNr = 1;
  }

  addPlayer(peerId, accountId) {
    if (this.actors.size >= this.maxPlayers) {
      return { success: false, error: 'Game full' };
    }

    const actorNr = this.nextActorNr++;
    this.actors.set(actorNr, { peerId, accountId, properties: {} });
    return { success: true, actorNr };
  }

  removePlayer(actorNr) {
    const player = this.actors.get(actorNr);
    if (player) {
      this.actors.delete(actorNr);
      return true;
    }
    return false;
  }

  getPlayerCount() {
    return this.actors.size;
  }

  setProperty(key, value) {
    this.properties[key] = value;
  }

  getProperty(key) {
    return this.properties[key];
  }

  toJson() {
    return {
      gameId: this.gameId,
      isOpen: this.isOpen,
      isVisible: this.isVisible,
      maxPlayers: this.maxPlayers,
      playerCount: this.actors.size,
      properties: this.properties,
      actors: Array.from(this.actors.entries()).map(([actorNr, player]) => ({
        actorNr,
        accountId: player.accountId,
        properties: player.properties,
      })),
    };
  }
}

// PhotonManager
class PhotonManager {
  constructor() {
    this.games = new Map(); // gameId -> PhotonGame
    this.peers = new Map(); // peerId -> PhotonPeer
    this.accountToPeer = new Map(); // accountId -> peerId
    this.gameIdCounter = 0;
    this.peerIdCounter = 0;
  }

  createPeer(ws) {
    const peerId = ++this.peerIdCounter;
    const peer = new PhotonPeer(ws, peerId);
    this.peers.set(peerId, peer);
    return peer;
  }

  removePeer(peerId) {
    const peer = this.peers.get(peerId);
    if (peer) {
      if (peer.accountId) {
        this.accountToPeer.delete(peer.accountId);
      }
      if (peer.gameId) {
        this.leaveGame(peerId);
      }
      this.peers.delete(peerId);
    }
  }

  createGame(creatorPeerId, options = {}) {
    const gameId = ++this.gameIdCounter;
    const game = new PhotonGame(gameId, creatorPeerId, options);
    this.games.set(gameId, game);
    return { gameId, game };
  }

  joinGame(peerId, gameId) {
    const peer = this.peers.get(peerId);
    const game = this.games.get(gameId);

    if (!peer) return { success: false, error: 'Peer not found' };
    if (!game) return { success: false, error: 'Game not found' };
    if (!game.isOpen) return { success: false, error: 'Game closed' };

    const result = game.addPlayer(peerId, peer.accountId);
    if (!result.success) return result;

    peer.gameId = gameId;
    peer.actorNr = result.actorNr;
    peer.joinedGameId = gameId;

    // Notify others
    this.broadcastToGame(gameId, PHOTON_EVENTS.PLAYER_JOINED, {
      actorNr: result.actorNr,
      accountId: peer.accountId,
    }, { excludeActor: result.actorNr });

    return {
      success: true,
      gameId,
      actorNr: result.actorNr,
      gameState: game.toJson(),
    };
  }

  leaveGame(peerId) {
    const peer = this.peers.get(peerId);
    if (!peer || !peer.gameId) return false;

    const game = this.games.get(peer.gameId);
    if (game) {
      game.removePlayer(peer.actorNr);

      if (game.getPlayerCount() === 0) {
        // Schedule game cleanup
        setTimeout(() => {
          const g = this.games.get(peer.gameId);
          if (g && g.getPlayerCount() === 0) {
            this.games.delete(peer.gameId);
          }
        }, 300000); // 5 minutes
      }

    }
    peer.gameId = null;
    peer.actorNr = 0;
    peer.joinedGameId = null;
    return true;
  }

  broadcastToGame(gameId, eventCode, data, options = {}) {
    const game = this.games.get(gameId);
    if (!game) return;

    for (const [actorNr, player] of game.actors) {
      if (options.excludeActor && options.excludeActor === actorNr) continue;
      const peerId = this.accountToPeer.get(player.accountId);
      if (peerId) {
        const peer = this.peers.get(peerId);
        if (peer && peer.ws.readyState === 1) {
          peer.sendEvent(eventCode, data, options);
        }
      }
    }

    if (options.cache) {
      game.eventCache.push({ eventCode, data, options });
    }
  }

  setPlayerProperties(peerId, actorNr, properties) {
    const peer = this.peers.get(peerId);
    if (!peer || !peer.gameId) return false;

    const game = this.games.get(peer.gameId);
    if (!game) return false;

    const player = game.actors.get(actorNr);
    if (!player) return false;

    player.properties = { ...player.properties, ...properties };

    this.broadcastToGame(game.gameId, PHOTON_EVENTS.PLAYER_PROPERTIES_CHANGED, {
      actorNr,
      properties,
    }, { excludeActor: actorNr });

    return true;
  }

  handleAuthenticate(peerId, parameters, requestId) {
    const peer = this.peers.get(peerId);
    if (!peer) return { success: false, error: 'Peer not found' };

    const authToken = parameters[PHOTON_PARAMS.AUTH_TOKEN];
    const userId = parameters[PHOTON_PARAMS.USER_ID];

    if (!authToken || !userId) {
      return { success: false, error: 'Invalid auth parameters' };
    }

    // Validate token - simplified
    peer.accountId = userId;
    peer.authenticated = true;
    this.accountToPeer.set(userId, peerId);

    return {
      success: true,
      userId,
      secret: 'dummy-secret',
    };
  }

  handleCreateGame(peerId, parameters, requestId) {
    const peer = this.peers.get(peerId);
    if (!peer || !peer.authenticated) {
      return { success: false, error: 'Not authenticated' };
    }

    const options = {
      maxPlayers: parameters[PHOTON_PARAMS.MAX_PLAYERS] || 10,
      isOpen: parameters[PHOTON_PARAMS.IS_OPEN] !== false,
      isVisible: parameters[PHOTON_PARAMS.IS_VISIBLE] !== false,
      playerTtl: parameters[PHOTON_PARAMS.PLAYER_TTL] || -1,
      emptyRoomTtl: parameters[PHOTON_PARAMS.EMPTY_ROOM_TTL] || 0,
    };

    const { gameId, game } = this.createGame(peerId, options);
    const joinResult = this.joinGame(peerId, gameId);

    if (!joinResult.success) {
      this.games.delete(gameId);
      return { success: false, error: joinResult.error };
    }

    return {
      success: true,
      gameId: joinResult.gameId,
      actorNr: joinResult.actorNr,
      gameState: joinResult.gameState,
    };
  }

  handleJoinGame(peerId, parameters, requestId) {
    const peer = this.peers.get(peerId);
    if (!peer || !peer.authenticated) {
      return { success: false, error: 'Not authenticated' };
    }

    const gameId = parameters[PHOTON_PARAMS.GAME_ID];
    if (!gameId) {
      return { success: false, error: 'Game ID required' };
    }

    return this.joinGame(peerId, gameId);
  }

  handleLeave(peerId, parameters, requestId) {
    this.leaveGame(peerId);
    return { success: true };
  }

  handleRaiseEvent(peerId, parameters, requestId) {
    const peer = this.peers.get(peerId);
    if (!peer || !peer.gameId) {
      return { success: false, error: 'Not in a game' };
    }

    const eventCode = parameters[PHOTON_PARAMS.EVENT_CODE];
    const data = parameters[PHOTON_PARAMS.DATA];
    const options = {
      cache: parameters[PHOTON_PARAMS.CACHE] || false,
      receivers: parameters[PHOTON_PARAMS.RECEIVER_GROUP] || 0,
      interestGroups: parameters[PHOTON_PARAMS.INTEREST_GROUPS] || [0],
    };

    this.broadcastToGame(peer.gameId, eventCode, data, options);

    return { success: true };
  }

  handleSetProperties(peerId, parameters, requestId) {
    const actorNr = parameters[PHOTON_PARAMS.ACTOR_NR];
    const properties = parameters[PHOTON_PARAMS.ACTOR_PROPERTIES];
    return this.setPlayerProperties(peerId, actorNr, properties);
  }

  handleGetProperties(peerId, parameters, requestId) {
    // Implementation
    return { success: true };
  }

  handleChangeGroups(peerId, parameters, requestId) {
    const peer = this.peers.get(peerId);
    if (!peer) return { success: false, error: 'Peer not found' };

    const addGroups = parameters[PHOTON_PARAMS.INTEREST_GROUPS] || [];
    const removeGroups = parameters[PHOTON_PARAMS.INTEREST_GROUPS] || [];

    for (const group of removeGroups) {
      peer.interestGroups.delete(group);
    }
    for (const group of addGroups) {
      peer.interestGroups.add(group);
    }

    return { success: true };
  }
}

export const photonManager = new PhotonManager();

export { PhotonPeer, PhotonGame, PHOTON_OPERATIONS, PHOTON_EVENTS, PHOTON_ERRORS, PHOTON_PARAMS };
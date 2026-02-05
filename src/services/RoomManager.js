const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');
const { GAME_STATUS } = require('../config/constants');
const GameLogic = require('./GameLogic');
const { getRandomWord } = require('../config/words');

class RoomManager {
  constructor() {
    // In-memory storage for demo purposes
    // In production, use Redis or similar for distributed state management
    this.rooms = new Map(); // roomId -> Room
  }

  /**
   * Create a new game room
   */
  async createRoom(creator, options = {}) {
    const roomId = this.generateRoomId();
    
    const room = {
      id: roomId,
      creatorId: creator.id,
      password: options.password ? await bcrypt.hash(options.password, 10) : null,
      players: [{
        id: creator.id,
        username: creator.username,
        socketId: null,
        isCreator: true
      }],
      gameState: null,
      status: GAME_STATUS.WAITING,
      createdAt: new Date(),
      maxPlayers: options.maxPlayers || 6,
      category: options.category || null,
      useCustomWord: options.useCustomWord || false
    };
    
    this.rooms.set(roomId, room);
    
    return room;
  }

  /**
   * Join an existing room
   */
  async joinRoom(roomId, player, password = null) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      throw new Error('Room not found');
    }
    
    if (room.status !== GAME_STATUS.WAITING) {
      throw new Error('Game already in progress');
    }
    
    if (room.players.length >= room.maxPlayers) {
      throw new Error('Room is full');
    }
    
    // Check if player already in room
    if (room.players.some(p => p.id === player.id)) {
      throw new Error('Already in this room');
    }
    
    // Verify password if room is protected
    if (room.password) {
      if (!password) {
        throw new Error('Room password required');
      }
      const isValid = await bcrypt.compare(password, room.password);
      if (!isValid) {
        throw new Error('Incorrect room password');
      }
    }
    
    room.players.push({
      id: player.id,
      username: player.username,
      socketId: null,
      isCreator: false
    });
    
    return room;
  }

  /**
   * Leave a room
   */
  leaveRoom(roomId, playerId) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      return null;
    }
    
    const playerIndex = room.players.findIndex(p => p.id === playerId);
    
    if (playerIndex === -1) {
      return null;
    }
    
    room.players.splice(playerIndex, 1);
    
    // Delete room if empty or creator left
    if (room.players.length === 0 || room.creatorId === playerId) {
      this.rooms.delete(roomId);
      return { roomDeleted: true };
    }
    
    // If game is active and player was in turn rotation, adjust turn index
    if (room.gameState && room.gameState.status === GAME_STATUS.ACTIVE) {
      if (playerIndex <= room.gameState.currentTurnIndex) {
        room.gameState.currentTurnIndex = Math.max(0, room.gameState.currentTurnIndex - 1);
      }
      
      // Update players in game state
      room.gameState.players = room.gameState.players.filter(p => p.id !== playerId);
      
      // End game if not enough players
      if (room.gameState.players.length < 2) {
        room.gameState.status = GAME_STATUS.ENDED;
        room.status = GAME_STATUS.ENDED;
      }
    }
    
    return { roomDeleted: false, room };
  }

  /**
   * Start a game in a room
   */
  startGame(roomId, word = null) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      throw new Error('Room not found');
    }
    
    if (room.status !== GAME_STATUS.WAITING) {
      throw new Error('Game already started');
    }
    
    if (room.players.length < 2) {
      throw new Error('Need at least 2 players to start');
    }
    
    // Determine word
    let gameWord;
    let wordMasterId = null;
    
    if (room.useCustomWord && word) {
      gameWord = word;
      // First player (creator) is word master
      wordMasterId = room.creatorId;
    } else {
      gameWord = getRandomWord(room.category);
    }
    
    // Initialize game state
    room.gameState = GameLogic.createGameState(gameWord, room.players, wordMasterId);
    room.status = GAME_STATUS.ACTIVE;
    
    return room;
  }

  /**
   * Process a guess in a room
   */
  makeGuess(roomId, playerId, letter) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      throw new Error('Room not found');
    }
    
    if (!room.gameState || room.gameState.status !== GAME_STATUS.ACTIVE) {
      throw new Error('No active game');
    }
    
    // Verify it's the player's turn
    const currentPlayer = GameLogic.getCurrentPlayer(room.gameState);
    if (currentPlayer.id !== playerId) {
      throw new Error('Not your turn');
    }
    
    // Process the guess
    const result = GameLogic.processGuess(room.gameState, letter);
    
    // Move to next turn if game not ended and guess was incorrect
    if (!result.gameEnded && !result.success) {
      GameLogic.nextTurn(room.gameState);
    }
    
    // Update room status if game ended
    if (result.gameEnded) {
      room.status = GAME_STATUS.ENDED;
    }
    
    return {
      room,
      guessResult: result
    };
  }

  /**
   * Get room by ID
   */
  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  /**
   * Get all rooms (for listing)
   */
  getAllRooms() {
    return Array.from(this.rooms.values()).map(room => ({
      id: room.id,
      playerCount: room.players.length,
      maxPlayers: room.maxPlayers,
      status: room.status,
      hasPassword: !!room.password,
      createdAt: room.createdAt
    }));
  }

  /**
   * Update player socket ID
   */
  updatePlayerSocket(roomId, playerId, socketId) {
    const room = this.rooms.get(roomId);
    if (room) {
      const player = room.players.find(p => p.id === playerId);
      if (player) {
        player.socketId = socketId;
      }
    }
  }

  /**
   * Generate unique room ID
   */
  generateRoomId() {
    // Generate short, readable room codes
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Exclude similar looking chars
    let roomId;
    
    do {
      roomId = '';
      for (let i = 0; i < 6; i++) {
        roomId += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    } while (this.rooms.has(roomId));
    
    return roomId;
  }

  /**
   * Clean up old rooms (could be run periodically)
   */
  cleanupRooms(maxAgeHours = 24) {
    const now = new Date();
    const maxAge = maxAgeHours * 60 * 60 * 1000;
    
    for (const [roomId, room] of this.rooms.entries()) {
      if (now - room.createdAt > maxAge) {
        this.rooms.delete(roomId);
      }
    }
  }
}

module.exports = new RoomManager();

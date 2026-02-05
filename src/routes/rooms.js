const express = require('express');
const RoomManager = require('../services/RoomManager');
const { authenticateToken } = require('../middleware/auth');
const { ValidationError } = require('../utils/validation');
const { getAllCategories } = require('../config/words');

const router = express.Router();

// All room routes require authentication
router.use(authenticateToken);

/**
 * POST /api/rooms
 * Create a new game room
 */
router.post('/', async (req, res) => {
  try {
    const { password, maxPlayers, category, useCustomWord } = req.body;
    
    const room = await RoomManager.createRoom(req.user, {
      password,
      maxPlayers,
      category,
      useCustomWord
    });
    
    res.status(201).json({
      success: true,
      message: 'Room created successfully',
      room: {
        id: room.id,
        creatorId: room.creatorId,
        hasPassword: !!room.password,
        players: room.players.map(p => ({ id: p.id, username: p.username })),
        status: room.status,
        maxPlayers: room.maxPlayers
      }
    });
  } catch (error) {
    const statusCode = error instanceof ValidationError ? 400 : 500;
    res.status(statusCode).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/rooms
 * List all available rooms
 */
router.get('/', (req, res) => {
  try {
    const rooms = RoomManager.getAllRooms();
    
    res.json({
      success: true,
      rooms
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/rooms/:roomId
 * Get room details
 */
router.get('/:roomId', (req, res) => {
  try {
    const { roomId } = req.params;
    const room = RoomManager.getRoom(roomId);
    
    if (!room) {
      return res.status(404).json({
        success: false,
        error: 'Room not found'
      });
    }
    
    res.json({
      success: true,
      room: {
        id: room.id,
        players: room.players.map(p => ({ id: p.id, username: p.username })),
        status: room.status,
        hasPassword: !!room.password,
        maxPlayers: room.maxPlayers,
        createdAt: room.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/rooms/:roomId/join
 * Join an existing room
 */
router.post('/:roomId/join', async (req, res) => {
  try {
    const { roomId } = req.params;
    const { password } = req.body;
    
    const room = await RoomManager.joinRoom(roomId, req.user, password);
    
    res.json({
      success: true,
      message: 'Joined room successfully',
      room: {
        id: room.id,
        players: room.players.map(p => ({ id: p.id, username: p.username })),
        status: room.status
      }
    });
  } catch (error) {
    const statusCode = error.message.includes('not found') ? 404 : 400;
    res.status(statusCode).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/rooms/:roomId/leave
 * Leave a room
 */
router.post('/:roomId/leave', (req, res) => {
  try {
    const { roomId } = req.params;
    
    const result = RoomManager.leaveRoom(roomId, req.user.userId);
    
    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Room not found or not in room'
      });
    }
    
    res.json({
      success: true,
      message: 'Left room successfully',
      roomDeleted: result.roomDeleted
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/categories
 * Get available word categories
 */
router.get('/meta/categories', (req, res) => {
  try {
    const categories = getAllCategories();
    
    res.json({
      success: true,
      categories
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;

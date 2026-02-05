const RoomManager = require('../services/RoomManager');
const GameLogic = require('../services/GameLogic');
const { SOCKET_EVENTS } = require('../config/constants');
const { ValidationError } = require('../utils/validation');

/**
 * Setup socket event handlers for game logic
 */
function setupGameHandlers(io, socket) {
  const user = socket.user;

  /**
   * Join a game room via WebSocket
   */
  socket.on(SOCKET_EVENTS.JOIN_ROOM, async (data) => {
    try {
      const { roomId, password } = data;
      
      if (!roomId) {
        throw new Error('Room ID required');
      }
      
      // Join room
      const room = await RoomManager.joinRoom(roomId, user, password);
      
      // Update socket mapping
      RoomManager.updatePlayerSocket(roomId, user.userId, socket.id);
      
      // Join socket room
      socket.join(roomId);
      socket.currentRoom = roomId;
      
      // Notify user they joined
      socket.emit(SOCKET_EVENTS.ROOM_JOINED, {
        success: true,
        room: {
          id: room.id,
          players: room.players.map(p => ({ id: p.id, username: p.username })),
          status: room.status
        }
      });
      
      // Notify other players
      socket.to(roomId).emit(SOCKET_EVENTS.PLAYER_JOINED, {
        player: {
          id: user.userId,
          username: user.username
        },
        playerCount: room.players.length
      });
      
    } catch (error) {
      socket.emit(SOCKET_EVENTS.ERROR, {
        message: error.message,
        event: SOCKET_EVENTS.JOIN_ROOM
      });
    }
  });

  /**
   * Start the game (creator only)
   */
  socket.on(SOCKET_EVENTS.START_GAME, (data) => {
    try {
      const { roomId, customWord } = data;
      
      if (!roomId) {
        throw new Error('Room ID required');
      }
      
      const room = RoomManager.getRoom(roomId);
      
      if (!room) {
        throw new Error('Room not found');
      }
      
      // Verify user is creator
      if (room.creatorId !== user.userId) {
        throw new Error('Only room creator can start the game');
      }
      
      // Start game
      RoomManager.startGame(roomId, customWord);
      
      // Get safe game state
      const safeState = GameLogic.getSafeGameState(room.gameState);
      
      // Broadcast game started to all players in room
      io.to(roomId).emit(SOCKET_EVENTS.GAME_STARTED, {
        message: 'Game started!',
        gameState: safeState,
        hangmanArt: GameLogic.getHangmanArt(0)
      });
      
    } catch (error) {
      socket.emit(SOCKET_EVENTS.ERROR, {
        message: error.message,
        event: SOCKET_EVENTS.START_GAME
      });
    }
  });

  /**
   * Submit a custom word (word master only)
   */
  socket.on(SOCKET_EVENTS.SUBMIT_WORD, (data) => {
    try {
      const { roomId, word } = data;
      
      if (!roomId || !word) {
        throw new Error('Room ID and word required');
      }
      
      const room = RoomManager.getRoom(roomId);
      
      if (!room) {
        throw new Error('Room not found');
      }
      
      // Verify user is creator
      if (room.creatorId !== user.userId) {
        throw new Error('Only room creator can submit word');
      }
      
      // Start game with custom word
      RoomManager.startGame(roomId, word);
      
      // Get safe game state
      const safeState = GameLogic.getSafeGameState(room.gameState);
      
      // Broadcast game started to all players
      io.to(roomId).emit(SOCKET_EVENTS.GAME_STARTED, {
        message: 'Game started with custom word!',
        gameState: safeState,
        hangmanArt: GameLogic.getHangmanArt(0)
      });
      
    } catch (error) {
      socket.emit(SOCKET_EVENTS.ERROR, {
        message: error.message,
        event: SOCKET_EVENTS.SUBMIT_WORD
      });
    }
  });

  /**
   * Make a guess
   */
  socket.on(SOCKET_EVENTS.MAKE_GUESS, (data) => {
    try {
      const { roomId, letter } = data;
      
      if (!roomId || !letter) {
        throw new Error('Room ID and letter required');
      }
      
      // Process guess
      const { room, guessResult } = RoomManager.makeGuess(roomId, user.userId, letter);
      
      // Get safe game state
      const safeState = GameLogic.getSafeGameState(room.gameState);
      
      // Broadcast game state update to all players
      io.to(roomId).emit(SOCKET_EVENTS.GAME_STATE_UPDATE, {
        gameState: safeState,
        lastGuess: {
          letter: guessResult.letter,
          success: guessResult.success,
          player: user.username
        },
        hangmanArt: GameLogic.getHangmanArt(room.gameState.incorrectGuesses)
      });
      
      // If game not ended, broadcast turn change
      if (!guessResult.gameEnded) {
        const currentPlayer = GameLogic.getCurrentPlayer(room.gameState);
        
        io.to(roomId).emit(SOCKET_EVENTS.TURN_CHANGED, {
          currentPlayer: {
            id: currentPlayer.id,
            username: currentPlayer.username
          },
          message: `It's ${currentPlayer.username}'s turn`
        });
      } else {
        // Game ended, broadcast result
        io.to(roomId).emit(SOCKET_EVENTS.GAME_ENDED, {
          result: guessResult.result,
          word: room.gameState.word,
          players: room.gameState.players,
          message: guessResult.result === 'win' 
            ? `Congratulations! The word was "${room.gameState.word}"` 
            : `Game Over! The word was "${room.gameState.word}"`,
          hangmanArt: GameLogic.getHangmanArt(room.gameState.incorrectGuesses)
        });
      }
      
    } catch (error) {
      socket.emit(SOCKET_EVENTS.ERROR, {
        message: error.message,
        event: SOCKET_EVENTS.MAKE_GUESS
      });
    }
  });

  /**
   * Handle disconnect
   */
  socket.on('disconnect', () => {
    if (socket.currentRoom) {
      const result = RoomManager.leaveRoom(socket.currentRoom, user.userId);
      
      if (result && !result.roomDeleted) {
        // Notify other players
        socket.to(socket.currentRoom).emit(SOCKET_EVENTS.PLAYER_LEFT, {
          player: {
            id: user.userId,
            username: user.username
          },
          playerCount: result.room.players.length
        });
      }
    }
  });
}

module.exports = { setupGameHandlers };

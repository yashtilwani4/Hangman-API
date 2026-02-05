module.exports = {
  MAX_INCORRECT_GUESSES: parseInt(process.env.MAX_INCORRECT_GUESSES) || 6,
  MIN_USERNAME_LENGTH: 3,
  MAX_USERNAME_LENGTH: 20,
  MIN_PASSWORD_LENGTH: 6,
  MIN_WORD_LENGTH: 3,
  MAX_WORD_LENGTH: 20,
  
  GAME_STATUS: {
    WAITING: 'waiting',
    ACTIVE: 'active',
    ENDED: 'ended'
  },
  
  GAME_RESULT: {
    WIN: 'win',
    LOSS: 'loss'
  },
  
  SOCKET_EVENTS: {
    // Client to Server
    JOIN_ROOM: 'join_room',
    START_GAME: 'start_game',
    MAKE_GUESS: 'make_guess',
    SUBMIT_WORD: 'submit_word',
    
    // Server to Client
    ROOM_JOINED: 'room_joined',
    PLAYER_JOINED: 'player_joined',
    PLAYER_LEFT: 'player_left',
    GAME_STARTED: 'game_started',
    GAME_STATE_UPDATE: 'game_state_update',
    TURN_CHANGED: 'turn_changed',
    GAME_ENDED: 'game_ended',
    ERROR: 'error'
  }
};

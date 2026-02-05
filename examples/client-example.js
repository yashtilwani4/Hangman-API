/**
 * Example client implementation for HangOut & Hangman
 * This demonstrates how to interact with the backend API and WebSocket
 * 
 * Prerequisites:
 * - npm install socket.io-client node-fetch
 * - Server running on http://localhost:3000
 */

const io = require('socket.io-client');
const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:3000';
let authToken = null;
let socket = null;

// ============================================================================
// REST API Functions
// ============================================================================

async function register(username, password) {
  const response = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error);
  }
  
  console.log('✅ Registered:', data.user.username);
  return data;
}

async function login(username, password) {
  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error);
  }
  
  authToken = data.token;
  console.log('✅ Logged in:', data.user.username);
  console.log('🔑 Token:', authToken);
  return data;
}

async function createRoom(options = {}) {
  const response = await fetch(`${BASE_URL}/api/rooms`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    },
    body: JSON.stringify(options)
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error);
  }
  
  console.log('✅ Room created:', data.room.id);
  return data.room;
}

async function listRooms() {
  const response = await fetch(`${BASE_URL}/api/rooms`, {
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error);
  }
  
  console.log('📋 Available rooms:', data.rooms.length);
  return data.rooms;
}

async function getRoomDetails(roomId) {
  const response = await fetch(`${BASE_URL}/api/rooms/${roomId}`, {
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error);
  }
  
  console.log('🏠 Room details:', data.room);
  return data.room;
}

// ============================================================================
// WebSocket Functions
// ============================================================================

function connectWebSocket() {
  return new Promise((resolve, reject) => {
    socket = io(BASE_URL, {
      auth: {
        token: authToken
      }
    });
    
    socket.on('connect', () => {
      console.log('🔌 WebSocket connected');
      resolve(socket);
    });
    
    socket.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error:', error.message);
      reject(error);
    });
    
    // Setup event listeners
    setupEventListeners();
  });
}

function setupEventListeners() {
  socket.on('room_joined', (data) => {
    console.log('✅ Joined room:', data.room.id);
    console.log('👥 Players:', data.room.players.map(p => p.username).join(', '));
  });
  
  socket.on('player_joined', (data) => {
    console.log('👤 Player joined:', data.player.username);
    console.log('👥 Total players:', data.playerCount);
  });
  
  socket.on('player_left', (data) => {
    console.log('👋 Player left:', data.player.username);
    console.log('👥 Remaining players:', data.playerCount);
  });
  
  socket.on('game_started', (data) => {
    console.log('\n🎮 GAME STARTED!');
    console.log('═'.repeat(50));
    console.log('Word:', data.gameState.hiddenWord);
    console.log('Current player:', data.gameState.currentPlayer.username);
    console.log('\n' + data.hangmanArt);
    console.log('═'.repeat(50));
  });
  
  socket.on('game_state_update', (data) => {
    console.log('\n📊 GAME UPDATE');
    console.log('─'.repeat(50));
    console.log('Last guess:', data.lastGuess.letter, 
                data.lastGuess.success ? '✅ Correct!' : '❌ Wrong!',
                'by', data.lastGuess.player);
    console.log('Word:', data.gameState.hiddenWord);
    console.log('Guessed:', data.gameState.guessedLetters.join(', '));
    console.log('Remaining guesses:', data.gameState.remainingGuesses);
    console.log('\n' + data.hangmanArt);
    console.log('─'.repeat(50));
  });
  
  socket.on('turn_changed', (data) => {
    console.log('\n🔄', data.message);
  });
  
  socket.on('game_ended', (data) => {
    console.log('\n🏁 GAME ENDED!');
    console.log('═'.repeat(50));
    console.log('Result:', data.result === 'win' ? '🎉 WIN!' : '💀 LOSS!');
    console.log('Word was:', data.word);
    console.log('\nFinal Scores:');
    data.players.forEach(p => {
      console.log(`  ${p.username}: ${p.score} points`);
    });
    console.log('\n' + data.hangmanArt);
    console.log('═'.repeat(50));
  });
  
  socket.on('error', (data) => {
    console.error('❌ Error:', data.message);
    console.error('   Event:', data.event);
  });
  
  socket.on('disconnect', () => {
    console.log('🔌 WebSocket disconnected');
  });
}

function joinRoom(roomId, password = null) {
  socket.emit('join_room', { roomId, password });
}

function startGame(roomId, customWord = null) {
  socket.emit('start_game', { roomId, customWord });
}

function makeGuess(roomId, letter) {
  socket.emit('make_guess', { roomId, letter: letter.toUpperCase() });
}

// ============================================================================
// Example Usage Scenarios
// ============================================================================

async function scenario1_CreateAndPlayGame() {
  console.log('\n🎯 SCENARIO 1: Create room and play game\n');
  
  try {
    // 1. Register and login
    await register('player1', 'password123');
    await login('player1', 'password123');
    
    // 2. Create room
    const room = await createRoom({
      maxPlayers: 4,
      category: 'animals'
    });
    
    // 3. Connect WebSocket
    await connectWebSocket();
    
    // 4. Join room
    joinRoom(room.id);
    
    // 5. Wait a bit for other players (in real scenario)
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // 6. Start game
    console.log('\n🚀 Starting game...');
    startGame(room.id);
    
    // 7. Make some guesses (simulate gameplay)
    await new Promise(resolve => setTimeout(resolve, 2000));
    console.log('\n💭 Making guess: E');
    makeGuess(room.id, 'E');
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    console.log('\n💭 Making guess: A');
    makeGuess(room.id, 'A');
    
    // Keep connection alive
    await new Promise(resolve => setTimeout(resolve, 5000));
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

async function scenario2_JoinExistingRoom() {
  console.log('\n🎯 SCENARIO 2: Join existing room\n');
  
  try {
    // 1. Register and login as second player
    await register('player2', 'password123');
    await login('player2', 'password123');
    
    // 2. List available rooms
    const rooms = await listRooms();
    
    if (rooms.length === 0) {
      console.log('⚠️  No rooms available');
      return;
    }
    
    // 3. Join first available room
    const roomId = rooms[0].id;
    console.log(`\n🚪 Joining room: ${roomId}`);
    
    // 4. Connect WebSocket
    await connectWebSocket();
    
    // 5. Join room
    joinRoom(roomId);
    
    // Keep connection alive
    await new Promise(resolve => setTimeout(resolve, 10000));
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

async function scenario3_CustomWordGame() {
  console.log('\n🎯 SCENARIO 3: Game with custom word\n');
  
  try {
    // 1. Register and login
    await register('wordmaster', 'password123');
    await login('wordmaster', 'password123');
    
    // 2. Create room with custom word option
    const room = await createRoom({
      maxPlayers: 4,
      useCustomWord: true
    });
    
    // 3. Connect WebSocket
    await connectWebSocket();
    
    // 4. Join room
    joinRoom(room.id);
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // 5. Submit custom word
    console.log('\n📝 Submitting custom word: JAVASCRIPT');
    socket.emit('submit_word', {
      roomId: room.id,
      word: 'JAVASCRIPT'
    });
    
    // Keep connection alive
    await new Promise(resolve => setTimeout(resolve, 5000));
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

async function scenario4_PasswordProtectedRoom() {
  console.log('\n🎯 SCENARIO 4: Password-protected room\n');
  
  try {
    // 1. Register and login
    await register('host', 'password123');
    await login('host', 'password123');
    
    // 2. Create password-protected room
    const room = await createRoom({
      password: 'secret123',
      maxPlayers: 4,
      category: 'technology'
    });
    
    console.log('🔒 Room is password-protected');
    
    // 3. Connect WebSocket
    await connectWebSocket();
    
    // 4. Join room with password
    joinRoom(room.id, 'secret123');
    
    // Keep connection alive
    await new Promise(resolve => setTimeout(resolve, 5000));
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// ============================================================================
// Run Examples
// ============================================================================

// Uncomment the scenario you want to run:

// scenario1_CreateAndPlayGame();
// scenario2_JoinExistingRoom();
// scenario3_CustomWordGame();
// scenario4_PasswordProtectedRoom();

// Or run this simple test:
async function quickTest() {
  try {
    console.log('🧪 Running quick test...\n');
    
    // Register and login
    await register('testuser', 'test123');
    await login('testuser', 'test123');
    
    // Create room
    const room = await createRoom({ category: 'animals' });
    
    // Connect WebSocket
    await connectWebSocket();
    
    // Join and start game
    joinRoom(room.id);
    
    setTimeout(() => {
      startGame(room.id);
    }, 1000);
    
    // Make some guesses
    setTimeout(() => makeGuess(room.id, 'E'), 3000);
    setTimeout(() => makeGuess(room.id, 'A'), 4000);
    setTimeout(() => makeGuess(room.id, 'I'), 5000);
    setTimeout(() => makeGuess(room.id, 'O'), 6000);
    setTimeout(() => makeGuess(room.id, 'U'), 7000);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run quick test
quickTest();

// Export functions for use in other modules
module.exports = {
  register,
  login,
  createRoom,
  listRooms,
  getRoomDetails,
  connectWebSocket,
  joinRoom,
  startGame,
  makeGuess
};

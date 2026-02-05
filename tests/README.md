# Test Suite Documentation

This directory contains the test suite structure for the HangOut & Hangman backend. While full test implementation is beyond the scope of this interview assignment, this document outlines the comprehensive testing strategy.

## Test Structure

```
tests/
├── unit/
│   ├── services/
│   │   ├── AuthService.test.js
│   │   ├── GameLogic.test.js
│   │   └── RoomManager.test.js
│   ├── utils/
│   │   └── validation.test.js
│   └── config/
│       └── words.test.js
├── integration/
│   ├── auth.test.js
│   ├── rooms.test.js
│   └── game-flow.test.js
├── e2e/
│   ├── complete-game.test.js
│   └── multiplayer.test.js
└── load/
    └── concurrent-games.test.js
```

## Testing Framework

Recommended stack:
- **Jest**: Test runner and assertion library
- **Supertest**: HTTP endpoint testing
- **Socket.IO Client**: WebSocket testing
- **Artillery**: Load testing

### Installation

```bash
npm install --save-dev jest supertest socket.io-client
npm install --save-dev @types/jest @types/supertest
```

### Configuration (jest.config.js)

```javascript
module.exports = {
  testEnvironment: 'node',
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js'
  ],
  testMatch: [
    '**/tests/**/*.test.js'
  ],
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js']
};
```

## Unit Tests

### AuthService Tests

```javascript
// tests/unit/services/AuthService.test.js
describe('AuthService', () => {
  describe('register', () => {
    it('should register a new user with hashed password', async () => {
      const user = await AuthService.register('testuser', 'password123');
      expect(user).toHaveProperty('id');
      expect(user).toHaveProperty('username', 'testuser');
      expect(user).not.toHaveProperty('password');
    });

    it('should reject duplicate usernames', async () => {
      await AuthService.register('duplicate', 'pass123');
      await expect(
        AuthService.register('duplicate', 'pass456')
      ).rejects.toThrow('Username already exists');
    });

    it('should reject invalid usernames', async () => {
      await expect(
        AuthService.register('ab', 'pass123')
      ).rejects.toThrow('Username must be at least');
    });

    it('should reject weak passwords', async () => {
      await expect(
        AuthService.register('testuser', '123')
      ).rejects.toThrow('Password must be at least');
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await AuthService.register('logintest', 'password123');
    });

    it('should login with correct credentials', async () => {
      const result = await AuthService.login('logintest', 'password123');
      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('user');
    });

    it('should reject incorrect password', async () => {
      await expect(
        AuthService.login('logintest', 'wrongpass')
      ).rejects.toThrow('Invalid username or password');
    });

    it('should reject non-existent user', async () => {
      await expect(
        AuthService.login('nonexistent', 'password123')
      ).rejects.toThrow('Invalid username or password');
    });
  });

  describe('validateSession', () => {
    it('should validate valid token', async () => {
      const { token } = await AuthService.login('logintest', 'password123');
      const session = AuthService.validateSession(token);
      expect(session).toHaveProperty('userId');
      expect(session).toHaveProperty('username');
    });

    it('should reject invalid token', () => {
      expect(() => {
        AuthService.validateSession('invalid-token');
      }).toThrow('Invalid or expired session');
    });
  });
});
```

### GameLogic Tests

```javascript
// tests/unit/services/GameLogic.test.js
describe('GameLogic', () => {
  describe('createGameState', () => {
    it('should initialize game state correctly', () => {
      const players = [
        { id: '1', username: 'player1' },
        { id: '2', username: 'player2' }
      ];
      const state = GameLogic.createGameState('ELEPHANT', players);
      
      expect(state.word).toBe('ELEPHANT');
      expect(state.hiddenWord).toEqual(['_', '_', '_', '_', '_', '_', '_', '_']);
      expect(state.guessedLetters.size).toBe(0);
      expect(state.incorrectGuesses).toBe(0);
      expect(state.status).toBe('active');
    });
  });

  describe('processGuess', () => {
    let gameState;

    beforeEach(() => {
      const players = [
        { id: '1', username: 'player1' },
        { id: '2', username: 'player2' }
      ];
      gameState = GameLogic.createGameState('CAT', players);
    });

    it('should reveal correct letter', () => {
      const result = GameLogic.processGuess(gameState, 'C');
      expect(result.success).toBe(true);
      expect(gameState.hiddenWord[0]).toBe('C');
      expect(gameState.incorrectGuesses).toBe(0);
    });

    it('should increment incorrect guesses for wrong letter', () => {
      const result = GameLogic.processGuess(gameState, 'X');
      expect(result.success).toBe(false);
      expect(gameState.incorrectGuesses).toBe(1);
    });

    it('should detect win condition', () => {
      GameLogic.processGuess(gameState, 'C');
      GameLogic.processGuess(gameState, 'A');
      const result = GameLogic.processGuess(gameState, 'T');
      
      expect(result.gameEnded).toBe(true);
      expect(result.result).toBe('win');
      expect(gameState.status).toBe('ended');
    });

    it('should detect loss condition', () => {
      const wrongLetters = ['X', 'Y', 'Z', 'Q', 'W', 'R'];
      let result;
      
      wrongLetters.forEach(letter => {
        result = GameLogic.processGuess(gameState, letter);
      });
      
      expect(result.gameEnded).toBe(true);
      expect(result.result).toBe('loss');
    });

    it('should reject duplicate guesses', () => {
      GameLogic.processGuess(gameState, 'C');
      expect(() => {
        GameLogic.processGuess(gameState, 'C');
      }).toThrow('Letter already guessed');
    });
  });

  describe('nextTurn', () => {
    it('should rotate to next player', () => {
      const players = [
        { id: '1', username: 'player1' },
        { id: '2', username: 'player2' },
        { id: '3', username: 'player3' }
      ];
      const state = GameLogic.createGameState('WORD', players);
      
      expect(state.currentTurnIndex).toBe(0);
      GameLogic.nextTurn(state);
      expect(state.currentTurnIndex).toBe(1);
      GameLogic.nextTurn(state);
      expect(state.currentTurnIndex).toBe(2);
      GameLogic.nextTurn(state);
      expect(state.currentTurnIndex).toBe(0); // Wrap around
    });
  });
});
```

### Validation Tests

```javascript
// tests/unit/utils/validation.test.js
describe('Validation', () => {
  describe('validateUsername', () => {
    it('should accept valid usernames', () => {
      expect(validateUsername('user123')).toBe('user123');
      expect(validateUsername('test_user')).toBe('test_user');
    });

    it('should reject short usernames', () => {
      expect(() => validateUsername('ab')).toThrow();
    });

    it('should reject long usernames', () => {
      expect(() => validateUsername('a'.repeat(21))).toThrow();
    });

    it('should reject special characters', () => {
      expect(() => validateUsername('user@123')).toThrow();
    });
  });

  describe('validateGuess', () => {
    it('should accept single letters', () => {
      expect(validateGuess('A')).toBe('A');
      expect(validateGuess('z')).toBe('Z');
    });

    it('should reject multiple letters', () => {
      expect(() => validateGuess('AB')).toThrow();
    });

    it('should reject numbers', () => {
      expect(() => validateGuess('1')).toThrow();
    });
  });
});
```

## Integration Tests

### Authentication Flow

```javascript
// tests/integration/auth.test.js
const request = require('supertest');
const { app } = require('../../src/server');

describe('Authentication API', () => {
  describe('POST /api/auth/register', () => {
    it('should register and return user', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ username: 'newuser', password: 'pass123' })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.user.username).toBe('newuser');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ username: 'testuser', password: 'pass123' });
    });

    it('should login and return token', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ username: 'testuser', password: 'pass123' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
    });
  });
});
```

### Room Management

```javascript
// tests/integration/rooms.test.js
describe('Room API', () => {
  let authToken;

  beforeEach(async () => {
    // Register and login
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'roomtest', password: 'pass123' });
    
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ username: 'roomtest', password: 'pass123' });
    
    authToken = loginRes.body.token;
  });

  describe('POST /api/rooms', () => {
    it('should create room with authentication', async () => {
      const response = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ maxPlayers: 4, category: 'animals' })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.room.id).toBeDefined();
    });

    it('should reject without authentication', async () => {
      await request(app)
        .post('/api/rooms')
        .send({ maxPlayers: 4 })
        .expect(401);
    });
  });
});
```

## End-to-End Tests

```javascript
// tests/e2e/complete-game.test.js
const io = require('socket.io-client');

describe('Complete Game Flow', () => {
  let player1Socket, player2Socket;
  let player1Token, player2Token;
  let roomId;

  beforeAll(async () => {
    // Setup two players
    // Register, login, get tokens
    // Create room
    // Connect WebSockets
  });

  afterAll(() => {
    player1Socket.disconnect();
    player2Socket.disconnect();
  });

  it('should play a complete game', (done) => {
    // Player 1 creates and joins room
    // Player 2 joins room
    // Player 1 starts game
    // Players take turns guessing
    // Game ends with win/loss
    // Verify final state
    done();
  });
});
```

## Load Tests

```javascript
// tests/load/concurrent-games.test.js
describe('Load Testing', () => {
  it('should handle 100 concurrent rooms', async () => {
    const rooms = [];
    
    for (let i = 0; i < 100; i++) {
      const room = await createRoom();
      rooms.push(room);
    }
    
    expect(rooms.length).toBe(100);
    // Verify all rooms are functional
  });

  it('should handle 1000 concurrent connections', async () => {
    const sockets = [];
    
    for (let i = 0; i < 1000; i++) {
      const socket = await connectSocket();
      sockets.push(socket);
    }
    
    expect(sockets.length).toBe(1000);
    // Verify all connections are active
  });
});
```

## Running Tests

### All Tests
```bash
npm test
```

### Unit Tests Only
```bash
npm test -- tests/unit
```

### Integration Tests Only
```bash
npm test -- tests/integration
```

### With Coverage
```bash
npm test -- --coverage
```

### Watch Mode
```bash
npm test -- --watch
```

## Coverage Goals

- **Unit Tests**: 90%+ coverage
- **Integration Tests**: All API endpoints
- **E2E Tests**: Critical user flows
- **Load Tests**: Performance benchmarks

## Continuous Integration

### GitHub Actions Example

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '16'
      
      - run: npm install
      - run: npm test -- --coverage
      
      - name: Upload coverage
        uses: codecov/codecov-action@v2
```

## Test Data Management

### Fixtures
```javascript
// tests/fixtures/users.js
module.exports = {
  validUser: {
    username: 'testuser',
    password: 'password123'
  },
  invalidUser: {
    username: 'ab',
    password: '123'
  }
};
```

### Factories
```javascript
// tests/factories/room.js
function createTestRoom(overrides = {}) {
  return {
    maxPlayers: 4,
    category: 'animals',
    ...overrides
  };
}
```

## Best Practices

1. **Isolation**: Each test should be independent
2. **Cleanup**: Reset state between tests
3. **Descriptive**: Clear test names and assertions
4. **Fast**: Unit tests should run in milliseconds
5. **Reliable**: No flaky tests
6. **Maintainable**: DRY principle, use helpers

## Mocking

```javascript
// Mock external dependencies
jest.mock('bcrypt', () => ({
  hash: jest.fn(() => Promise.resolve('hashed')),
  compare: jest.fn(() => Promise.resolve(true))
}));
```

## Performance Benchmarks

Target metrics:
- API response time: < 100ms (p95)
- WebSocket latency: < 50ms (p95)
- Concurrent rooms: 1000+
- Concurrent users: 10,000+
- Memory usage: < 512MB for 100 rooms

## Conclusion

This test suite structure ensures comprehensive coverage of all functionality, from individual functions to complete game flows. Implementing these tests would provide confidence in code quality and catch regressions early.

# Quick Start Guide

Get up and running with HangOut & Hangman backend in 5 minutes!

## Prerequisites

- Node.js 14+ installed ([Download](https://nodejs.org/))
- npm or yarn package manager
- Terminal/Command prompt
- (Optional) Postman for API testing

## Installation

### Step 1: Install Dependencies

```bash
npm install
```

This will install:
- express (REST API framework)
- socket.io (WebSocket library)
- bcrypt (password hashing)
- uuid (unique ID generation)
- cors (cross-origin support)
- dotenv (environment variables)

### Step 2: Configure Environment

```bash
cp .env.example .env
```

Edit `.env` if needed (defaults work fine):
```env
PORT=3000
NODE_ENV=development
SESSION_SECRET=your-secret-key-change-in-production
MAX_INCORRECT_GUESSES=6
```

### Step 3: Start the Server

```bash
npm start
```

You should see:
```
==================================================
🎮 HangOut & Hangman Backend Server
==================================================
Server running on port 3000
Environment: development
Health check: http://localhost:3000/health
==================================================
```

## Testing the Server

### Option 1: Quick Health Check

Open your browser and visit:
```
http://localhost:3000/health
```

You should see:
```json
{
  "status": "ok",
  "timestamp": "2026-02-06T...",
  "uptime": 1.234
}
```

### Option 2: Test with cURL

#### Register a User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"player1","password":"test123"}'
```

#### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"player1","password":"test123"}'
```

Save the token from the response!

#### Create a Room
```bash
curl -X POST http://localhost:3000/api/rooms \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{"maxPlayers":4,"category":"animals"}'
```

### Option 3: Use the Web Test Client

1. Open `examples/websocket-test.html` in your browser
2. Register/Login with credentials
3. Connect WebSocket
4. Create or join a room
5. Start playing!

### Option 4: Import Postman Collection

1. Open Postman
2. Import `examples/postman-collection.json`
3. Run the requests in order:
   - Register User
   - Login (saves token automatically)
   - Create Room (saves room ID automatically)
   - Start testing!

## Playing a Complete Game

### Scenario: Two Players

**Terminal 1 (Player 1):**
```bash
# Register and login
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"pass123"}'

curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"pass123"}'
# Save token as TOKEN1

# Create room
curl -X POST http://localhost:3000/api/rooms \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN1" \
  -d '{"maxPlayers":4,"category":"animals"}'
# Save room ID as ROOM_ID
```

**Terminal 2 (Player 2):**
```bash
# Register and login
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"bob","password":"pass123"}'

curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"bob","password":"pass123"}'
# Save token as TOKEN2

# Join room
curl -X POST http://localhost:3000/api/rooms/ROOM_ID/join \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN2"
```

**Now use WebSocket (see examples/client-example.js):**

```javascript
// Player 1 connects and starts game
const socket1 = io('http://localhost:3000', {
  auth: { token: TOKEN1 }
});

socket1.emit('join_room', { roomId: ROOM_ID });
socket1.emit('start_game', { roomId: ROOM_ID });

// Player 2 connects
const socket2 = io('http://localhost:3000', {
  auth: { token: TOKEN2 }
});

socket2.emit('join_room', { roomId: ROOM_ID });

// Players take turns guessing
socket1.emit('make_guess', { roomId: ROOM_ID, letter: 'E' });
socket2.emit('make_guess', { roomId: ROOM_ID, letter: 'A' });
```

## Using the Example Client

### Node.js Client Example

```bash
cd examples
npm install socket.io-client node-fetch
node client-example.js
```

This will:
1. Register a test user
2. Create a room
3. Connect via WebSocket
4. Start a game
5. Make several guesses automatically

### Browser Test Client

1. Make sure server is running
2. Open `examples/websocket-test.html` in browser
3. Follow the on-screen instructions:
   - Enter username/password
   - Click "Register" then "Login"
   - Click "Connect WebSocket"
   - Click "Create Room"
   - Click "Start Game"
   - Click letter buttons to guess!

## Common Issues

### Port Already in Use

If port 3000 is taken:
```bash
# Change port in .env
PORT=3001
```

### Module Not Found

```bash
# Reinstall dependencies
rm -rf node_modules
npm install
```

### WebSocket Connection Failed

- Check server is running
- Verify you're logged in (have token)
- Check browser console for errors
- Ensure CORS is configured correctly

### Authentication Errors

- Make sure you login before making authenticated requests
- Check token is included in Authorization header
- Token format: `Bearer YOUR_TOKEN_HERE`

## API Endpoints Summary

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get token
- `POST /api/auth/logout` - Logout

### Rooms
- `POST /api/rooms` - Create room
- `GET /api/rooms` - List all rooms
- `GET /api/rooms/:id` - Get room details
- `POST /api/rooms/:id/join` - Join room
- `POST /api/rooms/:id/leave` - Leave room
- `GET /api/rooms/meta/categories` - Get categories

### WebSocket Events
- `join_room` - Join via WebSocket
- `start_game` - Start the game
- `make_guess` - Guess a letter
- `submit_word` - Submit custom word

## Next Steps

1. **Read the full documentation**: Check `README.md` for complete API docs
2. **Explore the code**: Start with `src/server.js` and follow the flow
3. **Test different scenarios**: Try password-protected rooms, custom words
4. **Review architecture**: Read `ARCHITECTURE.md` for design decisions
5. **Check API docs**: See `API_DOCUMENTATION.md` for detailed specs

## Development Tips

### Auto-reload on Changes

```bash
npm run dev
```

This uses nodemon to restart server on file changes.

### View Logs

Server logs all requests:
```
2026-02-06T10:30:45.123Z - POST /api/auth/login
2026-02-06T10:30:46.456Z - POST /api/rooms
User connected: player1 (socket-id-here)
```

### Test Multiple Players

Open multiple browser tabs with the test client, or run multiple instances of the Node.js client with different usernames.

### Debug WebSocket Events

In browser console:
```javascript
socket.onAny((event, ...args) => {
  console.log('Event:', event, 'Data:', args);
});
```

## Production Deployment

For production deployment:

1. Set `NODE_ENV=production` in `.env`
2. Change `SESSION_SECRET` to a strong random value
3. Configure proper CORS origins
4. Use a process manager (PM2):
   ```bash
   npm install -g pm2
   pm2 start src/server.js --name hangman
   ```
5. Set up reverse proxy (nginx)
6. Enable HTTPS/TLS
7. Add monitoring and logging
8. Migrate to Redis/PostgreSQL

See `ARCHITECTURE.md` for detailed production setup.

## Support

For issues or questions:
1. Check the documentation files
2. Review example code in `examples/`
3. Check server logs for errors
4. Verify all prerequisites are installed

## What's Next?

Now that you have the server running, you can:
- Build a custom frontend
- Integrate with mobile apps
- Add new features (see `ARCHITECTURE.md` for ideas)
- Deploy to production
- Scale horizontally with Redis

Happy coding! 🎮

# Troubleshooting Guide

Common issues and their solutions for HangOut & Hangman.

## Frontend Issues

### ❌ Error: "Cannot find module '@tailwindcss/postcss'"

**Problem:** PostCSS configuration file looking for Tailwind CSS.

**Solution:**
```bash
# Remove any PostCSS config files
rm postcss.config.mjs
rm frontend/postcss.config.mjs

# Reinstall frontend dependencies
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

**Why it happens:** A PostCSS config file was created by mistake. This project uses vanilla CSS, not Tailwind.

---

### ❌ Error: "Port 5173 already in use"

**Problem:** Frontend dev server port is occupied.

**Solution:**
```bash
# Kill the process using port 5173
# Windows:
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# Mac/Linux:
lsof -ti:5173 | xargs kill -9

# Or change the port in vite.config.js:
server: {
  port: 5174
}
```

---

### ❌ Error: "Failed to fetch" or "Network Error"

**Problem:** Frontend can't connect to backend.

**Checklist:**
1. ✅ Backend is running on port 3000
2. ✅ Check backend terminal for errors
3. ✅ Verify proxy in `frontend/vite.config.js`
4. ✅ Check browser console (F12) for errors
5. ✅ Try refreshing the page

**Solution:**
```bash
# Restart both servers
# Terminal 1 (Backend):
npm start

# Terminal 2 (Frontend):
cd frontend
npm run dev
```

---

## Backend Issues

### ❌ Error: "EADDRINUSE: address already in use :::3000"

**Problem:** Port 3000 is already occupied.

**Solution:**

**Windows:**
```powershell
# Find process using port 3000
Get-NetTCPConnection -LocalPort 3000 | Select-Object OwningProcess

# Kill the process
Stop-Process -Id <PID> -Force

# Or change port in .env:
PORT=3001
```

**Mac/Linux:**
```bash
# Find and kill process
lsof -ti:3000 | xargs kill -9

# Or change port in .env:
PORT=3001
```

---

### ❌ Error: "Cannot find module 'bcrypt'"

**Problem:** Dependencies not installed.

**Solution:**
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

---

### ❌ Error: "Invalid username or password"

**Problem:** User doesn't exist or wrong credentials.

**Solution:**
1. Make sure you registered first
2. Check username spelling (case-sensitive)
3. Password must be at least 6 characters
4. Try registering a new account

---

## WebSocket Issues

### ❌ WebSocket connection fails

**Problem:** Socket.IO can't connect to backend.

**Symptoms:**
- "Disconnected" status in UI
- No real-time updates
- Can't join rooms

**Solution:**

1. **Check backend is running:**
```bash
curl http://localhost:3000/health
```

2. **Check browser console:**
- Open DevTools (F12)
- Look for WebSocket errors
- Check Network tab for failed connections

3. **Verify authentication:**
- Make sure you're logged in
- Check if token exists in localStorage
- Try logging out and back in

4. **Check CORS:**
```javascript
// In src/server.js, verify CORS is enabled:
app.use(cors());
```

5. **Restart both servers:**
```bash
# Stop both servers (Ctrl+C)
# Start backend
npm start

# Start frontend (new terminal)
cd frontend
npm run dev
```

---

## Installation Issues

### ❌ Error: "npm install" fails

**Problem:** Network issues or corrupted cache.

**Solution:**
```bash
# Clear npm cache
npm cache clean --force

# Delete lock file and node_modules
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

---

### ❌ Error: "Node version too old"

**Problem:** Node.js version < 14.

**Solution:**
1. Download latest Node.js from https://nodejs.org/
2. Install and restart terminal
3. Verify: `node --version`
4. Should show v14.0.0 or higher

---

### ❌ Error: "Permission denied"

**Problem:** Insufficient permissions.

**Solution:**

**Windows:**
- Run terminal as Administrator

**Mac/Linux:**
```bash
# Don't use sudo with npm!
# Fix npm permissions:
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
export PATH=~/.npm-global/bin:$PATH
```

---

## Database/State Issues

### ❌ Game state gets corrupted

**Problem:** In-memory state lost or corrupted.

**Solution:**
```bash
# Restart backend server
# This resets all in-memory state
npm start
```

**Note:** In production, use Redis/PostgreSQL for persistent state.

---

### ❌ Room not found after creation

**Problem:** Room was deleted or server restarted.

**Solution:**
1. Rooms are stored in memory
2. Server restart clears all rooms
3. Create a new room
4. For production, implement persistent storage

---

## Browser Issues

### ❌ UI looks broken or unstyled

**Problem:** CSS not loading.

**Solution:**
1. Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
2. Clear browser cache
3. Check browser console for CSS errors
4. Verify all CSS files exist in `frontend/src/`

---

### ❌ "This site can't be reached"

**Problem:** Server not running or wrong URL.

**Solution:**
1. Check servers are running:
   - Backend: http://localhost:3000/health
   - Frontend: http://localhost:5173
2. Verify URLs in browser
3. Check firewall isn't blocking localhost
4. Try different browser

---

## Performance Issues

### ❌ Slow response times

**Problem:** Too many concurrent games or memory leak.

**Solution:**
1. Restart backend server
2. Close unused browser tabs
3. Check system resources (RAM, CPU)
4. For production, implement proper scaling

---

### ❌ High memory usage

**Problem:** Memory leak or too many stored sessions.

**Solution:**
```javascript
// In production, implement cleanup:
// src/services/AuthService.js
setInterval(() => {
  AuthService.cleanupSessions(24); // Clean sessions older than 24 hours
}, 3600000); // Run every hour

// src/services/RoomManager.js
setInterval(() => {
  RoomManager.cleanupRooms(24); // Clean rooms older than 24 hours
}, 3600000);
```

---

## Development Issues

### ❌ Changes not reflecting

**Problem:** Hot reload not working.

**Solution:**

**Frontend:**
```bash
# Vite should auto-reload
# If not, restart dev server:
npm run dev
```

**Backend:**
```bash
# Use nodemon for auto-reload:
npm run dev

# Or restart manually:
npm start
```

---

### ❌ ESLint or TypeScript errors

**Problem:** Linting errors (if you added linting).

**Solution:**
```bash
# This project doesn't use TypeScript or ESLint by default
# If you added them, run:
npm run lint --fix
```

---

## Testing Issues

### ❌ Can't test with two players

**Problem:** Need multiple users.

**Solution:**
1. **Option 1:** Use two different browsers
   - Chrome for player 1
   - Firefox for player 2

2. **Option 2:** Use incognito/private windows
   - Regular window for player 1
   - Incognito for player 2

3. **Option 3:** Use different devices
   - Computer for player 1
   - Phone for player 2

---

### ❌ Postman collection not working

**Problem:** Variables not set or wrong base URL.

**Solution:**
1. Import `examples/postman-collection.json`
2. Check collection variables:
   - baseUrl: http://localhost:3000
3. Run requests in order:
   - Register → Login → Create Room
4. Token and roomId auto-save after each request

---

## Production Issues

### ❌ Environment variables not working

**Problem:** .env file not loaded.

**Solution:**
```bash
# Make sure .env exists:
cp .env.example .env

# Verify contents:
cat .env

# Required variables:
PORT=3000
NODE_ENV=production
SESSION_SECRET=your-secret-here
```

---

### ❌ CORS errors in production

**Problem:** Frontend domain not allowed.

**Solution:**
```javascript
// In src/server.js:
const cors = require('cors');

app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));

// In .env:
CORS_ORIGIN=https://yourdomain.com
```

---

## Getting More Help

If your issue isn't listed here:

1. **Check the logs:**
   - Backend: Terminal where `npm start` is running
   - Frontend: Browser console (F12)

2. **Run verification:**
   ```bash
   node verify-setup.js
   ```

3. **Check documentation:**
   - README.md - Main documentation
   - INSTALLATION.md - Setup guide
   - API_DOCUMENTATION.md - API details

4. **Common debugging steps:**
   ```bash
   # 1. Restart everything
   # Stop all servers (Ctrl+C)
   
   # 2. Clean install
   rm -rf node_modules package-lock.json
   npm install
   
   # 3. Start fresh
   npm start
   
   # 4. Check health
   curl http://localhost:3000/health
   ```

---

## Quick Fixes Checklist

When something goes wrong, try these in order:

- [ ] Refresh browser (Ctrl+R)
- [ ] Hard refresh (Ctrl+Shift+R)
- [ ] Check both servers are running
- [ ] Check browser console for errors
- [ ] Restart backend server
- [ ] Restart frontend server
- [ ] Clear browser cache
- [ ] Logout and login again
- [ ] Reinstall dependencies
- [ ] Check firewall/antivirus
- [ ] Try different browser
- [ ] Restart computer (last resort!)

---

## Still Having Issues?

The project is designed to work out of the box. If you're still having problems:

1. Make sure you followed INSTALLATION.md exactly
2. Check that Node.js version is 14+
3. Verify no other services are using ports 3000 or 5173
4. Try the browser test client: `examples/websocket-test.html`
5. Review the error messages carefully - they usually indicate the problem

**Most common cause:** Servers not running or wrong ports!

const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const { validateUsername, validatePassword } = require('../utils/validation');

class AuthService {
  constructor() {
    // In-memory storage for demo purposes
    // In production, use a proper database (PostgreSQL, MongoDB, etc.)
    this.users = new Map(); // username -> { id, username, passwordHash }
    this.sessions = new Map(); // token -> { userId, username, createdAt }
    this.SALT_ROUNDS = 10;
  }

  async register(username, password) {
    // Validate inputs
    const validUsername = validateUsername(username);
    const validPassword = validatePassword(password);
    
    // Check if user already exists
    if (this.users.has(validUsername.toLowerCase())) {
      throw new Error('Username already exists');
    }
    
    // Hash password securely
    const passwordHash = await bcrypt.hash(validPassword, this.SALT_ROUNDS);
    
    // Create user
    const userId = uuidv4();
    const user = {
      id: userId,
      username: validUsername,
      passwordHash,
      createdAt: new Date()
    };
    
    this.users.set(validUsername.toLowerCase(), user);
    
    return {
      id: userId,
      username: validUsername
    };
  }

  async login(username, password) {
    const validUsername = validateUsername(username);
    const validPassword = validatePassword(password);
    
    // Find user
    const user = this.users.get(validUsername.toLowerCase());
    if (!user) {
      throw new Error('Invalid username or password');
    }
    
    // Verify password
    const isValid = await bcrypt.compare(validPassword, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid username or password');
    }
    
    // Create session token
    const token = uuidv4();
    this.sessions.set(token, {
      userId: user.id,
      username: user.username,
      createdAt: new Date()
    });
    
    return {
      token,
      user: {
        id: user.id,
        username: user.username
      }
    };
  }

  validateSession(token) {
    if (!token) {
      throw new Error('Authentication token required');
    }
    
    const session = this.sessions.get(token);
    if (!session) {
      throw new Error('Invalid or expired session');
    }
    
    return session;
  }

  logout(token) {
    return this.sessions.delete(token);
  }

  // Clean up old sessions (could be run periodically)
  cleanupSessions(maxAgeHours = 24) {
    const now = new Date();
    const maxAge = maxAgeHours * 60 * 60 * 1000;
    
    for (const [token, session] of this.sessions.entries()) {
      if (now - session.createdAt > maxAge) {
        this.sessions.delete(token);
      }
    }
  }
}

module.exports = new AuthService();

const AuthService = require('../services/AuthService');

/**
 * Express middleware to validate authentication token
 */
function authenticateToken(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const session = AuthService.validateSession(token);
    req.user = session;
    next();
  } catch (error) {
    return res.status(401).json({ error: error.message });
  }
}

/**
 * Socket.IO middleware to validate authentication token
 */
function authenticateSocket(socket, next) {
  try {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication required'));
    }
    
    const session = AuthService.validateSession(token);
    socket.user = session;
    next();
  } catch (error) {
    next(new Error(error.message));
  }
}

module.exports = {
  authenticateToken,
  authenticateSocket
};

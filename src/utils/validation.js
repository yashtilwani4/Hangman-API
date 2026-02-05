const { 
  MIN_USERNAME_LENGTH, 
  MAX_USERNAME_LENGTH, 
  MIN_PASSWORD_LENGTH,
  MIN_WORD_LENGTH,
  MAX_WORD_LENGTH
} = require('../config/constants');

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

function validateUsername(username) {
  if (!username || typeof username !== 'string') {
    throw new ValidationError('Username is required');
  }
  
  const trimmed = username.trim();
  
  if (trimmed.length < MIN_USERNAME_LENGTH) {
    throw new ValidationError(`Username must be at least ${MIN_USERNAME_LENGTH} characters`);
  }
  
  if (trimmed.length > MAX_USERNAME_LENGTH) {
    throw new ValidationError(`Username must not exceed ${MAX_USERNAME_LENGTH} characters`);
  }
  
  if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
    throw new ValidationError('Username can only contain letters, numbers, and underscores');
  }
  
  return trimmed;
}

function validatePassword(password) {
  if (!password || typeof password !== 'string') {
    throw new ValidationError('Password is required');
  }
  
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  
  return password;
}

function validateWord(word) {
  if (!word || typeof word !== 'string') {
    throw new ValidationError('Word is required');
  }
  
  const trimmed = word.trim().toUpperCase();
  
  if (trimmed.length < MIN_WORD_LENGTH) {
    throw new ValidationError(`Word must be at least ${MIN_WORD_LENGTH} characters`);
  }
  
  if (trimmed.length > MAX_WORD_LENGTH) {
    throw new ValidationError(`Word must not exceed ${MAX_WORD_LENGTH} characters`);
  }
  
  if (!/^[A-Z]+$/.test(trimmed)) {
    throw new ValidationError('Word can only contain letters');
  }
  
  return trimmed;
}

function validateGuess(guess) {
  if (!guess || typeof guess !== 'string') {
    throw new ValidationError('Guess is required');
  }
  
  const trimmed = guess.trim().toUpperCase();
  
  if (trimmed.length !== 1) {
    throw new ValidationError('Guess must be a single letter');
  }
  
  if (!/^[A-Z]$/.test(trimmed)) {
    throw new ValidationError('Guess must be a letter');
  }
  
  return trimmed;
}

module.exports = {
  ValidationError,
  validateUsername,
  validatePassword,
  validateWord,
  validateGuess
};

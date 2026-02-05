const { MAX_INCORRECT_GUESSES, GAME_STATUS, GAME_RESULT } = require('../config/constants');
const { validateWord, validateGuess } = require('../utils/validation');

class GameLogic {
  /**
   * Initialize a new game state
   */
  static createGameState(word, players, wordMasterId = null) {
    const validWord = validateWord(word);
    
    return {
      word: validWord,
      hiddenWord: '_'.repeat(validWord.length).split(''),
      guessedLetters: new Set(),
      incorrectGuesses: 0,
      maxIncorrectGuesses: MAX_INCORRECT_GUESSES,
      currentTurnIndex: 0,
      players: players.map(p => ({
        id: p.id,
        username: p.username,
        score: 0,
        isWordMaster: p.id === wordMasterId
      })),
      status: GAME_STATUS.ACTIVE,
      result: null,
      startedAt: new Date(),
      endedAt: null
    };
  }

  /**
   * Process a letter guess and update game state
   * Returns: { success, message, gameEnded, result }
   */
  static processGuess(gameState, letter) {
    const validLetter = validateGuess(letter);
    
    // Check if letter already guessed
    if (gameState.guessedLetters.has(validLetter)) {
      throw new Error('Letter already guessed');
    }
    
    // Add to guessed letters
    gameState.guessedLetters.add(validLetter);
    
    // Check if letter is in word
    const letterIndices = [];
    for (let i = 0; i < gameState.word.length; i++) {
      if (gameState.word[i] === validLetter) {
        letterIndices.push(i);
        gameState.hiddenWord[i] = validLetter;
      }
    }
    
    const isCorrect = letterIndices.length > 0;
    
    if (!isCorrect) {
      gameState.incorrectGuesses++;
    }
    
    // Check win condition
    const wordComplete = !gameState.hiddenWord.includes('_');
    const gameEnded = wordComplete || gameState.incorrectGuesses >= gameState.maxIncorrectGuesses;
    
    if (gameEnded) {
      gameState.status = GAME_STATUS.ENDED;
      gameState.endedAt = new Date();
      
      if (wordComplete) {
        gameState.result = GAME_RESULT.WIN;
        // Award points to current player
        const currentPlayer = gameState.players[gameState.currentTurnIndex];
        if (currentPlayer) {
          currentPlayer.score += 10;
        }
      } else {
        gameState.result = GAME_RESULT.LOSS;
      }
    } else if (isCorrect) {
      // Award points for correct guess
      const currentPlayer = gameState.players[gameState.currentTurnIndex];
      if (currentPlayer) {
        currentPlayer.score += letterIndices.length;
      }
    }
    
    return {
      success: isCorrect,
      letter: validLetter,
      letterIndices,
      gameEnded,
      result: gameState.result
    };
  }

  /**
   * Move to next player's turn
   */
  static nextTurn(gameState) {
    if (gameState.status !== GAME_STATUS.ACTIVE) {
      throw new Error('Game is not active');
    }
    
    // Skip word master if present
    let nextIndex = (gameState.currentTurnIndex + 1) % gameState.players.length;
    
    // Skip word master
    while (gameState.players[nextIndex].isWordMaster) {
      nextIndex = (nextIndex + 1) % gameState.players.length;
    }
    
    gameState.currentTurnIndex = nextIndex;
    
    return gameState.players[nextIndex];
  }

  /**
   * Get current player
   */
  static getCurrentPlayer(gameState) {
    return gameState.players[gameState.currentTurnIndex];
  }

  /**
   * Get safe game state (without revealing the word)
   */
  static getSafeGameState(gameState) {
    return {
      hiddenWord: gameState.hiddenWord.join(' '),
      guessedLetters: Array.from(gameState.guessedLetters).sort(),
      incorrectGuesses: gameState.incorrectGuesses,
      maxIncorrectGuesses: gameState.maxIncorrectGuesses,
      remainingGuesses: gameState.maxIncorrectGuesses - gameState.incorrectGuesses,
      currentTurnIndex: gameState.currentTurnIndex,
      currentPlayer: this.getCurrentPlayer(gameState),
      players: gameState.players.map(p => ({
        id: p.id,
        username: p.username,
        score: p.score,
        isWordMaster: p.isWordMaster
      })),
      status: gameState.status,
      result: gameState.result,
      // Only reveal word if game ended
      word: gameState.status === GAME_STATUS.ENDED ? gameState.word : null
    };
  }

  /**
   * Calculate remaining attempts as ASCII art representation
   */
  static getHangmanArt(incorrectGuesses) {
    const stages = [
      // Stage 0: Empty
      `
  +---+
  |   |
      |
      |
      |
      |
=========`,
      // Stage 1: Head
      `
  +---+
  |   |
  O   |
      |
      |
      |
=========`,
      // Stage 2: Body
      `
  +---+
  |   |
  O   |
  |   |
      |
      |
=========`,
      // Stage 3: Left arm
      `
  +---+
  |   |
  O   |
 /|   |
      |
      |
=========`,
      // Stage 4: Right arm
      `
  +---+
  |   |
  O   |
 /|\\  |
      |
      |
=========`,
      // Stage 5: Left leg
      `
  +---+
  |   |
  O   |
 /|\\  |
 /    |
      |
=========`,
      // Stage 6: Right leg (game over)
      `
  +---+
  |   |
  O   |
 /|\\  |
 / \\  |
      |
=========`
    ];
    
    return stages[Math.min(incorrectGuesses, stages.length - 1)];
  }
}

module.exports = GameLogic;

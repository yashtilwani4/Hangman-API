import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import './GamePage.css'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

function GamePage() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { socket, connected } = useSocket()
  
  const [gameState, setGameState] = useState(null)
  const [players, setPlayers] = useState([])
  const [hangmanArt, setHangmanArt] = useState('')
  const [lastGuess, setLastGuess] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [gameStarted, setGameStarted] = useState(false)
  const [gameEnded, setGameEnded] = useState(false)
  const [customWord, setCustomWord] = useState('')
  const [showWordInput, setShowWordInput] = useState(false)

  useEffect(() => {
    if (!socket || !connected) {
      setError('Not connected to server')
      return
    }

    // Join room on mount
    socket.emit('join_room', { roomId })

    // Socket event listeners
    socket.on('room_joined', (data) => {
      setPlayers(data.room.players)
      setMessage(`Joined room ${roomId}`)
    })

    socket.on('player_joined', (data) => {
      setMessage(`${data.player.username} joined the room`)
      setPlayers(prev => [...prev, data.player])
    })

    socket.on('player_left', (data) => {
      setMessage(`${data.player.username} left the room`)
      setPlayers(prev => prev.filter(p => p.id !== data.player.id))
    })

    socket.on('game_started', (data) => {
      setGameStarted(true)
      setGameState(data.gameState)
      setHangmanArt(data.hangmanArt)
      setMessage(data.message)
      setShowWordInput(false)
    })

    socket.on('game_state_update', (data) => {
      setGameState(data.gameState)
      setHangmanArt(data.hangmanArt)
      setLastGuess(data.lastGuess)
      setMessage(`${data.lastGuess.player} guessed ${data.lastGuess.letter} - ${data.lastGuess.success ? 'Correct!' : 'Wrong!'}`)
    })

    socket.on('turn_changed', (data) => {
      setMessage(data.message)
    })

    socket.on('game_ended', (data) => {
      setGameState(data.gameState || { ...gameState, word: data.word, players: data.players })
      setHangmanArt(data.hangmanArt)
      setGameEnded(true)
      setMessage(data.message)
    })

    socket.on('error', (data) => {
      setError(data.message)
      setTimeout(() => setError(''), 5000)
    })

    return () => {
      socket.off('room_joined')
      socket.off('player_joined')
      socket.off('player_left')
      socket.off('game_started')
      socket.off('game_state_update')
      socket.off('turn_changed')
      socket.off('game_ended')
      socket.off('error')
    }
  }, [socket, connected, roomId])

  const handleStartGame = () => {
    if (showWordInput) {
      // Submit custom word
      if (customWord.length < 3) {
        setError('Word must be at least 3 letters')
        return
      }
      socket.emit('submit_word', { roomId, word: customWord.toUpperCase() })
    } else {
      // Start with random word
      socket.emit('start_game', { roomId })
    }
  }

  const handleGuess = (letter) => {
    if (!gameStarted || gameEnded) return
    if (gameState?.guessedLetters?.includes(letter)) return
    if (gameState?.currentPlayer?.id !== user?.id) {
      setError("It's not your turn!")
      setTimeout(() => setError(''), 3000)
      return
    }

    socket.emit('make_guess', { roomId, letter })
  }

  const handleLeaveRoom = () => {
    navigate('/lobby')
  }

  const isMyTurn = gameState?.currentPlayer?.id === user?.id
  const isCreator = players[0]?.id === user?.id

  return (
    <div className="game-page">
      <div className="game-header">
        <div className="container">
          <div className="flex-between">
            <div>
              <h1 className="game-title">Room: {roomId}</h1>
              <p className="game-subtitle">
                {gameStarted ? (gameEnded ? 'Game Over' : 'Game in Progress') : 'Waiting to Start'}
              </p>
            </div>
            <button className="btn btn-secondary" onClick={handleLeaveRoom}>
              ← Leave Room
            </button>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="game-layout">
          {/* Left Sidebar - Players */}
          <div className="game-sidebar">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Players ({players.length})</h3>
              </div>
              
              <div className="players-list">
                {players.map((player, index) => (
                  <div
                    key={player.id}
                    className={`player-item ${gameState?.currentPlayer?.id === player.id ? 'active' : ''}`}
                  >
                    <div className="player-info">
                      <span className="player-name">
                        {player.username}
                        {player.id === user?.id && ' (You)'}
                        {index === 0 && ' 👑'}
                      </span>
                      {gameState && (
                        <span className="player-score">
                          {gameState.players.find(p => p.id === player.id)?.score || 0} pts
                        </span>
                      )}
                    </div>
                    {gameState?.currentPlayer?.id === player.id && (
                      <span className="turn-indicator">🎯</span>
                    )}
                  </div>
                ))}
              </div>

              {!gameStarted && isCreator && (
                <div className="start-game-section">
                  <div className="form-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={showWordInput}
                        onChange={(e) => setShowWordInput(e.target.checked)}
                      />
                      <span>Choose custom word</span>
                    </label>
                  </div>

                  {showWordInput && (
                    <div className="form-group">
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Enter word"
                        value={customWord}
                        onChange={(e) => setCustomWord(e.target.value.replace(/[^a-zA-Z]/g, ''))}
                        maxLength={20}
                      />
                    </div>
                  )}

                  <button
                    className="btn btn-success btn-block"
                    onClick={handleStartGame}
                    disabled={players.length < 2}
                  >
                    {players.length < 2 ? 'Need 2+ Players' : 'Start Game'}
                  </button>
                </div>
              )}

              {!gameStarted && !isCreator && (
                <div className="waiting-message">
                  <p>Waiting for host to start the game...</p>
                </div>
              )}
            </div>
          </div>

          {/* Main Game Area */}
          <div className="game-main">
            {error && (
              <div className="alert alert-danger">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className={`alert ${lastGuess?.success ? 'alert-success' : 'alert-info'}`}>
                <span>{lastGuess?.success ? '✅' : 'ℹ️'}</span>
                <span>{message}</span>
              </div>
            )}

            {gameStarted ? (
              <div className="game-content">
                {/* Hangman Display */}
                <div className="card hangman-card">
                  <pre className="hangman-art">{hangmanArt}</pre>
                  
                  <div className="game-stats">
                    <div className="stat">
                      <span className="stat-label">Remaining Guesses</span>
                      <span className="stat-value">{gameState?.remainingGuesses}</span>
                    </div>
                    <div className="stat">
                      <span className="stat-label">Guessed Letters</span>
                      <span className="stat-value">{gameState?.guessedLetters?.length || 0}</span>
                    </div>
                  </div>
                </div>

                {/* Word Display */}
                <div className="card word-card">
                  <div className="word-display">
                    {gameState?.hiddenWord || '_ _ _ _ _'}
                  </div>
                  
                  {gameEnded && gameState?.word && (
                    <div className="word-reveal">
                      <p>The word was: <strong>{gameState.word}</strong></p>
                    </div>
                  )}
                </div>

                {/* Letter Keyboard */}
                {!gameEnded && (
                  <div className="card keyboard-card">
                    <div className="keyboard-header">
                      {isMyTurn ? (
                        <p className="turn-message success">🎯 Your turn! Choose a letter</p>
                      ) : (
                        <p className="turn-message">
                          Waiting for {gameState?.currentPlayer?.username}'s turn...
                        </p>
                      )}
                    </div>
                    
                    <div className="letter-keyboard">
                      {ALPHABET.map(letter => (
                        <button
                          key={letter}
                          className={`letter-btn ${
                            gameState?.guessedLetters?.includes(letter) ? 'guessed' : ''
                          }`}
                          onClick={() => handleGuess(letter)}
                          disabled={
                            !isMyTurn ||
                            gameState?.guessedLetters?.includes(letter)
                          }
                        >
                          {letter}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Game Over */}
                {gameEnded && (
                  <div className="card game-over-card">
                    <div className={`game-result ${gameState?.result === 'win' ? 'win' : 'loss'}`}>
                      <div className="result-icon">
                        {gameState?.result === 'win' ? '🎉' : '💀'}
                      </div>
                      <h2 className="result-title">
                        {gameState?.result === 'win' ? 'You Win!' : 'Game Over!'}
                      </h2>
                      <p className="result-message">{message}</p>
                    </div>

                    <div className="final-scores">
                      <h3>Final Scores</h3>
                      <div className="scores-list">
                        {gameState?.players
                          ?.sort((a, b) => b.score - a.score)
                          .map((player, index) => (
                            <div key={player.id} className="score-item">
                              <span className="score-rank">#{index + 1}</span>
                              <span className="score-name">{player.username}</span>
                              <span className="score-points">{player.score} pts</span>
                            </div>
                          ))}
                      </div>
                    </div>

                    <button
                      className="btn btn-primary btn-block btn-lg"
                      onClick={handleLeaveRoom}
                    >
                      Back to Lobby
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="waiting-screen">
                <div className="waiting-icon">⏳</div>
                <h2>Waiting for Game to Start</h2>
                <p>The host will start the game when ready</p>
                <div className="waiting-stats">
                  <div className="waiting-stat">
                    <span className="stat-value">{players.length}</span>
                    <span className="stat-label">Players Ready</span>
                  </div>
                  <div className="waiting-stat">
                    <span className="stat-value">{connected ? '✓' : '✗'}</span>
                    <span className="stat-label">Connected</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default GamePage

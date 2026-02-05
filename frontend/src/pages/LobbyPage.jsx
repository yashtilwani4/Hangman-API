import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import axios from 'axios'
import './LobbyPage.css'

function LobbyPage() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { socket, connected } = useSocket()
  
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showJoinModal, setShowJoinModal] = useState(false)
  const [selectedRoom, setSelectedRoom] = useState(null)
  
  // Create room form
  const [createForm, setCreateForm] = useState({
    maxPlayers: 4,
    category: '',
    password: '',
    useCustomWord: false
  })
  
  // Join room form
  const [joinForm, setJoinForm] = useState({
    roomId: '',
    password: ''
  })

  useEffect(() => {
    loadRooms()
    const interval = setInterval(loadRooms, 5000) // Refresh every 5 seconds
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!socket) return

    socket.on('room_joined', (data) => {
      navigate(`/game/${data.room.id}`)
    })

    socket.on('error', (data) => {
      setError(data.message)
    })

    return () => {
      socket.off('room_joined')
      socket.off('error')
    }
  }, [socket, navigate])

  const loadRooms = async () => {
    try {
      const response = await axios.get('/api/rooms')
      if (response.data.success) {
        setRooms(response.data.rooms)
      }
    } catch (err) {
      console.error('Failed to load rooms:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateRoom = async (e) => {
    e.preventDefault()
    setError('')
    
    try {
      const response = await axios.post('/api/rooms', createForm)
      
      if (response.data.success) {
        const roomId = response.data.room.id
        
        // Join room via WebSocket
        if (socket && connected) {
          socket.emit('join_room', { roomId, password: createForm.password || null })
        } else {
          setError('WebSocket not connected')
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create room')
    }
  }

  const handleJoinRoom = (e) => {
    e.preventDefault()
    setError('')
    
    if (!socket || !connected) {
      setError('WebSocket not connected')
      return
    }
    
    socket.emit('join_room', {
      roomId: joinForm.roomId,
      password: joinForm.password || null
    })
  }

  const handleQuickJoin = (room) => {
    if (room.hasPassword) {
      setSelectedRoom(room)
      setJoinForm({ ...joinForm, roomId: room.id })
      setShowJoinModal(true)
    } else {
      if (socket && connected) {
        socket.emit('join_room', { roomId: room.id })
      }
    }
  }

  return (
    <div className="lobby-page">
      <div className="lobby-header">
        <div className="container">
          <div className="flex-between">
            <div>
              <h1 className="lobby-title">🎮 Game Lobby</h1>
              <p className="lobby-subtitle">Welcome, {user?.username}!</p>
            </div>
            <div className="flex" style={{ gap: '12px' }}>
              <div className="connection-status">
                <span className={`status-dot ${connected ? 'connected' : 'disconnected'}`}></span>
                <span>{connected ? 'Connected' : 'Disconnected'}</span>
              </div>
              <button className="btn btn-secondary" onClick={logout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        {error && (
          <div className="alert alert-danger">
            <span>⚠️</span>
            <span>{error}</span>
            <button onClick={() => setError('')} className="alert-close">×</button>
          </div>
        )}

        <div className="lobby-actions">
          <button
            className="btn btn-primary btn-lg"
            onClick={() => setShowCreateModal(true)}
            disabled={!connected}
          >
            <span>➕</span>
            <span>Create Room</span>
          </button>
          
          <button
            className="btn btn-outline btn-lg"
            onClick={() => setShowJoinModal(true)}
            disabled={!connected}
          >
            <span>🚪</span>
            <span>Join Room</span>
          </button>
        </div>

        <div className="rooms-section">
          <div className="section-header">
            <h2>Available Rooms</h2>
            <button className="btn btn-sm btn-secondary" onClick={loadRooms}>
              🔄 Refresh
            </button>
          </div>

          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
              <p>Loading rooms...</p>
            </div>
          ) : rooms.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🎯</div>
              <h3>No rooms available</h3>
              <p>Create a new room to start playing!</p>
            </div>
          ) : (
            <div className="rooms-grid">
              {rooms.map((room) => (
                <div key={room.id} className="room-card">
                  <div className="room-header">
                    <h3 className="room-id">Room: {room.id}</h3>
                    <span className={`badge badge-${room.status === 'waiting' ? 'success' : 'gray'}`}>
                      {room.status}
                    </span>
                  </div>
                  
                  <div className="room-info">
                    <div className="room-stat">
                      <span className="stat-icon">👥</span>
                      <span>{room.playerCount}/{room.maxPlayers} Players</span>
                    </div>
                    
                    {room.hasPassword && (
                      <div className="room-stat">
                        <span className="stat-icon">🔒</span>
                        <span>Password Protected</span>
                      </div>
                    )}
                  </div>
                  
                  <button
                    className="btn btn-primary btn-block"
                    onClick={() => handleQuickJoin(room)}
                    disabled={room.status !== 'waiting' || room.playerCount >= room.maxPlayers}
                  >
                    {room.status !== 'waiting' ? 'In Progress' :
                     room.playerCount >= room.maxPlayers ? 'Full' : 'Join Room'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Room Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Room</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleCreateRoom}>
              <div className="form-group">
                <label className="form-label">Max Players</label>
                <select
                  className="form-select"
                  value={createForm.maxPlayers}
                  onChange={(e) => setCreateForm({ ...createForm, maxPlayers: parseInt(e.target.value) })}
                >
                  <option value={2}>2 Players</option>
                  <option value={4}>4 Players</option>
                  <option value={6}>6 Players</option>
                  <option value={8}>8 Players</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Word Category</label>
                <select
                  className="form-select"
                  value={createForm.category}
                  onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                >
                  <option value="">Random</option>
                  <option value="animals">Animals</option>
                  <option value="countries">Countries</option>
                  <option value="technology">Technology</option>
                  <option value="general">General</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Room Password (Optional)</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Leave empty for public room"
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={createForm.useCustomWord}
                    onChange={(e) => setCreateForm({ ...createForm, useCustomWord: e.target.checked })}
                  />
                  <span>Use custom word (you'll choose the word)</span>
                </label>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Room Modal */}
      {showJoinModal && (
        <div className="modal-overlay" onClick={() => setShowJoinModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Join Room</h2>
              <button className="modal-close" onClick={() => setShowJoinModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleJoinRoom}>
              <div className="form-group">
                <label className="form-label">Room ID</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter 6-character room code"
                  value={joinForm.roomId}
                  onChange={(e) => setJoinForm({ ...joinForm, roomId: e.target.value.toUpperCase() })}
                  maxLength={6}
                  required
                  style={{ textTransform: 'uppercase', letterSpacing: '2px', fontSize: '20px', textAlign: 'center' }}
                />
              </div>

              {(selectedRoom?.hasPassword || joinForm.password) && (
                <div className="form-group">
                  <label className="form-label">Room Password</label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="Enter room password"
                    value={joinForm.password}
                    onChange={(e) => setJoinForm({ ...joinForm, password: e.target.value })}
                    required
                  />
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowJoinModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Join Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default LobbyPage

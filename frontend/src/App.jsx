import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import AuthPage from './pages/AuthPage'
import LobbyPage from './pages/LobbyPage'
import GamePage from './pages/GamePage'
import { AuthProvider, useAuth } from './context/AuthContext'
import { SocketProvider } from './context/SocketContext'
import './App.css'

function PrivateRoute({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/auth" />
}

function AppRoutes() {
  const { user } = useAuth()

  return (
    <Routes>
      <Route 
        path="/auth" 
        element={user ? <Navigate to="/lobby" /> : <AuthPage />} 
      />
      <Route 
        path="/lobby" 
        element={
          <PrivateRoute>
            <LobbyPage />
          </PrivateRoute>
        } 
      />
      <Route 
        path="/game/:roomId" 
        element={
          <PrivateRoute>
            <GamePage />
          </PrivateRoute>
        } 
      />
      <Route path="/" element={<Navigate to="/auth" />} />
    </Routes>
  )
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <SocketProvider>
          <div className="app">
            <AppRoutes />
          </div>
        </SocketProvider>
      </AuthProvider>
    </Router>
  )
}

export default App

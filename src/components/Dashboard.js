import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';

function Dashboard() {
  const [rooms, setRooms] = useState([]);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [roomTitle, setRoomTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { user, logout } = useAuth();
  const { socket, isConnected, connectionError } = useSocket();
  const navigate = useNavigate();

  useEffect(() => {
    if (socket && isConnected) {
      // Listen for room updates
      socket.on('roomsUpdated', (data) => {
        console.log('Rooms updated:', data);
        
        // Handle different data formats from backend
        if (data.type === 'roomCreated') {
          // When a new room is created, add it to the list
          setRooms(prev => [...prev, data.room]);
        } else if (data.type === 'roomsList') {
          // When getting initial rooms or room list
          setRooms(data.rooms || []);
        } else if (data.type === 'roomDeleted') {
          // When a room is deleted
          setRooms(prev => prev.filter(room => room.id !== data.roomId));
        } else if (data.type === 'userDisconnected') {
          // When a user disconnects, we might want to refresh the list
          console.log('User disconnected:', data.socketId);
        } else {
          // Fallback for unexpected formats
          console.warn('Unexpected rooms data format:', data);
          setRooms([]);
        }
      });

      // Listen for room creation confirmation
      socket.on('roomCreated', (room) => {
        console.log('Room created:', room);
        navigate(`/room/${room.id}`);
      });

      // Listen for room deletion
      socket.on('roomDeleted', (data) => {
        console.log('Room deleted:', data);
        
        // Handle the data format from your backend: { roomId, reason: "ended_by_admin" }
        if (data && data.roomId) {
          setRooms(prev => prev.filter(room => room.id !== data.roomId));
        }
      });

      // Get initial rooms
      socket.emit('getRooms');

      return () => {
        socket.off('roomsUpdated');
        socket.off('roomCreated');
        socket.off('roomDeleted');
      };
    }
  }, [socket, isConnected, navigate]);

  const handleCreateRoom = async () => {
    if (!roomTitle.trim()) {
      setError('Please enter a room title');
      return;
    }

    if (!socket || !isConnected) {
      setError('Not connected to server');
      return;
    }

    setLoading(true);
    setError('');

    const roomData = {
      title: roomTitle.trim(),
      admin: user,
      participants: [user],
      isLive: true,
      createdAt: new Date().toISOString()
    };

    socket.emit('createRoom', roomData);
    setRoomTitle('');
    setIsCreatingRoom(false);
    setLoading(false);
  };

  const handleGoLive = async () => {
    if (!socket || !isConnected) {
      setError('Not connected to server');
      return;
    }

    setLoading(true);
    setError('');

    const roomData = {
      title: `${user.displayName || user.username}'s Live Stream`,
      admin: user,
      participants: [user],
      isLive: true,
      createdAt: new Date().toISOString()
    };

    socket.emit('createRoom', roomData);
    setLoading(false);
  };

  const handleJoinRoom = (roomId) => {
    if (!socket || !isConnected) {
      setError('Not connected to server');
      return;
    }
    navigate(`/room/${roomId}`);
  };

  const handleLogout = async () => {
    if (socket && isConnected) {
      // Leave all rooms before logout
      socket.emit('leaveAllRooms');
    }
    await logout();
  };

  if (connectionError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center max-w-sm w-full">
          <div className="text-red-600 text-xl mb-4">⚠️ Connection Error</div>
          <p className="text-gray-600 mb-4 text-sm">{connectionError}</p>
          <button
            onClick={() => window.location.reload()}
            className="btn-primary w-full"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Connecting to server...</p>
        </div>
      </div>
    );
  }

  // Ensure rooms is always an array
  const safeRooms = Array.isArray(rooms) ? rooms : [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile-First Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-16">
            <div className="flex items-center">
              <h1 className="text-lg sm:text-2xl font-bold text-gray-900">LiveStream</h1>
              <div className="ml-2 sm:ml-4 flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-1 sm:mr-2"></div>
                <span className="text-xs sm:text-sm text-gray-600 hidden sm:inline">Connected</span>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              <div className="flex items-center space-x-1 sm:space-x-2">
                {user.photoURL && (
                  <img 
                    src={user.photoURL} 
                    alt="Profile" 
                    className="w-6 h-6 sm:w-8 sm:h-8 rounded-full"
                  />
                )}
                <span className="text-xs sm:text-sm text-gray-600 hidden sm:inline">
                  Welcome, {user.displayName || user.username}
                </span>
                <span className="text-xs sm:text-sm text-gray-600 sm:hidden">
                  {user.displayName || user.username}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="text-gray-600 hover:text-gray-900 text-xs sm:text-sm font-medium px-2 py-1 rounded"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Error Display */}
        {error && (
          <div className="mb-4 sm:mb-6 bg-red-50 border border-red-200 text-red-700 px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Go Live Section - Mobile Optimized */}
        <div className="mb-6 sm:mb-8">
          <div className="card">
            <div className="text-center">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4">Ready to go live?</h2>
              <button
                onClick={handleGoLive}
                disabled={loading}
                className="btn-primary text-base sm:text-lg px-6 sm:px-8 py-2 sm:py-3 w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating...' : '🎥 Go Live Now'}
              </button>
            </div>
          </div>
        </div>

        {/* Create Room Section - Mobile Optimized */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 sm:mb-4 space-y-2 sm:space-y-0">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900">Create a Room</h2>
            <button
              onClick={() => setIsCreatingRoom(!isCreatingRoom)}
              className="btn-secondary w-full sm:w-auto"
            >
              {isCreatingRoom ? 'Cancel' : 'Create Room'}
            </button>
          </div>
          
          {isCreatingRoom && (
            <div className="card">
              <div className="space-y-3 sm:space-y-4">
                <div>
                  <label htmlFor="roomTitle" className="block text-sm font-medium text-gray-700 mb-1">
                    Room Title
                  </label>
                  <input
                    id="roomTitle"
                    type="text"
                    value={roomTitle}
                    onChange={(e) => setRoomTitle(e.target.value)}
                    className="input-field"
                    placeholder="Enter room title"
                  />
                </div>
                <button
                  onClick={handleCreateRoom}
                  disabled={loading || !roomTitle.trim()}
                  className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Creating...' : 'Create Room'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Active Rooms - Mobile Responsive Grid */}
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4">Live Rooms</h2>
          {safeRooms.length === 0 ? (
            <div className="card text-center py-8 sm:py-12">
              <div className="text-gray-500">
                <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">🔍</div>
                <p className="text-base sm:text-lg">No live rooms at the moment</p>
                <p className="text-sm">Be the first to create a room or go live!</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {safeRooms.map((room) => (
                <div key={room.id} className="card hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-gray-900 truncate text-sm sm:text-base pr-2">{room.title}</h3>
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 flex-shrink-0">
                      🔴 Live
                    </span>
                  </div>
                  
                  <div className="text-xs sm:text-sm text-gray-600 mb-3 sm:mb-4 space-y-1">
                    <p className="truncate">Host: {room.admin?.displayName || room.admin?.username || 'Unknown'}</p>
                    <p>Participants: {room.participants?.length || 0}</p>
                    <p className="text-xs">Created: {room.createdAt ? new Date(room.createdAt).toLocaleTimeString() : 'Unknown'}</p>
                  </div>
                  
                  <button
                    onClick={() => handleJoinRoom(room.id)}
                    className="w-full btn-primary text-sm sm:text-base py-2"
                  >
                    Join Room
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
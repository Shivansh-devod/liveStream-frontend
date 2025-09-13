import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';

function LiveRoom() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const navigate = useNavigate();
  
  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [participants, setParticipants] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showParticipants, setShowParticipants] = useState(false);
  
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  useEffect(() => {
    if (socket && isConnected) {
      // Join room
      socket.emit('joinRoom', { roomId, user });
      
      // Listen for room updates
      socket.on('roomUpdated', (updatedRoom) => {
        console.log('Room updated:', updatedRoom);
        setRoom(updatedRoom);
        setParticipants(updatedRoom.participants || []);
        setIsAdmin(updatedRoom.admin?.uid === user.uid);
        setLoading(false);
      });
      
      // Listen for new messages
      socket.on('newMessage', (message) => {
        console.log('New message received:', message);
        setMessages(prev => {
          // Check if message already exists to avoid duplicates
          const exists = prev.find(msg => msg.id === message.id);
          if (exists) {
            console.log('Message already exists, skipping:', message.id);
            return prev;
          }
          console.log('Adding new message to state');
          return [...prev, message];
        });
      });

      // Listen for existing messages
      socket.on('existingMessages', (existingMessages) => {
        console.log('Existing messages received:', existingMessages);
        setMessages(existingMessages || []);
      });
      
      // Listen for participant updates
      socket.on('userJoined', (participant) => {
        console.log('User joined:', participant);
        setParticipants(prev => {
          if (!prev.find(p => p.uid === participant.uid)) {
            return [...prev, participant];
          }
          return prev;
        });
      });
      
      socket.on('userLeft', (participant) => {
        console.log('User left:', participant);
        setParticipants(prev => prev.filter(p => p.uid !== participant.uid));
      });

      // Listen for room deletion
      socket.on('roomDeleted', (deletedRoomId) => {
        if (deletedRoomId === roomId) {
          setError('This room has been ended by the host');
          setTimeout(() => {
            navigate('/dashboard');
          }, 3000);
        }
      });

      // Listen for connection errors
      socket.on('error', (errorData) => {
        console.error('Socket error:', errorData);
        // Handle both string and object error formats
        if (typeof errorData === 'string') {
          setError(errorData);
        } else if (errorData && errorData.message) {
          setError(errorData.message);
        } else {
          setError('An error occurred');
        }
      });

      return () => {
        socket.emit('leaveRoom', { roomId, user });
        socket.off('roomUpdated');
        socket.off('newMessage');
        socket.off('existingMessages');
        socket.off('userJoined');
        socket.off('userLeft');
        socket.off('roomDeleted');
        socket.off('error');
      };
    }
  }, [socket, isConnected, roomId, user, navigate]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (newMessage.trim() && socket && isConnected) {
      console.log('Sending message:', newMessage.trim());
      
      const message = {
        text: newMessage.trim(),
        user: user,
        roomId: roomId
      };
      
      socket.emit('sendMessage', message);
      setNewMessage('');
    }
  };

  const handleEndStream = async () => {
    if (socket && isConnected && isAdmin) {
      const confirmed = window.confirm('Are you sure you want to end this stream? This will remove all participants.');
      if (confirmed) {
        socket.emit('endStream', { roomId });
        navigate('/dashboard');
      }
    }
  };

  const handleLeaveRoom = async () => {
    if (socket && isConnected) {
      socket.emit('leaveRoom', { roomId, user });
      navigate('/dashboard');
    }
  };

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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center max-w-sm w-full">
          <div className="text-red-600 text-xl mb-4">⚠️ Error</div>
          <p className="text-gray-600 mb-4 text-sm">{error}</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="btn-primary w-full"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center max-w-sm w-full">
          <div className="text-gray-600 text-xl mb-4">Room not found</div>
          <button
            onClick={() => navigate('/dashboard')}
            className="btn-primary w-full"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile-First Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-16">
            <div className="flex items-center space-x-2 sm:space-x-4 min-w-0 flex-1">
              <button
                onClick={() => navigate('/dashboard')}
                className="text-gray-600 hover:text-gray-900 flex-shrink-0"
              >
                ←
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="text-sm sm:text-xl font-semibold text-gray-900 truncate">{room.title}</h1>
                <p className="text-xs sm:text-sm text-gray-600 truncate">
                  {isAdmin ? 'You are hosting' : `Hosted by ${room.admin?.displayName || room.admin?.username}`}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4 flex-shrink-0">
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                🔴 Live
              </span>
              <span className="text-xs sm:text-sm text-gray-600 hidden sm:inline">
                {participants.length} participant{participants.length !== 1 ? 's' : ''}
              </span>
              <span className="text-xs sm:text-sm text-gray-600 sm:hidden">
                {participants.length}
              </span>
              {isAdmin ? (
                <button
                  onClick={handleEndStream}
                  className="btn-secondary text-red-600 hover:bg-red-50 text-xs sm:text-sm px-2 sm:px-3 py-1 sm:py-2"
                >
                  End
                </button>
              ) : (
                <button
                  onClick={handleLeaveRoom}
                  className="btn-secondary text-xs sm:text-sm px-2 sm:px-3 py-1 sm:py-2"
                >
                  Leave
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* Mobile Layout - Stacked */}
        <div className="flex flex-col lg:grid lg:grid-cols-4 gap-4 sm:gap-6 h-[calc(100vh-120px)] sm:h-[calc(100vh-200px)]">
          {/* Chat Section - Full width on mobile, 3/4 on desktop */}
          <div className="lg:col-span-3 flex flex-col h-full">
            <div className="card h-full flex flex-col">
              <div className="flex items-center justify-between mb-3 sm:mb-4">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900">Live Chat</h2>
                <div className="flex items-center space-x-2">
                  <div className="text-xs sm:text-sm text-gray-500">
                    {messages.length} msg{messages.length !== 1 ? 's' : ''}
                  </div>
                  {/* Mobile Participants Toggle */}
                  <button
                    onClick={() => setShowParticipants(!showParticipants)}
                    className="lg:hidden text-gray-600 hover:text-gray-900 text-sm"
                  >
                    👥 {participants.length}
                  </button>
                </div>
              </div>
              
              {/* Messages */}
              <div 
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto space-y-2 sm:space-y-3 mb-3 sm:mb-4 pr-1 sm:pr-2"
              >
                {messages.length === 0 ? (
                  <div className="text-center text-gray-500 py-6 sm:py-8">
                    <div className="text-3xl sm:text-4xl mb-2">💬</div>
                    <p className="text-sm sm:text-base">No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.user?.uid === user.uid ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-xs lg:max-w-md px-3 sm:px-4 py-2 rounded-lg ${
                          message.user?.uid === user.uid
                            ? 'bg-primary-600 text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        <div className="text-xs sm:text-sm font-medium mb-1">
                          {message.user?.displayName || message.user?.username || 'Unknown'}
                          {message.user?.uid === room.admin?.uid && (
                            <span className="ml-1 text-xs">👑</span>
                          )}
                        </div>
                        <div className="text-sm sm:text-base break-words">{message.text}</div>
                        <div className={`text-xs mt-1 ${
                          message.user?.uid === user.uid ? 'text-primary-100' : 'text-gray-500'
                        }`}>
                          {message.timestamp ? new Date(message.timestamp).toLocaleTimeString() : 'Now'}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>
              
              {/* Message Input */}
              <form onSubmit={handleSendMessage} className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message..."
                  className="flex-1 input-field text-sm sm:text-base"
                  disabled={!isConnected}
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || !isConnected}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed px-3 sm:px-4 text-sm sm:text-base"
                >
                  Send
                </button>
              </form>
            </div>
          </div>

          {/* Participants Sidebar - Hidden on mobile by default, shown on desktop */}
          <div className={`lg:col-span-1 ${showParticipants ? 'block' : 'hidden lg:block'}`}>
            <div className="card h-full">
              <div className="flex items-center justify-between mb-3 sm:mb-4">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">Participants</h3>
                <button
                  onClick={() => setShowParticipants(false)}
                  className="lg:hidden text-gray-600 hover:text-gray-900 text-sm"
                >
                  ✕
                </button>
              </div>
              <div className="space-y-2 sm:space-y-3 max-h-60 sm:max-h-none overflow-y-auto">
                {participants.map((participant) => (
                  <div
                    key={participant.uid}
                    className="flex items-center space-x-2 sm:space-x-3 p-2 rounded-lg bg-gray-50"
                  >
                    <div className="w-6 h-6 sm:w-8 sm:h-8 bg-primary-600 rounded-full flex items-center justify-center text-white text-xs sm:text-sm font-medium flex-shrink-0">
                      {participant.photoURL ? (
                        <img 
                          src={participant.photoURL} 
                          alt="Profile" 
                          className="w-6 h-6 sm:w-8 sm:h-8 rounded-full object-cover"
                        />
                      ) : (
                        (participant.displayName || participant.username).charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                        {participant.displayName || participant.username}
                        {participant.uid === room.admin?.uid && (
                          <span className="ml-1 text-xs text-primary-600">👑</span>
                        )}
                      </p>
                      <p className="text-xs text-gray-500">Online</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LiveRoom;
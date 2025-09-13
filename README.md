# LiveStream Frontend

A clean and subtle React application for live streaming with real-time chat functionality.

## Features

- **User Authentication**: Sign up and sign in functionality
- **Live Streaming**: Users can go live and create rooms
- **Real-time Chat**: Chat with participants in live rooms
- **Room Management**: Join existing rooms or create new ones
- **Clean UI**: Modern, subtle design with Tailwind CSS

## Getting Started

### Prerequisites

- Node.js (version 14 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

3. Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

## Project Structure

```
src/
├── components/
│   ├── AuthPage.js          # Authentication page
│   ├── Dashboard.js         # Main dashboard with rooms
│   └── LiveRoom.js          # Live room with chat
├── contexts/
│   ├── AuthContext.js       # Authentication context
│   └── SocketContext.js     # Socket.io context (mock)
└── App.js                   # Main app component
```

## How to Use

1. **Sign Up/Sign In**: Create an account or sign in with existing credentials
2. **Go Live**: Click "Go Live Now" to start a live stream with chat
3. **Create Room**: Create a custom room with a specific title
4. **Join Rooms**: Browse and join active rooms to chat with other users
5. **Chat**: Send and receive messages in real-time within rooms

## Technology Stack

- React 18
- React Router DOM
- Tailwind CSS
- Socket.io Client (mock implementation)
- Context API for state management

## Note

This is a frontend-only implementation with mock socket functionality. For production use, you would need to implement a backend server with Socket.io for real-time communication.

## Future Enhancements

- Video streaming integration
- User profiles and avatars
- Message reactions and emojis
- Room categories and search
- Push notifications
- Mobile responsiveness improvements

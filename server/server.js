import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config();

import app from './app.js';
import { connectDB } from './config/db.js';
import { webEngine } from './engines/web/webEngine.js';
import { taskScheduler } from './engines/os/taskScheduler.js';
import { searchEngine } from './engines/daa/searchEngine.js';
import { registerBackgroundWorkers } from './workers/taskWorker.js';
import { seedData } from './scripts/seed.js';
import { User } from './models/User.js';

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// Setup Socket.IO with permissive LAN / mobile hotspot CORS
const io = new SocketIOServer(server, {
  cors: {
    origin: (origin, callback) => callback(null, true),
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Attach Socket.IO to Web Engine
webEngine.attachSocketIO(io);

// Socket.IO event handling
io.on('connection', (socket) => {
  // Join user's personal notification room
  socket.on('join_user', (userId) => {
    if (userId) {
      socket.join(`user_${userId}`);
    }
  });

  // Join group chat room
  socket.on('join_group', (groupId) => {
    if (groupId) {
      socket.join(`group_${groupId}`);
    }
  });

  // Leave group chat room
  socket.on('leave_group', (groupId) => {
    if (groupId) {
      socket.leave(`group_${groupId}`);
    }
  });

  socket.on('disconnect', () => {
    // disconnected
  });
});

// Startup bootstrap sequence
const startServer = async () => {
  try {
    // 1. Connect MongoDB via DBMS Engine
    await connectDB();

    // Auto-seed initial data if database is empty
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('[DBMS Engine] Empty database detected. Seeding initial academic records...');
      await seedData();
    }

    // 2. Register OS Engine background tasks & start scheduler
    registerBackgroundWorkers();
    taskScheduler.start();

    // 3. Initialize DAA Inverted Index & Autocomplete Trie
    await searchEngine.initialize();

    // 4. Start HTTP & WebSocket server
    server.listen(PORT, () => {
      console.log(`=======================================================`);
      console.log(`  UCISP Core Server running on port ${PORT}`);
      console.log(`  Frontend Origin: ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
      console.log(`  OS Engine (Task Scheduler): ACTIVE`);
      console.log(`  DBMS Engine (Mongoose Persistence): CONNECTED`);
      console.log(`  DAA Engine (Inverted Index & Trie): INITIALIZED`);
      console.log(`  Web Engine (REST & Socket.IO): LISTENING`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('Fatal server boot error:', err);
    process.exit(1);
  }
};

startServer();

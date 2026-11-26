import mongoose from 'mongoose';
import dns from 'node:dns';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoMemoryServer = null;

export const connectDB = async () => {
  let uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ucisp';

  // Ensure database name is present if URI ends with /
  if (uri.endsWith('/')) {
    uri = `${uri}ucisp?retryWrites=true&w=majority`;
  }

  // If using SRV connection string (e.g. Atlas), configure reliable public DNS servers for Windows SRV resolution
  if (uri.startsWith('mongodb+srv://')) {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch {
      // ignore if not permitted in environment
    }
  }

  const isRemote = uri.includes('mongodb+srv') || !uri.includes('127.0.0.1');

  try {
    // Attempt standard/remote connection
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: isRemote ? 10000 : 3000,
    });
    console.log(`[DBMS Engine] Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    console.warn(`[DBMS Engine] Primary MongoDB at ${uri.replace(/:([^:@]+)@/, ':****@')} unreachable (${err.message}). Initializing in-process MongoDB engine...`);
    try {
      mongoMemoryServer = await MongoMemoryServer.create();
      const memoryUri = mongoMemoryServer.getUri();
      await mongoose.connect(memoryUri);
      console.log(`[DBMS Engine] Connected to in-process MongoDB engine at ${memoryUri}`);
    } catch (innerErr) {
      console.error('[DBMS Engine] Critical failure initializing database:', innerErr);
      process.exit(1);
    }
  }

  mongoose.connection.on('error', (err) => {
    console.error('[DBMS Engine] Database runtime error:', err);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DBMS Engine] Database disconnected');
  });

  return mongoose.connection;
};

export const closeDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
  }
};

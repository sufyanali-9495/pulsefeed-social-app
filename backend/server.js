require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const createApp = require('./src/app');

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    console.error('[Startup Error] JWT_SECRET must be set (minimum 16 characters).');
    process.exit(1);
  }

  await connectDB(process.env.MONGODB_URI);
  console.log('[DB] Connected to MongoDB successfully.');

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
  });

  const shutdown = (signal) => {
    console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[Startup Error]', err.message);
  process.exit(1);
});

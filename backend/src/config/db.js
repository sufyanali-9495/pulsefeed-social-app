const mongoose = require('mongoose');

/**
 * Establishes a Mongoose connection to MongoDB.
 * Uses autoIndex in development/test and keeps pooling tuned for Atlas free tier.
 */
async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is required.');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });

  return mongoose.connection;
}

module.exports = connectDB;

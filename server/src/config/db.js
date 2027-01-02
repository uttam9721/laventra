const mongoose = require('mongoose');
const { env } = require('./env');
const { logger } = require('./logger');

async function connectDB(uri = env.MONGODB_URI) {
  mongoose.set('strictQuery', true);
  const options = {
    autoIndex: true,
    serverSelectionTimeoutMS: 30000,
    connectTimeoutMS: 30000,
    socketTimeoutMS: 45000,
  };

  let lastError;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      await mongoose.connect(uri, options);
      logger.info(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
      return;
    } catch (err) {
      lastError = err;
      logger.warn(`MongoDB connection attempt ${attempt} failed: ${err.message}`);
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  }
  throw lastError;
}

async function disconnectDB() {
  await mongoose.disconnect();
  logger.info('MongoDB disconnected cleanly');
}

module.exports = { connectDB, disconnectDB };

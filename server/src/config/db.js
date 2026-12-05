const mongoose = require('mongoose');
const { env } = require('./env');
const { logger } = require('./logger');

async function connectDB(uri = env.MONGODB_URI) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 8000,
  });
  logger.info(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

async function disconnectDB() {
  await mongoose.disconnect();
  logger.info('MongoDB disconnected cleanly');
}

module.exports = { connectDB, disconnectDB };

const http = require('http');
const { Server } = require('socket.io');
const { createApp } = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const { env } = require('./config/env');
const { logger } = require('./config/logger');
const Payment = require('./models/Payment.model');
const { registerChatSocket } = require('./sockets/chat.socket');
const { startSubscriptionExpiryScheduler } = require('./jobs/subscriptionExpiry.job');

async function bootstrap() {
  await connectDB();
  await Payment.collection.dropIndex('stripePaymentIntentId_1').catch(() => {});
  await Payment.syncIndexes().catch(() => {});

  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(','),
      credentials: true,
    },
  });

  app.set('io', io);
  registerChatSocket(io);
  startSubscriptionExpiryScheduler();

  server.listen(env.PORT, '0.0.0.0', () => {
    logger.info(`LAVENTRA API listening on http://0.0.0.0:${env.PORT}/api/v1`);
    logger.info(
      `Twilio mode: ${
        env.hasTwilioVerify
          ? 'Twilio Verify API'
          : env.hasTwilioSms
            ? 'Twilio Programmable SMS'
            : `Local Dev Fallback (OTP=${env.DEV_OTP_CODE})`
      }`,
    );
    if (env.twilioConfigError) {
      logger.error('Twilio configuration issue', { issue: env.twilioConfigError });
    }
    logger.info(
      `Payment mode: ${
        env.hasCashfree
          ? `Cashfree (${env.CASHFREE_ENV})`
          : 'Local Test Fallback'
      }`,
    );
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    io.close();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error('Fatal server startup failure', { message: err.message });
  process.exit(1);
});

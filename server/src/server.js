import http from 'http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import Payment from './models/Payment.model.js';
import { registerChatSocket } from './sockets/chat.socket.js';
import { startSubscriptionExpiryScheduler } from './jobs/subscriptionExpiry.job.js';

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
      `Email OTP mode: ${env.RESEND_API_KEY ? 'Resend API' : 'Not configured'}`,
    );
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

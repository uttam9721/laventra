import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import swaggerSpec from './config/swagger.js';
import { cashfreeWebhook } from './controllers/subscriptionNotification.controller.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';
import { UPLOAD_DIR } from './middlewares/upload.middleware.js';
import apiRoutes from './routes/index.js';

function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(','),
      credentials: true,
    }),
  );
  app.use(compression());

  // Cashfree webhook requires raw body for signature verification before express.json()
  app.post(
    '/api/v1/subscriptions/webhook',
    express.raw({ type: 'application/json' }),
    cashfreeWebhook,
  );

  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ limit: '15mb', extended: true }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('short'));
  }

  app.use('/uploads', express.static(UPLOAD_DIR));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.use('/api/v1', apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export { createApp };
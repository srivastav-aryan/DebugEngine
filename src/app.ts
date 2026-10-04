import express from 'express';
import pinoHttp from 'pino-http';
import logger from './utils/logger';
import productRoutes from './routes/product.routes';
import orderRoutes from './routes/order.routes';
import analyticsRoutes from './routes/analytics.routes';
import { errorHandler } from './middleware/errorHandler';

import { randomUUID } from 'node:crypto';
import { requestContext } from './utils/context';

const app: express.Application = express();

// ─── Distributed Tracing Context Middleware ────────────────────────────────
// Extracts existing incoming correlation ID or generates a standard UUID v4.
// Propagates it through AsyncLocalStorage and echoes it in the response headers.
app.use((req, res, next) => {
  const correlationId =
    (req.headers['x-correlation-id'] as string) ||
    (req.headers['x-request-id'] as string) ||
    randomUUID();

  res.setHeader('x-correlation-id', correlationId);

  requestContext.run({ correlationId }, () => {
    next();
  });
});

// ─── HTTP Request Logging ───────────────────────────────────────────────────
app.use(
  pinoHttp({
    logger,
    genReqId: (req) =>
      (req.headers['x-correlation-id'] as string) ||
      (req.headers['x-request-id'] as string) ||
      randomUUID(),
    // Filter out health checks to prevent log spam in production
    autoLogging: {
      ignore: (req) => req.url === '/health',
    },
    customLogLevel: (_req, res, err) => {
      if (res.statusCode >= 500 || err) return 'error';
      if (res.statusCode >= 400) return 'warn';
      return 'info';
    },
    customSuccessMessage: (req, res) =>
      `${req.method} ${req.url} completed with ${res.statusCode}`,
    customErrorMessage: (req, res) =>
      `${req.method} ${req.url} failed with ${res.statusCode}`,
  })
);

// ─── Body parser ────────────────────────────────────────────────────────────
app.use(express.json());

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/analytics', analyticsRoutes);

// ─── Health check ───────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Global error handler (must be registered last) ─────────────────────────
app.use(errorHandler);

export default app;

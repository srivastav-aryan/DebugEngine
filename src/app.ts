import express from 'express';
import pinoHttp from 'pino-http';
import logger from './utils/logger';
import productRoutes from './routes/product.routes';
import orderRoutes from './routes/order.routes';
import analyticsRoutes from './routes/analytics.routes';
import { errorHandler } from './middleware/errorHandler';

const app: express.Application = express();

// ─── HTTP Request Logging ───────────────────────────────────────────────────
// / This automatically logs every incoming request and outgoing response.
// It also attaches the logger to req.log with a unique request ID.
app.use(pinoHttp({ logger }));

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

import pino from 'pino';

// Define the environment. Defaults to 'development' if not set.
const env = process.env.NODE_ENV || 'development';

// In development, we want human-readable, colored output in the terminal.
// In production, we want raw JSON for tools like Loki to ingest.
const transport = env === 'development'
  ? {
      target: 'pino-pretty',
      options: {
        colorize: true,
        // Translate time to a human readable format
        translateTime: 'SYS:standard',
        // Ignore certain fields in the pretty output to reduce noise
        ignore: 'pid,hostname',
      },
    }
  : undefined;

import { requestContext } from './context';

// Create the centralized logger instance
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: {
    service: process.env.SERVICE_NAME || 'engineroom',
    environment: env,
  },
  // Automatically inject correlationId into EVERY log produced anywhere in the app
  mixin() {
    const store = requestContext.getStore();
    return store?.correlationId ? { correlationId: store.correlationId } : {};
  },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'password',
      'creditCard',
      'secret',
    ],
    censor: '[REDACTED]',
  },
  serializers: {
    err: pino.stdSerializers.err,
  },
  // In production, setting transport to undefined means Pino writes raw JSON directly to stdout
  transport,
});

export default logger;

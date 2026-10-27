import pino from 'pino';
import { Writable } from 'node:stream';
import { logs, SeverityNumber, context, trace } from '@opentelemetry/api';
import { requestContext } from './context';

// Define the environment. Defaults to 'development' if not set.
const env = process.env.NODE_ENV || 'development';
const serviceName = process.env.SERVICE_NAME || 'engineroom-api';

function mapPinoLevelToSeverity(level: number): { severityNumber: SeverityNumber; severityText: string } {
  if (level >= 60) return { severityNumber: SeverityNumber.FATAL, severityText: 'FATAL' };
  if (level >= 50) return { severityNumber: SeverityNumber.ERROR, severityText: 'ERROR' };
  if (level >= 40) return { severityNumber: SeverityNumber.WARN, severityText: 'WARN' };
  if (level >= 30) return { severityNumber: SeverityNumber.INFO, severityText: 'INFO' };
  if (level >= 20) return { severityNumber: SeverityNumber.DEBUG, severityText: 'DEBUG' };
  return { severityNumber: SeverityNumber.TRACE, severityText: 'TRACE' };
}

function createOtelLogStream(): Writable {
  let otelLogger: ReturnType<typeof logs.getLogger> | null = null;

  return new Writable({
    write(chunk: any, encoding: BufferEncoding, callback: (error?: Error | null) => void) {
      try {
        if (!otelLogger) {
          otelLogger = logs.getLogger(serviceName);
        }

        const raw = typeof chunk === 'string' ? chunk : chunk.toString();
        // Also echo to stdout so container stdout logs still show raw JSON
        process.stdout.write(raw.endsWith('\n') ? raw : raw + '\n');

        const data = JSON.parse(raw);
        const { level, time, msg, trace_id, span_id, trace_flags, ...rest } = data;
        const { severityNumber, severityText } = mapPinoLevelToSeverity(typeof level === 'number' ? level : 30);

        const activeContext = context.active();
        const activeSpan = trace.getSpan(activeContext);
        const spanContext = activeSpan?.spanContext();

        const attributes: Record<string, any> = {
          ...rest,
          'service.name': serviceName,
          environment: rest.environment || env,
        };

        if (trace_id || spanContext?.traceId) {
          attributes.trace_id = trace_id || spanContext?.traceId;
        }
        if (span_id || spanContext?.spanId) {
          attributes.span_id = span_id || spanContext?.spanId;
        }
        if (rest.correlationId) {
          attributes.correlationId = rest.correlationId;
        }

        otelLogger.emit({
          severityNumber,
          severityText,
          body: msg || (typeof data.body === 'string' ? data.body : JSON.stringify(rest)),
          timestamp: typeof time === 'number' ? time : Date.now(),
          attributes,
          context: activeContext,
        });
      } catch (err) {
        // fail-safe so logging never crashes application
      }
      callback();
    },
  });
}

// In development, we want human-readable, colored output in the terminal.
// In production, we send logs directly to OTel via our custom OTel bridge stream.
const stream = env === 'development' ? undefined : createOtelLogStream();
const transport =
  env === 'development'
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      }
    : undefined;

// Create the centralized logger instance
const pinoOptions: pino.LoggerOptions = {
  level: process.env.LOG_LEVEL || 'info',
  base: {
    service: serviceName,
    environment: env,
  },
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
  transport,
};

const logger = stream ? pino(pinoOptions, stream) : pino(pinoOptions);

export default logger;

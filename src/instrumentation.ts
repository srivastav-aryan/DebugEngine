import { NodeSDK } from '@opentelemetry/sdk-node';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { BatchLogRecordProcessor } from '@opentelemetry/sdk-logs';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

// Exporters read OTEL_EXPORTER_OTLP_ENDPOINT from the environment and
// automatically append the correct signal path (/v1/traces, /v1/metrics, /v1/logs).
// Set OTEL_EXPORTER_OTLP_ENDPOINT=http://alloy:4318 in Docker,
// or http://localhost:4318 when running outside of Docker (see .env.example).
const traceExporter = new OTLPTraceExporter();
const metricExporter = new OTLPMetricExporter();
const logExporter = new OTLPLogExporter();

const sdk = new NodeSDK({
  serviceName: process.env.SERVICE_NAME || 'engineroom-api',
  traceExporter,
  metricReaders: [
    new PeriodicExportingMetricReader({
      exporter: metricExporter,
      exportIntervalMillis: 15_000, // Push metrics every 15s — matches Prometheus scrape interval
    }),
  ],
  logRecordProcessors: [
    new BatchLogRecordProcessor({
      exporter: logExporter,
      scheduledDelayMillis: 5_000,   // Flush log batches every 5s (SDK default)
      maxExportBatchSize: 512,
    }),
  ],
  instrumentations: [
    getNodeAutoInstrumentations({
      // We are enabling auto-instrumentation for HTTP, Express, Mongo, Redis
      '@opentelemetry/instrumentation-fs': { enabled: false }, // disable noisy fs calls
      '@opentelemetry/instrumentation-pino': { enabled: false }, // avoid duplicate log records since Pino exports via OTel bridge
    }),
  ],
});

sdk.start();

// Graceful shutdown — handles both container stop (SIGTERM) and local Ctrl+C (SIGINT).
// Without this, the last batch of buffered metrics/logs/traces is silently dropped.
const shutdown = () => {
  sdk
    .shutdown()
    .then(() => console.log('OTel SDK terminated'))
    .catch((error: unknown) => console.error('Error terminating OTel SDK', error))
    .finally(() => process.exit(0));
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

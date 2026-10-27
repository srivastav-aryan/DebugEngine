import { NodeSDK } from '@opentelemetry/sdk-node';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { BatchLogRecordProcessor } from '@opentelemetry/sdk-logs';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

// Destination: Alloy receives OTLP/HTTP metrics at :4318/v1/metrics
const metricExporter = new OTLPMetricExporter({
  url: process.env.OTEL_EXPORTER_OTLP_METRICS_ENDPOINT || 'http://alloy:4318/v1/metrics',
});

// Destination: Alloy receives OTLP/HTTP logs at :4318/v1/logs
const logExporter = new OTLPLogExporter({
  url: process.env.OTEL_EXPORTER_OTLP_LOGS_ENDPOINT || 'http://alloy:4318/v1/logs',
});

// Destination: Alloy receives OTLP/HTTP traces at :4318/v1/traces
const traceExporter = new OTLPTraceExporter({
  url: process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT || 'http://alloy:4318/v1/traces',
});

const sdk = new NodeSDK({
  serviceName: process.env.SERVICE_NAME || 'engineroom-api',
  traceExporter,
  metricReaders: [
    new PeriodicExportingMetricReader({
      exporter: metricExporter,
      exportIntervalMillis: 5000, // Push metrics to Alloy every 5 seconds
    }),
  ],
  logRecordProcessors: [
    new BatchLogRecordProcessor({
      exporter: logExporter,
      scheduledDelayMillis: 1000,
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

// Graceful shutdown
process.on('SIGTERM', () => {
  sdk.shutdown()
    .then(() => console.log('OTel SDK terminated'))
    .catch((error: unknown) => console.error('Error terminating OTel SDK', error))
    .finally(() => process.exit(0));
});

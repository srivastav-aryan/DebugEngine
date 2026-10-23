import { NodeSDK } from '@opentelemetry/sdk-node';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

// Destination: Alloy receives OTLP/HTTP metrics at :4318/v1/metrics
const metricExporter = new OTLPMetricExporter({
  url: process.env.OTEL_EXPORTER_OTLP_METRICS_ENDPOINT || 'http://alloy:4318/v1/metrics',
});

const sdk = new NodeSDK({
  serviceName: process.env.SERVICE_NAME || 'engineroom-api',
  metricReaders: [
    new PeriodicExportingMetricReader({
      exporter: metricExporter,
      exportIntervalMillis: 5000, // Push metrics to Alloy every 5 seconds
    }),
  ],
  instrumentations: [
    getNodeAutoInstrumentations({
      // We are enabling auto-instrumentation for HTTP & Express metrics
      '@opentelemetry/instrumentation-fs': { enabled: false }, // disable noisy fs calls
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

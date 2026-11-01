import { Job, Worker } from 'bullmq';
import { propagation, ROOT_CONTEXT, trace, SpanStatusCode } from '@opentelemetry/api';
import { EMAIL_QUEUE_NAME, emailJobQueueData } from '../queues/emailNoti.queue';
import { sendOrderConfirmation } from '../services/notification.service';
import logger from '../utils/logger';

const tracer = trace.getTracer('email-notification-worker');

const redisUrl = new URL(
  process.env.REDIS_URL || process.env.REDIS_URI || 'redis://localhost:6379'
);

import { requestContext } from '../utils/context';

const startWorker = async (): Promise<void> => {
  const worker = new Worker<emailJobQueueData>(
    EMAIL_QUEUE_NAME,
    async (job: Job<emailJobQueueData>) => {
      const { correlationId, orderId, userId, traceHeaders } = job.data;
      const parentContext = propagation.extract(ROOT_CONTEXT, traceHeaders || {});

      await tracer.startActiveSpan('process emailQueue job', {}, parentContext, async (span) => {
        try {
          await requestContext.run({ correlationId }, async () => {
            const jobLogger = logger.child({
              jobId: job.id,
              service: 'email-notification-worker',
            });

            jobLogger.info({ orderId, userId }, 'Worker picked up order notification job');
            await sendOrderConfirmation(orderId, userId);
            jobLogger.info({ orderId }, 'Order confirmation sent successfully');
          });
        } catch (error) {
          span.recordException(error as Error);
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: (error as Error).message,
          });
          logger.error(
            { orderId, userId, err: error },
            'Order notification job processing failed'
          );
          throw error;
        } finally {
          span.end();
        }
      });
    },
    {
      connection: {
        host: redisUrl.hostname || 'localhost',
        port: parseInt(redisUrl.port || '6379', 10),
        username: redisUrl.username || undefined,
        password: redisUrl.password || undefined,
      },
      concurrency: 5,
    }
  );

  worker.on('completed', (job: Job) => {
    logger.info(
      { jobId: job.id, correlationId: job.data?.correlationId },
      'Job completed'
    );
  });

  worker.on('failed', (job: Job | undefined, err: Error) => {
    logger.error(
      { jobId: job?.id, correlationId: job?.data?.correlationId, err },
      'Job failed after attempts'
    );
  });

  worker.on('error', (err: Error) => {
    logger.error({ err }, 'Notification worker internal error');
  });

  // Graceful Shutdown on container/process stop
  const shutdown = async () => {
    logger.info('Shutting down notification worker gracefully...');
    await worker.close();
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  logger.info('Notification worker is running and waiting for jobs...');
};

startWorker().catch((err) => {
  logger.fatal({ err }, 'Worker fatal startup error');
  process.exit(1);
});

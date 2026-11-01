// ─── Notification Service ─────────────────────────────────────────────────
// Fake notifier — does NOT send real emails. Simulates external API latency
// with random delays to produce realistic p99 latency spikes in callers.
// ──────────────────────────────────────────────────────────────────────────

import logger from '../utils/logger';

/**
 * Simulates sending an order confirmation email.
 * NOTE: This does NOT send any real email. Instead it introduces a random
 * 200–600ms delay to simulate external API latency. This variability is
 * intentional — it will produce realistic p99 latency spikes in the
 * processOrder() call chain, since it is called synchronously inline.
 */
export async function sendOrderConfirmation(
  orderId: string,
  userId: string
): Promise<void> {
  const delay = Math.floor(Math.random() * 400) + 200; // 200–600ms
  logger.info(
    { orderId, userId, delayMs: delay },
    'Sending order confirmation (simulated latency)'
  );
  await new Promise<void>((resolve) => setTimeout(resolve, delay));

  // Intentional failure trigger: test distributed error tracing and Loki error logs across worker
  if (
    userId.includes('fail') ||
    userId.includes('error') ||
    orderId.includes('fail') ||
    process.env.SIMULATE_NOTIFICATION_FAILURE === 'true'
  ) {
    logger.error(
      { orderId, userId, provider: 'SendGrid' },
      'Third-party Notification Provider Error: 503 Service Unavailable (SendGrid/SMTP timeout)'
    );
    throw new Error(
      `Third-party Notification Provider Error: 503 Service Unavailable for order ${orderId}`
    );
  }

  logger.info({ orderId }, 'Confirmation sent');
}

/**
 * Simulates sending a low-stock alert for a product.
 * NOTE: Same pattern as above — random 100–300ms delay. No real notification
 * is sent. The latency adds up when called in loops.
 */
export async function sendStockAlert(productId: string): Promise<void> {
  const delay = Math.floor(Math.random() * 200) + 100; // 100–300ms
  logger.info(
    { productId, delayMs: delay },
    'Sending stock alert (simulated latency)'
  );
  await new Promise<void>((resolve) => setTimeout(resolve, delay));
}

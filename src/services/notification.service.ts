// ─── Notification Service ─────────────────────────────────────────────────
// Fake notifier — does NOT send real emails. Simulates external API latency
// with random delays to produce realistic p99 latency spikes in callers.
// ──────────────────────────────────────────────────────────────────────────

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
  console.log(
    `[notification] Sending confirmation for order ${orderId} to user ${userId} (simulated ${delay}ms latency)`
  );
  await new Promise<void>((resolve) => setTimeout(resolve, delay));
  console.log(`[notification] Confirmation sent for order ${orderId}`);
}

/**
 * Simulates sending a low-stock alert for a product.
 * NOTE: Same pattern as above — random 100–300ms delay. No real notification
 * is sent. The latency adds up when called in loops.
 */
export async function sendStockAlert(productId: string): Promise<void> {
  const delay = Math.floor(Math.random() * 200) + 100; // 100–300ms
  console.log(
    `[notification] Stock alert for product ${productId} (simulated ${delay}ms latency)`
  );
  await new Promise<void>((resolve) => setTimeout(resolve, delay));
}

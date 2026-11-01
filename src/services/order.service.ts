import mongoose from 'mongoose';
import { propagation, context } from '@opentelemetry/api';
import { Order } from '../models/order.model';
import { Product } from '../models/product.model';
import { reserveStock } from '../services/inventory.service';
import { emailQueue } from '../queues/emailNoti.queue';
import { IOrder, CreateOrderLineItem, OrderStatus } from '../types/index';
import logger from '../utils/logger';
import { getCorrelationId } from '../utils/context';

/**
 * Creates a new order within a MongoDB transaction.
 *
 * Steps:
 * 1. Start a MongoDB session and begin a transaction
 * 2. For each line item, verify product exists and fetch its current price
 * 3. Reserve stock for each line item (within the transaction)
 * 4. Create the Order document with all line items and total amount
 * 5. Commit the transaction
 *
 * If anything fails, the transaction is aborted and all changes are rolled back.
 */
export async function createOrder(
  userId: string,
  lineItems: CreateOrderLineItem[]
): Promise<IOrder> {
  // Step 1: start a MongoDB session for the transaction
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const orderLineItems: Array<{
      productId: mongoose.Types.ObjectId;
      quantity: number;
      priceAtOrder: number;
    }> = [];
    let totalAmount = 0;

    // Step 2: for each line item, verify the product and capture price
    for (const item of lineItems) {
      const product = await Product.findById(item.productId).session(session);

      if (!product) {
        throw new Error(`Product not found: ${item.productId}`);
      }

      if (product.stock < item.quantity) {
        throw new Error(
          `Insufficient stock for ${product.name}: have ${product.stock}, need ${item.quantity}`
        );
      }

      orderLineItems.push({
        productId: new mongoose.Types.ObjectId(item.productId),
        quantity: item.quantity,
        priceAtOrder: product.price,
      });

      totalAmount += product.price * item.quantity;
    }

    // Step 4: create the Order document within the transaction
    const [order] = await Order.create(
      [
        {
          userId: new mongoose.Types.ObjectId(userId),
          lineItems: orderLineItems,
          status: 'pending' as OrderStatus,
          totalAmount,
          statusHistory: [
            {
              status: 'pending' as OrderStatus,
              timestamp: new Date(),
            },
          ],
        },
      ],
      { session }
    );

    // Step 3: reserve stock for each line item within the transaction
    for (const item of orderLineItems) {
      await reserveStock(
        session,
        item.productId.toString(),
        (order._id as mongoose.Types.ObjectId).toString(),
        item.quantity
      );
    }

    // Step 5: commit the transaction — all changes become permanent
    await session.commitTransaction();
    logger.info({ orderId: order._id, userId }, 'Created order');

    return order;
  } catch (error) {
    // If anything failed, abort the transaction — all changes are rolled back
    await session.abortTransaction();
    throw error;
  } finally {
    // Always end the session, regardless of success or failure
    await session.endSession();
  }
}

/**
 * Processes an existing order through the fulfillment pipeline.
 *
 * NOTE: all steps are sequential and synchronous — this is intentional for
 * latency simulation. In a real system you'd use a queue. Here we deliberately
 * do everything inline in the request cycle so that:
 * - notification latency (200-600ms) adds directly to response time
 * - each stock update is sequential, not batched
 * - the total response time = sum of all steps
 * This makes the endpoint slow under any real load.
 */
export async function processOrder(
  orderId: string,
  simulateNotificationFailure?: boolean
): Promise<IOrder> {
  // Step 1: set status to processing
  const order = await Order.findByIdAndUpdate(
    orderId,
    {
      $set: { status: 'processing' as OrderStatus },
      $push: {
        statusHistory: {
          status: 'processing' as OrderStatus,
          timestamp: new Date(),
        },
      },
    },
    { new: true }
  );

  if (!order) {
    throw new Error(`Order not found: ${orderId}`);
  }

  // Step 2: send order confirmation in background via BullMQ (non-blocking)
  const traceHeaders: Record<string, string> = {};
  propagation.inject(context.active(), traceHeaders);

  await emailQueue.add(
    'send-order-confirmation',
    {
      orderId: (order._id as mongoose.Types.ObjectId).toString(),
      userId: simulateNotificationFailure ? 'user-fail-notification' : order.userId.toString(),
      correlationId: getCorrelationId() || 'unknown',
      traceHeaders,
    },
    {
      jobId: `order-confirmation-${order._id}-${Date.now()}`,
    }
  );

  logger.info({ orderId }, 'Enqueued order confirmation to BullMQ');

  // Step 3: update stock for each line item — done one by one, not batched
  for (const item of order.lineItems) {
    await Product.findByIdAndUpdate(item.productId, {
      $inc: { stock: -item.quantity },
    });
  }

  // Step 4: set status to fulfilled
  const fulfilledOrder = await Order.findByIdAndUpdate(
    orderId,
    {
      $set: { status: 'fulfilled' as OrderStatus },
      $push: {
        statusHistory: {
          status: 'fulfilled' as OrderStatus,
          timestamp: new Date(),
        },
      },
    },
    { new: true }
  );

  logger.info({ orderId }, 'Processed and fulfilled order');
  return fulfilledOrder!;
}

/**
 * Queries orders by their status.
 *
 * NOTE: querying on unindexed status field — this will do a full collection
 * scan on 100k orders. At volume, this will be noticeably slow.
 */
export async function getOrdersByStatus(status: string): Promise<IOrder[]> {
  // NOTE: querying on unindexed status field
  return Order.find({ status });
}

/**
 * Fetches all orders for a specific user, sorted by most recent first.
 * This query IS indexed ({ userId: 1, createdAt: -1 }) — correct implementation.
 */
export async function getUserOrders(userId: string): Promise<IOrder[]> {
  return Order.find({ userId }).sort({ createdAt: -1 });
}

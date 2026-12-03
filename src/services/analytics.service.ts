import { log } from 'node:console';
import { getRedisClient } from '../config/redis';
import { Order } from '../models/order.model';
import logger from '../utils/logger';
import { trace } from '@opentelemetry/api';

const tracer = trace.getTracer('analytics-service');

/**
 * Aggregates order revenue by product category using a multi-stage pipeline.
 *
 * Pipeline: $unwind lineItems → $lookup products → $unwind product →
 *           $group by category → $sort by total revenue desc
 *
 * NOTE: expensive aggregation — no indexes optimized for this pipeline,
 * will cause DB strain at volume. The $lookup stage does a full scan of
 * the products collection for each lineItem. At 100k orders × avg 3 line items,
 * this is extremely heavy.
 */
export async function getOrderSummaryByCategory(): Promise<
  Array<{
    category: string;
    totalRevenue: number;
    orderCount: number;
    itemsSold: number;
  }>
> {
  return tracer.startActiveSpan('analytics.getOrderSummaryByCategory', async (span) => {
    try {
      logger.info('Category summary pipeline started');

      console.log("random ass edit for seeing a change")
      const cache = getRedisClient();

      const data: string | null = await cache.get('analytics:category-summary');

      if (data) {
        logger.info({ source: 'cache' }, 'returned data from cache');
        return JSON.parse(data);
      }

      const results = await Order.aggregate([
        // Unwind lineItems so each becomes its own document
        { $unwind: '$lineItems' },
        // Lookup the product for each lineItem to get its category
        {
          $lookup: {
            from: 'products',
            localField: 'lineItems.productId',
            foreignField: '_id',
            as: 'product',
          },
        },
        // Unwind the product array (lookup returns array)
        { $unwind: '$product' },
        // Group by category and accumulate metrics
        {
          $group: {
            _id: '$product.category',
            totalRevenue: {
              $sum: {
                $multiply: ['$lineItems.quantity', '$lineItems.priceAtOrder'],
              },
            },
            orderCount: { $sum: 1 },
            itemsSold: { $sum: '$lineItems.quantity' },
          },
        },
        // Sort by total revenue descending
        { $sort: { totalRevenue: -1 } },
        // Rename _id to category for cleaner output
        {
          $project: {
            _id: 0,
            category: '$_id',
            totalRevenue: 1,
            orderCount: 1,
            itemsSold: 1,
          },
        },
      ]);

      await cache.set('analytics:category-summary', JSON.stringify(results), { EX: 40 });
      logger.info({ source: 'db' }, 'data stored in cache');
      logger.info('The aggregation pipeline is done');
      return results;
    } catch (err) {
      span.recordException(err as Error);
      throw err;
    } finally {
      span.end();
    }
  });
}

/**
 * Aggregates top products by total revenue.
 *
 * NOTE: another unoptimized aggregation. Unwinds all line items across 100k orders,
 * groups by productId, then looks up product names. No covering index exists.
 */
export async function getTopProductsByRevenue(limit: number): Promise<
  Array<{
    productId: string;
    productName: string;
    totalRevenue: number;
    totalQuantity: number;
  }>
> {
  const results = await Order.aggregate([
    { $unwind: '$lineItems' },
    {
      $group: {
        _id: '$lineItems.productId',
        totalRevenue: {
          $sum: {
            $multiply: ['$lineItems.quantity', '$lineItems.priceAtOrder'],
          },
        },
        totalQuantity: { $sum: '$lineItems.quantity' },
      },
    },
    { $sort: { totalRevenue: -1 } },
    { $limit: limit },
    // Lookup the product name for display
    {
      $lookup: {
        from: 'products',
        localField: '_id',
        foreignField: '_id',
        as: 'product',
      },
    },
    { $unwind: '$product' },
    {
      $project: {
        _id: 0,
        productId: '$_id',
        productName: '$product.name',
        totalRevenue: 1,
        totalQuantity: 1,
      },
    },
  ]);

  return results;
}

/**
 * Aggregates order counts and revenue by hour for the past N hours.
 *
 * NOTE: at 100k orders this will be noticeably slow without a proper time-series
 * index. The $match on createdAt doesn't have an optimal index, and the $group
 * by hour requires computing date parts for every document.
 */
export async function getHourlySales(hoursBack: number): Promise<
  Array<{
    hour: string;
    orderCount: number;
    totalRevenue: number;
  }>
> {
  const since = new Date(Date.now() - hoursBack * 60 * 60 * 1000);

  const results = await Order.aggregate([
    // Filter to only recent orders
    { $match: { createdAt: { $gte: since } } },
    // Group by hour
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%dT%H:00:00Z', date: '$createdAt' },
        },
        orderCount: { $sum: 1 },
        totalRevenue: { $sum: '$totalAmount' },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        hour: '$_id',
        orderCount: 1,
        totalRevenue: 1,
      },
    },
  ]);

  return results;
}

import mongoose from 'mongoose';
import { Product } from '../models/product.model';
import { InventoryReservation } from '../models/reservation.model';
import { IInventoryReservation } from '../types/index';
import logger from '../utils/logger';

/**
 * Reserves stock for a product within an existing transaction session.
 * Decrements product stock and creates an InventoryReservation document.
 * Both operations use the provided session so they are part of the caller's transaction.
 */
export async function reserveStock(
  session: mongoose.ClientSession,
  productId: string,
  orderId: string,
  quantity: number
): Promise<IInventoryReservation> {
  // Decrement stock atomically within the transaction
  const product = await Product.findOneAndUpdate(
    { _id: productId, stock: { $gte: quantity } },
    { $inc: { stock: -quantity } },
    { session, new: true }
  );

  if (!product) {
    throw new Error(
      `Insufficient stock for product ${productId} (requested ${quantity})`
    );
  }

  // Create reservation document within the same transaction
  const reservation = await InventoryReservation.create(
    [
      {
        orderId,
        productId,
        quantity,
        status: 'reserved',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes from now
      },
    ],
    { session }
  );

  return reservation[0];
}

/**
 * Finds all expired reservations (status 'reserved' and expiresAt < now),
 * restores the reserved stock back to each product, and marks reservations as 'released'.
 *
 * NOTE: queries on expiresAt with NO index — this will do a full collection
 * scan at volume. Intentional for debugging experiments.
 */
export async function releaseExpiredReservations(): Promise<number> {
  const now = new Date();

  // NOTE: no index on expiresAt — full collection scan at volume
  const expiredReservations = await InventoryReservation.find({
    status: 'reserved',
    expiresAt: { $lt: now },
  });

  let releasedCount = 0;

  for (const reservation of expiredReservations) {
    // Restore the stock back to the product
    await Product.updateOne(
      { _id: reservation.productId },
      { $inc: { stock: reservation.quantity } }
    );

    // Mark reservation as released
    await InventoryReservation.updateOne(
      { _id: reservation._id },
      { $set: { status: 'released' } }
    );

    releasedCount++;
  }

  logger.info({ releasedCount }, 'Released expired reservations');
  return releasedCount;
}

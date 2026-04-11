import { Product } from '../models/product.model';
import { InventoryReservation } from '../models/reservation.model';
import { IProduct } from '../types/index';

/**
 * Fetches ALL products and for each one queries the reservation count individually.
 *
 * NOTE: intentional N+1 — each product triggers a separate reservation count query.
 * This is Bug #1. At 500 products, this fires 501 queries (1 find + 500 counts).
 * The correct approach would be an aggregation with $lookup or a single
 * countDocuments grouped by productId, but we deliberately avoid that here.
 */
export async function getAllProducts(): Promise<
  Array<{ product: IProduct; activeReservations: number }>
> {
  // Query 1: fetch all products (no pagination — intentional)
  const products = await Product.find();

  const results: Array<{ product: IProduct; activeReservations: number }> = [];

  // NOTE: intentional N+1 - each product triggers a separate reservation count query.
  // This is Bug #1. With 500 products, this loop fires 500 individual count queries.
  for (const product of products) {
    const activeReservations = await InventoryReservation.countDocuments({
      productId: product._id,
      status: 'reserved',
    });
    results.push({ product, activeReservations });
  }

  return results;
}

/**
 * Fetches a single product by its _id. Correct implementation — no issues.
 */
export async function getProductById(id: string): Promise<IProduct | null> {
  return Product.findById(id);
}

/**
 * Searches products by a tag value.
 *
 * NOTE: no index on tags field — full collection scan at volume.
 * The tags field uses a multikey query but has no index defined,
 * so MongoDB must examine every document in the collection.
 */
export async function searchProductsByTag(tag: string): Promise<IProduct[]> {
  // NOTE: no index on tags field - full collection scan at volume
  return Product.find({ tags: tag });
}

/**
 * Atomically adjusts a product's stock by a delta value.
 * Uses $inc for atomic increment/decrement — correct implementation.
 */
export async function updateStock(
  productId: string,
  delta: number
): Promise<IProduct | null> {
  return Product.findByIdAndUpdate(
    productId,
    { $inc: { stock: delta } },
    { new: true }
  );
}

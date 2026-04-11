import { Schema, model } from 'mongoose';
import { IProduct, PRODUCT_CATEGORIES } from '../types/index';

const productSchema = new Schema<IProduct>({
  name: { type: String, required: true },
  category: {
    type: String,
    required: true,
    enum: PRODUCT_CATEGORIES,
  },
  price: { type: Number, required: true },
  stock: { type: Number, required: true, default: 0 },
  tags: { type: [String], default: [] },
  // NOTE: description is seeded with ~400 word lorem ipsum per product,
  // making each document intentionally heavy for query performance experiments.
  description: { type: String, required: true },
});

// Compound index for category + price queries
productSchema.index({ category: 1, price: 1 });

// NOTE: intentionally NO index on `tags` — will cause full collection scan
// when querying by tag. This missing index is Bug #2, to be discovered during debugging.

// NOTE: intentionally NO index on `name` — another missing index for debugging.

export const Product = model<IProduct>('Product', productSchema);

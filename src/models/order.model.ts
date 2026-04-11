import { Schema, model, Types } from 'mongoose';
import { IOrder, ILineItem, IStatusHistoryEntry } from '../types/index';

const lineItemSchema = new Schema<ILineItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true },
    priceAtOrder: { type: Number, required: true },
  },
  { _id: false }
);

const statusHistoryEntrySchema = new Schema<IStatusHistoryEntry>(
  {
    status: {
      type: String,
      required: true,
      enum: ['pending', 'processing', 'fulfilled', 'failed'],
    },
    timestamp: { type: Date, required: true, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    lineItems: { type: [lineItemSchema], required: true },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'processing', 'fulfilled', 'failed'],
      default: 'pending',
    },
    totalAmount: { type: Number, required: true },
    statusHistory: { type: [statusHistoryEntrySchema], default: [] },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Index for fetching a user's orders sorted by recency
orderSchema.index({ userId: 1, createdAt: -1 });

// NOTE: intentionally NO index on `status` alone — queries filtering by status
// will do a full collection scan on 100k orders. This is a deliberate performance trap.

export const Order = model<IOrder>('Order', orderSchema);

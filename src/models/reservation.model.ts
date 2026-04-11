import { Schema, model } from 'mongoose';
import { IInventoryReservation } from '../types/index';

const reservationSchema = new Schema<IInventoryReservation>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true },
    status: {
      type: String,
      required: true,
      enum: ['reserved', 'fulfilled', 'released'],
      default: 'reserved',
    },
    // NOTE: expiresAt is set to 15 minutes from creation. There is intentionally
    // NO index on this field — the cleanup query in inventory.service.ts will be
    // slow at volume. This is a deliberate performance trap.
    expiresAt: { type: Date, required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// NOTE: intentionally NO index on `expiresAt` — releaseExpiredReservations()
// will do a full collection scan looking for expired reservations.

export const InventoryReservation = model<IInventoryReservation>(
  'InventoryReservation',
  reservationSchema
);

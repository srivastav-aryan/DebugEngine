import { Types, Document } from 'mongoose';

// ─── User ───────────────────────────────────────────────────────────────────

export interface IUser extends Document {
  name: string;
  email: string;
  address: string;
  createdAt: Date;
}

// ─── Product ────────────────────────────────────────────────────────────────

export type ProductCategory =
  | 'electronics'
  | 'clothing'
  | 'books'
  | 'food'
  | 'sports'
  | 'home'
  | 'toys'
  | 'beauty'
  | 'automotive'
  | 'garden';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'electronics',
  'clothing',
  'books',
  'food',
  'sports',
  'home',
  'toys',
  'beauty',
  'automotive',
  'garden',
];

export interface IProduct extends Document {
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  tags: string[];
  description: string;
}

// ─── Order ──────────────────────────────────────────────────────────────────

export type OrderStatus = 'pending' | 'processing' | 'fulfilled' | 'failed';

export interface ILineItem {
  productId: Types.ObjectId;
  quantity: number;
  priceAtOrder: number;
}

export interface IStatusHistoryEntry {
  status: OrderStatus;
  timestamp: Date;
}

export interface IOrder extends Document {
  userId: Types.ObjectId;
  lineItems: ILineItem[];
  status: OrderStatus;
  totalAmount: number;
  statusHistory: IStatusHistoryEntry[];
  createdAt: Date;
}

// ─── Inventory Reservation ─────────────────────────────────────────────────

export type ReservationStatus = 'reserved' | 'fulfilled' | 'released';

export interface IInventoryReservation extends Document {
  orderId: Types.ObjectId;
  productId: Types.ObjectId;
  quantity: number;
  status: ReservationStatus;
  expiresAt: Date;
  createdAt: Date;
}

// ─── Request / Response Shapes ──────────────────────────────────────────────

export interface CreateOrderBody {
  userId: string;
  lineItems: {
    productId: string;
    quantity: number;
  }[];
}

export interface UpdateStockBody {
  delta: number;
}

// ─── Service Parameter Types ────────────────────────────────────────────────

export interface CreateOrderLineItem {
  productId: string;
  quantity: number;
}

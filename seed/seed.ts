import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../src/models/user.model';
import { Product } from '../src/models/product.model';
import { Order } from '../src/models/order.model';
import { InventoryReservation } from '../src/models/reservation.model';
import {
  PRODUCT_CATEGORIES,
  ProductCategory,
  OrderStatus,
} from '../src/types/index';

dotenv.config();

// ─── Configuration ──────────────────────────────────────────────────────────

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/engineroom';

const USER_COUNT = 10_000;
const PRODUCT_COUNT = 500;
const ORDER_COUNT = 100_000;
const BATCH_SIZE = 500;

// ─── Lorem Ipsum Generator ─────────────────────────────────────────────────
// ~400 words of lorem ipsum per product description, making each document
// intentionally heavy for query performance experiments.

const LOREM_PARAGRAPHS = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  'Curabitur pretium tincidunt lacus. Nulla gravida orci a odio. Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris. Integer in mauris eu nibh euismod gravida. Duis ac tellus et risus vulputate vehicula. Donec lobortis risus a elit. Etiam tempor. Ut ullamcorper, ligula ut dictum pharetra, nisi nunc fringilla magna, in commodo elit erat nec turpis. Ut pharetra auctor commodo.',
  'Praesent dapibus, neque id cursus faucibus, tortor neque egestas augue, eu vulputate magna eros eu erat. Aliquam erat volutpat. Nam dui mi, tincidunt quis, accumsan porttitor, facilisis luctus, metus. Phasellus ultrices nulla quis nibh. Quisque a lectus. Donec consectetuer ligula vulputate sem tristique cursus. Nam nulla quam, gravida non, commodo a, sodales sit amet, nisi.',
  'Pellentesque fermentum dolor. Aliquam quam lectus, facilisis auctor, ultrices ut, elementum vulputate, nunc. Sed adipiscing ornare risus. Morbi est est, blandit sit amet, sagittis vel, euismod vel, velit. Pellentesque egestas sem. Suspendisse commodo ullamcorper magna. Ut nulla. Vivamus bibendum, nulla ut congue fringilla, lorem ipsum ultricies risus, ut rutrum velit tortor vel purus.',
  'In hac habitasse platea dictumst. Proin ac nibh rutrum lectus rhoncus eleifend. Sed porttitor lectus nibh. Vivamus magna justo, lacinia eget consectetur sed, convallis at tellus. Cras ultricies ligula sed magna dictum porta. Mauris blandit aliquet elit, eget tincidunt nibh pulvinar a. Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae.',
];

function generateDescription(): string {
  // Combine multiple paragraphs to reach ~400 words
  return LOREM_PARAGRAPHS.join(' ');
}

// ─── Random Data Helpers ────────────────────────────────────────────────────

const FIRST_NAMES = [
  'James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda',
  'David', 'Elizabeth', 'William', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica',
  'Thomas', 'Sarah', 'Christopher', 'Karen', 'Aryan', 'Priya', 'Raj', 'Ananya',
  'Carlos', 'Maria', 'Yuki', 'Sakura', 'Wei', 'Min', 'Ahmed', 'Fatima',
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
  'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Patel', 'Kumar', 'Singh',
  'Kim', 'Tanaka', 'Wang', 'Li', 'Chen', 'Ali', 'Hassan',
];

const STREETS = [
  'Main St', 'Oak Ave', 'Elm St', 'Maple Dr', 'Pine Rd', 'Cedar Ln',
  'Walnut St', 'Birch Ave', 'Ash Rd', 'Willow Way', 'MG Road', 'Park Avenue',
];

const CITIES = [
  'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia',
  'San Antonio', 'San Diego', 'Dallas', 'Austin', 'Mumbai', 'Bangalore',
  'London', 'Tokyo', 'Berlin', 'Sydney', 'Toronto', 'Seoul',
];

const PRODUCT_NAMES: Record<ProductCategory, string[]> = {
  electronics: [
    'Wireless Headphones', 'Bluetooth Speaker', 'USB-C Hub', 'Mechanical Keyboard',
    'Gaming Mouse', 'Webcam HD', '4K Monitor', 'Portable SSD', 'Smart Watch',
    'Noise Cancelling Earbuds', 'Laptop Stand', 'Power Bank', 'LED Desk Lamp',
    'Wireless Charger', 'HDMI Cable',
  ],
  clothing: [
    'Cotton T-Shirt', 'Denim Jeans', 'Hoodie', 'Running Shoes', 'Baseball Cap',
    'Wool Sweater', 'Leather Belt', 'Linen Shirt', 'Cargo Pants', 'Sneakers',
    'Rain Jacket', 'Silk Scarf', 'Polo Shirt', 'Chino Shorts', 'Dress Socks',
  ],
  books: [
    'JavaScript: The Good Parts', 'Clean Code', 'Design Patterns', 'The Pragmatic Programmer',
    'System Design Interview', 'DDIA', 'Refactoring', 'Code Complete', 'SICP',
    'Algorithms', 'Database Internals', 'TCP/IP Illustrated', 'Linux Programming',
    'Node.js Design Patterns', 'MongoDB in Action',
  ],
  food: [
    'Organic Coffee Beans', 'Green Tea Pack', 'Dark Chocolate Bar', 'Mixed Nuts',
    'Protein Bars', 'Olive Oil', 'Basmati Rice', 'Quinoa Pack', 'Honey Jar',
    'Peanut Butter', 'Granola Mix', 'Dried Mangoes', 'Coconut Water', 'Trail Mix',
    'Herbal Tea Set',
  ],
  sports: [
    'Yoga Mat', 'Resistance Bands', 'Jump Rope', 'Foam Roller', 'Dumbbells Set',
    'Water Bottle', 'Running Armband', 'Tennis Racket', 'Soccer Ball', 'Boxing Gloves',
    'Cycling Gloves', 'Swim Goggles', 'Fitness Tracker', 'Gym Bag', 'Ankle Weights',
  ],
  home: [
    'Throw Pillow', 'Scented Candle', 'Wall Clock', 'Door Mat', 'Kitchen Scale',
    'Cutting Board', 'Cast Iron Pan', 'French Press', 'Storage Bins', 'Towel Set',
    'Shower Curtain', 'Plant Pot', 'Bookshelf', 'Table Lamp', 'Coaster Set',
  ],
  toys: [
    'LEGO Classic Set', 'Rubik\'s Cube', 'Board Game', 'RC Car', 'Building Blocks',
    'Puzzle 1000pc', 'Action Figure', 'Card Game', 'Plush Bear', 'Science Kit',
    'Art Supplies Set', 'Toy Train', 'Drone Mini', 'Nerf Blaster', 'Play-Doh Pack',
  ],
  beauty: [
    'Face Moisturizer', 'Sunscreen SPF50', 'Lip Balm', 'Hair Serum', 'Body Lotion',
    'Face Mask Pack', 'Eye Cream', 'Hand Cream', 'Vitamin C Serum', 'Face Cleanser',
    'Toner', 'Makeup Remover', 'Nail Polish Set', 'Perfume', 'Beard Oil',
  ],
  automotive: [
    'Dash Cam', 'Phone Mount', 'Car Charger', 'Tire Inflator', 'Jump Starter',
    'Seat Cushion', 'Steering Wheel Cover', 'Floor Mats', 'Air Freshener', 'Tool Kit',
    'Window Shade', 'Trunk Organizer', 'Oil Filter', 'Wiper Blades', 'LED Headlights',
  ],
  garden: [
    'Garden Hose', 'Pruning Shears', 'Seed Starter Kit', 'Compost Bin', 'Watering Can',
    'Garden Gloves', 'Solar Lights', 'Bird Feeder', 'Raised Bed Kit', 'Wheelbarrow',
    'Lawn Mower', 'Leaf Blower', 'Trowel Set', 'Potting Soil', 'Herb Garden Kit',
  ],
};

const TAG_POOL = [
  'sale', 'new', 'popular', 'trending', 'bestseller', 'limited', 'premium',
  'eco-friendly', 'handmade', 'organic', 'imported', 'clearance', 'featured',
  'gift-idea', 'bundle', 'refurbished', 'lightweight', 'durable', 'compact',
  'wireless', 'waterproof', 'portable', 'ergonomic', 'multi-pack',
];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomSubset<T>(arr: T[], min: number, max: number): T[] {
  const count = randomInt(min, max);
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

// ─── Seed Functions ─────────────────────────────────────────────────────────

async function seedUsers(): Promise<mongoose.Types.ObjectId[]> {
  console.log(`[seed] Seeding ${USER_COUNT} users...`);
  const userIds: mongoose.Types.ObjectId[] = [];
  const batches: Array<Record<string, unknown>>[] = [];
  let batch: Array<Record<string, unknown>> = [];

  for (let i = 0; i < USER_COUNT; i++) {
    const firstName = randomElement(FIRST_NAMES);
    const lastName = randomElement(LAST_NAMES);
    const id = new mongoose.Types.ObjectId();
    userIds.push(id);

    batch.push({
      _id: id,
      name: `${firstName} ${lastName}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${i}@example.com`,
      address: `${randomInt(1, 9999)} ${randomElement(STREETS)}, ${randomElement(CITIES)}`,
    });

    if (batch.length === BATCH_SIZE) {
      batches.push(batch);
      batch = [];
    }
  }
  if (batch.length > 0) batches.push(batch);

  for (let i = 0; i < batches.length; i++) {
    await User.insertMany(batches[i]);
    const count = (i + 1) * BATCH_SIZE;
    if (count % 1000 === 0 || i === batches.length - 1) {
      console.log(`[seed]   Users: ${Math.min(count, USER_COUNT)}/${USER_COUNT}`);
    }
  }

  return userIds;
}

async function seedProducts(): Promise<
  Array<{ id: mongoose.Types.ObjectId; price: number }>
> {
  console.log(`[seed] Seeding ${PRODUCT_COUNT} products...`);
  const productRefs: Array<{ id: mongoose.Types.ObjectId; price: number }> = [];
  const batch: Array<Record<string, unknown>> = [];
  const description = generateDescription();

  let productIndex = 0;
  for (const category of PRODUCT_CATEGORIES) {
    const productsPerCategory = PRODUCT_COUNT / PRODUCT_CATEGORIES.length; // 50 per category
    const categoryNames = PRODUCT_NAMES[category];

    for (let i = 0; i < productsPerCategory; i++) {
      const id = new mongoose.Types.ObjectId();
      const baseName = categoryNames[i % categoryNames.length];
      const variant = i >= categoryNames.length ? ` v${Math.floor(i / categoryNames.length) + 1}` : '';
      const price = parseFloat((Math.random() * 500 + 5).toFixed(2));

      productRefs.push({ id, price });

      batch.push({
        _id: id,
        name: `${baseName}${variant}`,
        category,
        price,
        stock: randomInt(50, 5000),
        tags: randomSubset(TAG_POOL, 1, 5),
        description,
      });

      productIndex++;
    }
  }

  // Insert in batches
  for (let i = 0; i < batch.length; i += BATCH_SIZE) {
    const slice = batch.slice(i, i + BATCH_SIZE);
    await Product.insertMany(slice);
    console.log(
      `[seed]   Products: ${Math.min(i + BATCH_SIZE, PRODUCT_COUNT)}/${PRODUCT_COUNT}`
    );
  }

  return productRefs;
}

async function seedOrders(
  userIds: mongoose.Types.ObjectId[],
  productRefs: Array<{ id: mongoose.Types.ObjectId; price: number }>
): Promise<Array<{ orderId: mongoose.Types.ObjectId; lineItems: Array<{ productId: mongoose.Types.ObjectId; quantity: number }> }>> {
  console.log(`[seed] Seeding ${ORDER_COUNT} orders...`);

  const statuses: OrderStatus[] = ['pending', 'processing', 'fulfilled', 'failed'];
  const statusWeights = [0.1, 0.05, 0.8, 0.05]; // most orders are fulfilled

  const orderMeta: Array<{
    orderId: mongoose.Types.ObjectId;
    lineItems: Array<{ productId: mongoose.Types.ObjectId; quantity: number }>;
  }> = [];

  let batch: Array<Record<string, unknown>> = [];

  for (let i = 0; i < ORDER_COUNT; i++) {
    const orderId = new mongoose.Types.ObjectId();
    const userId = randomElement(userIds);
    const lineItemCount = randomInt(1, 5);
    const lineItems: Array<{
      productId: mongoose.Types.ObjectId;
      quantity: number;
      priceAtOrder: number;
    }> = [];

    // Pick random products for this order's line items
    const selectedProducts = randomSubset(productRefs, lineItemCount, lineItemCount);
    let totalAmount = 0;

    for (const prod of selectedProducts) {
      const quantity = randomInt(1, 3);
      const priceAtOrder = prod.price;
      lineItems.push({
        productId: prod.id,
        quantity,
        priceAtOrder,
      });
      totalAmount += priceAtOrder * quantity;
    }

    // Determine status with weighted random
    const rand = Math.random();
    let cumulative = 0;
    let status: OrderStatus = 'fulfilled';
    for (let s = 0; s < statuses.length; s++) {
      cumulative += statusWeights[s];
      if (rand < cumulative) {
        status = statuses[s];
        break;
      }
    }

    // Create a somewhat realistic timestamp spread over the last 30 days
    const createdAt = new Date(
      Date.now() - randomInt(0, 30 * 24 * 60 * 60 * 1000)
    );

    // Build status history
    const statusHistory: Array<{ status: string; timestamp: Date }> = [
      { status: 'pending', timestamp: createdAt },
    ];
    if (status === 'processing' || status === 'fulfilled' || status === 'failed') {
      statusHistory.push({
        status: 'processing',
        timestamp: new Date(createdAt.getTime() + randomInt(1000, 60000)),
      });
    }
    if (status === 'fulfilled') {
      statusHistory.push({
        status: 'fulfilled',
        timestamp: new Date(
          createdAt.getTime() + randomInt(60000, 3600000)
        ),
      });
    }
    if (status === 'failed') {
      statusHistory.push({
        status: 'failed',
        timestamp: new Date(
          createdAt.getTime() + randomInt(60000, 3600000)
        ),
      });
    }

    batch.push({
      _id: orderId,
      userId,
      lineItems,
      status,
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      statusHistory,
      createdAt,
    });

    // Track for reservation seeding (last 20% of orders)
    if (i >= ORDER_COUNT * 0.8) {
      orderMeta.push({
        orderId,
        lineItems: lineItems.map((li) => ({
          productId: li.productId,
          quantity: li.quantity,
        })),
      });
    }

    if (batch.length === BATCH_SIZE) {
      await Order.insertMany(batch);
      batch = [];
      const count = i + 1;
      if (count % 5000 === 0) {
        console.log(`[seed]   Orders: ${count}/${ORDER_COUNT}`);
      }
    }
  }

  if (batch.length > 0) {
    await Order.insertMany(batch);
  }
  console.log(`[seed]   Orders: ${ORDER_COUNT}/${ORDER_COUNT}`);

  return orderMeta;
}

async function seedReservations(
  orderMeta: Array<{
    orderId: mongoose.Types.ObjectId;
    lineItems: Array<{ productId: mongoose.Types.ObjectId; quantity: number }>;
  }>
): Promise<void> {
  console.log(
    `[seed] Seeding reservations for ${orderMeta.length} recent orders...`
  );

  let batch: Array<Record<string, unknown>> = [];
  let totalReservations = 0;

  for (const order of orderMeta) {
    for (const item of order.lineItems) {
      // Mix of reservation statuses for realism
      const statusRoll = Math.random();
      let status: string;
      let expiresAt: Date;

      if (statusRoll < 0.6) {
        // 60% are reserved (still active)
        status = 'reserved';
        expiresAt = new Date(Date.now() + randomInt(1, 15) * 60 * 1000); // 1-15 min from now
      } else if (statusRoll < 0.85) {
        // 25% are fulfilled
        status = 'fulfilled';
        expiresAt = new Date(Date.now() - randomInt(1, 60) * 60 * 1000); // already past
      } else {
        // 15% are expired but not yet released (for the cleanup experiment)
        status = 'reserved';
        expiresAt = new Date(Date.now() - randomInt(1, 120) * 60 * 1000); // past = expired
      }

      batch.push({
        orderId: order.orderId,
        productId: item.productId,
        quantity: item.quantity,
        status,
        expiresAt,
      });

      totalReservations++;

      if (batch.length === BATCH_SIZE) {
        await InventoryReservation.insertMany(batch);
        batch = [];
        if (totalReservations % 5000 === 0) {
          console.log(
            `[seed]   Reservations: ${totalReservations}`
          );
        }
      }
    }
  }

  if (batch.length > 0) {
    await InventoryReservation.insertMany(batch);
  }
  console.log(`[seed]   Reservations: ${totalReservations} total`);
}

// ─── Main ───────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log('[seed] Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log(`[seed] Connected to ${MONGODB_URI}`);

  const startTime = Date.now();

  // Drop all collections first
  console.log('[seed] Dropping existing collections...');
  const collections = await mongoose.connection.db!.listCollections().toArray();
  for (const col of collections) {
    await mongoose.connection.db!.dropCollection(col.name);
  }
  console.log('[seed] Collections dropped.');

  // Seed in dependency order
  const userIds = await seedUsers();
  const productRefs = await seedProducts();
  const orderMeta = await seedOrders(userIds, productRefs);
  await seedReservations(orderMeta);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n[seed] ✅ Seeding complete in ${elapsed}s`);
  console.log(`[seed]   Users:        ${USER_COUNT.toLocaleString()}`);
  console.log(`[seed]   Products:     ${PRODUCT_COUNT.toLocaleString()}`);
  console.log(`[seed]   Orders:       ${ORDER_COUNT.toLocaleString()}`);
  console.log(`[seed]   Reservations: (for last 20% of orders)`);

  await mongoose.disconnect();
  console.log('[seed] Disconnected.');
}

main().catch((error) => {
  console.error('[seed] Fatal error:', error);
  process.exit(1);
});

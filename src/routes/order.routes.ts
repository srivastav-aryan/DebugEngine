import { Router, Request, Response, NextFunction } from 'express';
import {
  createOrder,
  processOrder,
  getOrdersByStatus,
  getUserOrders,
} from '../services/order.service';
import { CreateOrderBody } from '../types/index';

const router: Router = Router();

// POST /api/orders — create a new order (transactional)
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, lineItems } = req.body as CreateOrderBody;
    if (!userId || !lineItems || !Array.isArray(lineItems)) {
      res.status(400).json({ error: '"userId" and "lineItems" array are required' });
      return;
    }

    const order = await createOrder(userId, lineItems);
    res.status(201).json({ data: order });
  } catch (error) {
    next(error);
  }
});

// POST /api/orders/:id/process — process an order through fulfillment pipeline
router.post('/:id/process', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const correlationID =
      (req.id as string) ||
      (req.headers['x-correlation-id'] as string) ||
      `req-${Date.now()}`;
    const order = await processOrder(req.params.id, correlationID);
    res.json({ data: order });
  } catch (error) {
    next(error);
  }
});

// GET /api/orders/status/:status — get orders by status (unindexed query)
router.get('/status/:status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await getOrdersByStatus(req.params.status);
    res.json({ count: orders.length, data: orders });
  } catch (error) {
    next(error);
  }
});

// GET /api/orders/user/:userId — get orders for a user (indexed query)
router.get('/user/:userId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await getUserOrders(req.params.userId);
    res.json({ count: orders.length, data: orders });
  } catch (error) {
    next(error);
  }
});

export default router;

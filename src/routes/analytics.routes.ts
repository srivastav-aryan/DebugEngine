import { Router, Request, Response, NextFunction } from 'express';
import {
  getOrderSummaryByCategory,
  getTopProductsByRevenue,
  getHourlySales,
} from '../services/analytics.service';

const router: Router = Router();

// GET /api/analytics/category-summary — revenue by category (expensive aggregation)
router.get('/category-summary', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const summary = await getOrderSummaryByCategory();
    res.json({ data: summary });
  } catch (error) {
    next(error);
  }
});

// GET /api/analytics/top-products?limit= — top products by revenue
router.get('/top-products', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = parseInt(req.query.limit as string, 10) || 10;
    const products = await getTopProductsByRevenue(limit);
    res.json({ data: products });
  } catch (error) {
    next(error);
  }
});

// GET /api/analytics/hourly-sales?hoursBack= — hourly sales aggregation
router.get('/hourly-sales', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const hoursBack = parseInt(req.query.hoursBack as string, 10) || 24;
    const sales = await getHourlySales(hoursBack);
    res.json({ data: sales });
  } catch (error) {
    next(error);
  }
});

export default router;

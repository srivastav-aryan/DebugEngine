import { Router, Request, Response, NextFunction } from 'express';
import {
  getAllProducts,
  getProductById,
  searchProductsByTag,
  updateStock,
} from '../services/product.service';
import { UpdateStockBody } from '../types/index';

const router: Router = Router();

// GET /api/products — returns ALL products with reservation counts (N+1)
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const products = await getAllProducts();
    res.json({ count: products.length, data: products });
  } catch (error) {
    next(error);
  }
});

// GET /api/products/search?tag= — searches by tag (unindexed)
// NOTE: this route MUST be defined before /:id to avoid "search" being parsed as an ID
router.get('/search', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tag = req.query.tag as string;
    if (!tag) {
      res.status(400).json({ error: 'Query parameter "tag" is required' });
      return;
    }
    const products = await searchProductsByTag(tag);
    res.json({ count: products.length, data: products });
  } catch (error) {
    next(error);
  }
});

// GET /api/products/:id — single product by ID
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await getProductById(req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ data: product });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/products/:id/stock — adjust stock by delta
router.patch('/:id/stock', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { delta } = req.body as UpdateStockBody;
    if (typeof delta !== 'number') {
      res.status(400).json({ error: '"delta" must be a number' });
      return;
    }
    const product = await updateStock(req.params.id, delta);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ data: product });
  } catch (error) {
    next(error);
  }
});

export default router;

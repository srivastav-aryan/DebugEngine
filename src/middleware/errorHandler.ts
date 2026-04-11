import { Request, Response, NextFunction } from 'express';

/**
 * Global Express error handler.
 * Catches all errors thrown or passed via next(error) in route handlers.
 * Returns a consistent JSON error response.
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error(`[error] ${err.message}`);
  console.error(err.stack);

  res.status(500).json({
    error: err.message || 'Internal Server Error',
  });
}

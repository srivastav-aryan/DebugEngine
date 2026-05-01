import { Request, Response, NextFunction } from 'express';

/**
 * Global Express error handler.
 * Catches all errors thrown or passed via next(error) in route handlers.
 * Returns a consistent JSON error response.
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Use the request-scoped logger provided by pino-http so this error
  // is automatically tagged with the unique request ID.
  if (req.log) {
    req.log.error({ err }, err.message || 'Unhandled Exception');
  } else {
    console.error(err);
  }

  res.status(500).json({
    error: err.message || 'Internal Server Error',
  });
}

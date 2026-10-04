import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import logger from '../utils/logger';

export const errorHandler: ErrorRequestHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || err.status || 500;
  const correlationId = res.getHeader('x-correlation-id') as string | undefined;

  const logTarget = req.log || logger;
  logTarget.error(
    {
      err,
      statusCode,
      method: req.method,
      url: req.originalUrl || req.url,
      correlationId,
    },
    err.message || 'Unhandled Exception'
  );

  res.status(statusCode).json({
    error: err.message || 'Internal Server Error',
    correlationId,
  });
}

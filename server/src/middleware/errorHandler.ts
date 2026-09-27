import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void {
  console.error(`[API ERROR] ${req.method} ${req.url}:`, err);

  // Zod Validation Errors
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: err.errors.map(e => ({
        path: e.path.join('.'),
        message: e.message
      }))
    });
    return;
  }

  // Custom application errors may expose a deliberate message for 4xx
  // responses. Unexpected server/database errors stay in server logs only.
  const statusCode = err.statusCode || 500;
  const message = statusCode >= 500
    ? 'Something went wrong. Please try again.'
    : (err.message || 'Request could not be completed.');

  res.status(statusCode).json({
    success: false,
    error: message
  });
}

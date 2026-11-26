import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    void fn(req, res, next).catch(next);
  };
}

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  console.error(`[API ERROR] ${req.method} ${req.url}:`, err);

  if (res.headersSent) {
    return;
  }

  // Zod Validation Errors
  if (err instanceof ZodError) {
    const firstIssue = err.errors[0];
    res.status(400).json({
      success: false,
      error: firstIssue?.message || 'Validation failed',
      details: err.errors.map(e => ({
        path: e.path.join('.'),
        message: e.message
      }))
    });
    return;
  }

  // Payload too large
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    res.status(413).json({
      success: false,
      error: 'Uploaded data is too large. Please use smaller photos or attachments.'
    });
    return;
  }

  // Prisma Unique Constraint Violation
  if (err?.code === 'P2002') {
    res.status(409).json({
      success: false,
      error: 'A record with these details already exists.'
    });
    return;
  }

  // Custom application errors may expose a deliberate message for 4xx
  // responses. Unexpected server/database errors stay in server logs only.
  const statusCode = err.statusCode || err.status || 500;
  const message = statusCode >= 500
    ? 'Something went wrong. Please try again.'
    : (err.message || 'Request could not be completed.');

  res.status(statusCode).json({
    success: false,
    error: message
  });
}

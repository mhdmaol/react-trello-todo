import type { NextFunction, Request, Response } from 'express';
import type { ErrorCode, ErrorResponse } from './types.js';

export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: Record<string, string>;

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    details?: Record<string, string>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function validationError(
  message: string,
  details?: Record<string, string>,
): AppError {
  return new AppError(400, 'VALIDATION_ERROR', message, details);
}

export function notFoundError(message: string): AppError {
  return new AppError(404, 'NOT_FOUND', message);
}

function isMalformedJsonError(err: unknown): boolean {
  if (!(err instanceof SyntaxError)) {
    return false;
  }
  const syntaxErr = err as SyntaxError & { status?: number; type?: string };
  return syntaxErr.status === 400 || syntaxErr.type === 'entity.parse.failed';
}

export function notFoundHandler(_req: Request, res: Response): void {
  const body: ErrorResponse = {
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found',
    },
  };
  res.status(404).json(body);
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const body: ErrorResponse = {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    };
    res.status(err.status).json(body);
    return;
  }

  if (isMalformedJsonError(err)) {
    const body: ErrorResponse = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Malformed JSON in request body',
      },
    };
    res.status(400).json(body);
    return;
  }

  console.error('Unhandled server error:', err);
  const body: ErrorResponse = {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    },
  };
  res.status(500).json(body);
}

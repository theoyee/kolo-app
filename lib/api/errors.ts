import { ZodError } from 'zod';
import { AppError } from '../kolo/errors';
import { jsonResponse } from './http';

export function handleApiError(error: unknown): Response {
  if (error instanceof AppError) {
    return jsonResponse(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      },
      error.statusCode
    );
  }

  if (error instanceof ZodError) {
    const rawIssues: any[] = (error as any).issues || (error as any).errors || [];
    const formattedErrors = rawIssues.map((err: any) => ({
      field: Array.isArray(err.path) ? err.path.join('.') : String(err.path || ''),
      message: err.message,
      rule: err.code,
    }));

    return jsonResponse(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data provided',
          details: formattedErrors,
        },
      },
      400
    );
  }

  const prismaError = error as any;
  if (prismaError?.code === 'P2002') {
    const target = (prismaError.meta?.target as string[])?.join(', ') || 'field';
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'UNIQUE_CONSTRAINT_VIOLATION',
          message: `A record with this ${target} already exists`,
        },
      },
      409
    );
  }

  if (prismaError?.code === 'P2025') {
    return jsonResponse(
      {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: prismaError.meta?.cause || 'Requested record was not found',
        },
      },
      404
    );
  }

  console.error('[Kolo API Error]', error);
  return jsonResponse(
    {
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message:
          process.env.NODE_ENV === 'production'
            ? 'An unexpected internal error occurred'
            : error instanceof Error
              ? error.message
              : 'Unknown error',
      },
    },
    500
  );
}

// Unified error taxonomy. Every intentional/expected failure mode in the
// service layer should throw one of these subclasses instead of a bare
// Error, so the gRPC boundary can map it to the correct status code
// without string-matching messages.

import { status as GrpcStatus } from "@grpc/grpc-js";

export abstract class AppError extends Error {
  abstract readonly grpcCode: GrpcStatus;
  /** true = message is safe to send to the client as-is. */
  abstract readonly isOperational: boolean;

  constructor(
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends AppError {
  readonly grpcCode = GrpcStatus.NOT_FOUND;
  readonly isOperational = true;
}

export class ValidationError extends AppError {
  readonly grpcCode = GrpcStatus.INVALID_ARGUMENT;
  readonly isOperational = true;
}

export class UnauthenticatedError extends AppError {
  readonly grpcCode = GrpcStatus.UNAUTHENTICATED;
  readonly isOperational = true;
}

export class ForbiddenError extends AppError {
  readonly grpcCode = GrpcStatus.PERMISSION_DENIED;
  readonly isOperational = true;
}

export class ConflictError extends AppError {
  readonly grpcCode = GrpcStatus.ALREADY_EXISTS;
  readonly isOperational = true;
}

/**
 * Wraps any non-AppError thrown value (bugs, unexpected DB errors, etc.)
 * Never expose .message from these to the client — log it server-side
 * with the trace ID and return a generic message instead.
 */
export class InternalError extends AppError {
  readonly grpcCode = GrpcStatus.INTERNAL;
  readonly isOperational = false;

  static wrap(error: unknown): InternalError {
    if (error instanceof Error) {
      return new InternalError(error.message, { stack: error.stack });
    }
    return new InternalError(String(error));
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  return InternalError.wrap(error);
}

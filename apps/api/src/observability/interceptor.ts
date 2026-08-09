// apps/api/src/observability/interceptor.ts
//
// Wraps a handler object (e.g. postsHandler) so that every method:
//   1. Gets a unique trace ID, stored in AsyncLocalStorage for the
//      duration of the call (readable from anywhere in the service layer
//      via getTraceId()/logger).
//   2. Logs request start, request completion (including a warn-level
//      log if the response is a `{success:false}` envelope), and any
//      thrown error, all tagged with the trace ID.
//   3. If a handler THROWS (patterns B/C from the audit — no internal
//      try/catch), converts the thrown value to the unified AppError
//      taxonomy and re-throws a grpc-js-compatible error carrying the
//      correct status code and the trace ID as trailing metadata.
//   4. If a handler catches its own errors and returns a normal response
//      (pattern A/D — the {success:false,...} envelope), this wrapper
//      does NOT alter that response shape or turn it into a thrown
//      error — contracts stay identical. We only add a warn-level log.
//
// Usage in server.ts:
//   server.addService(...adaptService(PostsService, withTracing("PostsService", postsHandler)));

import { Metadata } from "@grpc/grpc-js";
import { toAppError } from "../errors/app-error";
import { logger } from "./logger";
import { generateTraceId, runWithTraceContext } from "./trace-context";

type AnyFn = (...args: unknown[]) => Promise<unknown>;

// Bound to `object` (not a Record with an index signature) so generated
// service interfaces like IAuthService — which are structurally just
// string-keyed async methods but don't declare an index signature — are
// assignable here without TS2345.
export function withTracing<T extends object>(
  serviceName: string,
  handlers: T,
): T {
  const wrapped: Record<string, AnyFn> = {};
  const handlersRecord = handlers as unknown as Record<string, AnyFn>;

  for (const methodName of Object.keys(handlersRecord)) {
    const original = handlersRecord[methodName].bind(handlers);
    const fullMethod = `${serviceName}/${methodName}`;

    wrapped[methodName] = async (...args: unknown[]) => {
      const traceId = generateTraceId();

      return runWithTraceContext(
        { traceId, method: fullMethod, startedAt: Date.now() },
        async () => {
          logger.info("request started");

          try {
            const response = await original(...args);

            if (
              response &&
              typeof response === "object" &&
              "success" in (response as Record<string, unknown>) &&
              (response as Record<string, unknown>).success === false
            ) {
              logger.warn("request completed with domain-level failure", {
                error: (response as Record<string, unknown>).error,
              });
            } else {
              logger.info("request completed");
            }

            return response;
          } catch (rawError) {
            const appError = toAppError(rawError);

            logger.error("request failed", {
              errorName: appError.name,
              errorMessage: appError.message,
              grpcCode: appError.grpcCode,
              stack: rawError instanceof Error ? rawError.stack : undefined,
            });

            const metadata = new Metadata();
            metadata.set("x-trace-id", traceId);

            const grpcError = Object.assign(
              new Error(
                appError.isOperational
                  ? appError.message
                  : "Internal server error",
              ),
              {
                code: appError.grpcCode,
                details: appError.isOperational
                  ? appError.message
                  : "Internal server error",
                metadata,
              },
            );
            throw grpcError;
          }
        },
      );
    };
  }

  return wrapped as T;
}

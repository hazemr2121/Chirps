// AsyncLocalStorage-based request context. Set once per gRPC call by the
// handler-wrapping interceptor (see interceptor.ts), then readable from
// anywhere in the service layer (no need to thread traceId through every
// function signature).

import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";

export interface TraceContext {
  traceId: string;
  method: string; // e.g. "PostsService/createPost"
  startedAt: number;
  userId?: string;
}

const storage = new AsyncLocalStorage<TraceContext>();

export function runWithTraceContext<T>(
  ctx: TraceContext,
  fn: () => Promise<T>,
): Promise<T> {
  return storage.run(ctx, fn);
}

export function getTraceContext(): TraceContext | undefined {
  return storage.getStore();
}

export function getTraceId(): string {
  return storage.getStore()?.traceId ?? "no-trace-context";
}

export function generateTraceId(): string {
  return randomUUID();
}

/** Lets service-layer code attach the authenticated user id to the
 * current trace once auth has been validated, for log correlation. */
export function setTraceUserId(userId: string): void {
  const ctx = storage.getStore();
  if (ctx) ctx.userId = userId;
}

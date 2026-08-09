// Minimal structured (JSON) logger. Every log line automatically includes
// the current trace ID and gRPC method (when called from within a traced
// request), so logs can be correlated by traceId in any log aggregator.
// No new dependency added on purpose (pino/winston would be preferable
// in a non-timeboxed setting, but this keeps the fix self-contained).

import { getTraceContext } from "./trace-context";

type Level = "info" | "warn" | "error";

interface LogFields {
  [key: string]: unknown;
}

function emit(level: Level, message: string, fields?: LogFields) {
  const ctx = getTraceContext();
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    traceId: ctx?.traceId,
    method: ctx?.method,
    userId: ctx?.userId,
    ...fields,
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (message: string, fields?: LogFields) => emit("info", message, fields),
  warn: (message: string, fields?: LogFields) => emit("warn", message, fields),
  error: (message: string, fields?: LogFields) =>
    emit("error", message, fields),
};

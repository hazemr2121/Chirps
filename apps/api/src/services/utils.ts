import { createHash } from "crypto";
import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;

/**
 * Generate a simple ID
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Hash password using bcrypt (cost factor 12).
 * Replaces the legacy unsalted-SHA-256 scheme below, kept only for
 * verifying/migrating pre-existing hashes.
 */

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * @deprecated Legacy scheme (SHA-256 + hardcoded salt). Vulnerable: the
 * constant salt lets an attacker precompute a single rainbow table that
 * cracks every user at once, and SHA-256 is fast enough for cheap GPU
 * brute force. Retained ONLY so verifyPassword can recognize and migrate
 * old hashes on login. Never used for new hashes.
 */
function legacyHashPassword(password: string): string {
  const hash = createHash("sha256");
  hash.update(password + "salt");
  return hash.digest("hex");
}

function isBcryptHash(hash: string): boolean {
  return /^\$2[aby]\$/.test(hash);
}

/**
 * Verify password against a stored hash. Supports both bcrypt (current)
 * and the legacy SHA-256 format (for hashes not yet migrated). Callers
 * that want lazy migration should check `usedLegacyHash` in the result
 * and re-hash + persist the password with hashPassword() on success.
 */
export async function verifyPassword(
  password: string,
  hashedPassword: string,
): Promise<{ valid: boolean; usedLegacyHash: boolean }> {
  if (isBcryptHash(hashedPassword)) {
    const valid = await bcrypt.compare(password, hashedPassword);
    return { valid, usedLegacyHash: false };
  }
  // Legacy path
  const valid = legacyHashPassword(password) === hashedPassword;
  return { valid, usedLegacyHash: true };
}

/**
 * Convert Date to protobuf Timestamp
 */
export function toProtoTimestamp(date: Date): {
  seconds: bigint;
  nanos: number;
} {
  const ms = date.getTime();
  return {
    seconds: BigInt(Math.floor(ms / 1000)),
    nanos: (ms % 1000) * 1000000,
  };
}

/**
 * Convert protobuf Timestamp to Date
 */
export function fromProtoTimestamp(timestamp: {
  seconds: bigint;
  nanos: number;
}): Date {
  return new Date(Number(timestamp.seconds) * 1000 + timestamp.nanos / 1000000);
}

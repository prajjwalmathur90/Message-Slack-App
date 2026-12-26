import crypto from "node:crypto";

export const JOIN_CODE_REGEX = /^\d{6}$/;

/**
 * Generates a cryptographically secure 6-digit numeric join code string,
 * preserving leading zeros (e.g. "004819").
 */
export function generateJoinCode() {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

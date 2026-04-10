import crypto from "crypto";

/**
 * Generate SHA256 hash of input
 * @param {string} input - Input string to hash
 * @returns {string} Hex-encoded hash
 */
export function hash(input) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

/**
 * Generate cache key from request parameters
 * @param {object} params - Request parameters
 * @returns {string} Cache key
 */
export function generateCacheKey(params) {
  const normalized = JSON.stringify(params, Object.keys(params).sort());
  return `llm:cache:${hash(normalized)}`;
}

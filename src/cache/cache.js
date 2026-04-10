import { redis } from "./redisClient.js";

const DEFAULT_TTL = 60 * 60 * 24; // 24 hours

/**
 * Get cached response by key
 * @param {string} key - Cache key
 * @returns {Promise<object|null>} Cached data or null
 */
export async function getCache(key) {
  try {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    console.error("[Cache] Get error:", err.message);
    return null;
  }
}

/**
 * Set cache with TTL
 * @param {string} key - Cache key
 * @param {object} value - Data to cache
 * @param {number} ttl - Time to live in seconds (default: 24h)
 */
export async function setCache(key, value, ttl = DEFAULT_TTL) {
  try {
    await redis.set(key, JSON.stringify(value), "EX", ttl);
    console.log("[Cache] Cached key:", key.substring(0, 16) + "...");
  } catch (err) {
    console.error("[Cache] Set error:", err.message);
  }
}

/**
 * Delete cache by key
 * @param {string} key - Cache key
 */
export async function deleteCache(key) {
  try {
    await redis.del(key);
  } catch (err) {
    console.error("[Cache] Delete error:", err.message);
  }
}

/**
 * Get cache statistics
 * @returns {Promise<object>} Cache stats
 */
export async function getCacheStats() {
  try {
    const info = await redis.info("stats");
    const keysCount = await redis.dbsize();
    return {
      keysCount,
      info: info.substring(0, 500) + "...",
    };
  } catch (err) {
    return { error: err.message };
  }
}

import { redis } from "../cache/redisClient.js";

const BUDGET_KEY = "llm:budget:daily";
const USAGE_KEY = "llm:usage:daily";

/**
 * Get daily budget from environment
 * @returns {number} Daily budget in USD
 */
export function getDailyBudget() {
  return parseFloat(process.env.DAILY_BUDGET) || 50;
}

/**
 * Get today's date key
 * @returns {string} Date key (YYYY-MM-DD)
 */
function getTodayKey() {
  return new Date().toISOString().split("T")[0];
}

/**
 * Get current daily usage
 * @returns {Promise<number>} Usage in USD
 */
export async function getDailyUsage() {
  try {
    const today = getTodayKey();
    const usage = await redis.get(`${USAGE_KEY}:${today}`);
    return usage ? parseFloat(usage) : 0;
  } catch (err) {
    console.error("[Budget] Get usage error:", err.message);
    return 0;
  }
}

/**
 * Add to daily usage
 * @param {number} amount - Amount to add (USD)
 */
export async function addUsage(amount) {
  try {
    const today = getTodayKey();
    const key = `${USAGE_KEY}:${today}`;
    await redis.incrbyfloat(key, amount);
    await redis.expire(key, 86400); // 24 hours
  } catch (err) {
    console.error("[Budget] Add usage error:", err.message);
  }
}

/**
 * Check if budget allows request
 * @param {number} estimatedCost - Estimated cost of request
 * @returns {Promise<object>} Budget status
 */
export async function checkBudget(estimatedCost = 0) {
  const budget = getDailyBudget();
  const usage = await getDailyUsage();
  const remaining = budget - usage;
  
  const allowed = remaining > estimatedCost;
  const shouldDowngrade = !allowed && remaining > 0;
  
  return {
    budget,
    usage,
    remaining,
    allowed,
    shouldDowngrade,
    percentUsed: ((usage / budget) * 100).toFixed(1),
  };
}

/**
 * Get budget status summary
 * @returns {Promise<object>} Budget summary
 */
export async function getBudgetStatus() {
  const budget = getDailyBudget();
  const usage = await getDailyUsage();
  
  return {
    dailyBudget: budget,
    usedToday: usage,
    remaining: budget - usage,
    percentUsed: ((usage / budget) * 100).toFixed(1),
    resetTime: "Midnight UTC",
  };
}

/**
 * Reset daily usage (admin function)
 */
export async function resetUsage() {
  try {
    const today = getTodayKey();
    await redis.del(`${USAGE_KEY}:${today}`);
    console.log("[Budget] Usage reset for today");
  } catch (err) {
    console.error("[Budget] Reset error:", err.message);
  }
}

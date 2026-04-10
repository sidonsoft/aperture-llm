import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export const redis = new Redis(REDIS_URL, {
  retryStrategy: (times) => {
    if (times > 3) {
      console.error("[Redis] Max retries reached. Running without cache.");
      return null;
    }
    return Math.min(times * 50, 2000);
  },
});

redis.on("connect", () => {
  console.log("[Redis] Connected successfully");
});

redis.on("error", (err) => {
  console.error("[Redis] Error:", err.message);
});

export default redis;

import express from "express";
import dotenv from "dotenv";
import llmRoute from "./routes/llm.js";
import { redis } from "./cache/redisClient.js";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.text({ limit: "10mb" }));

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Main routes
app.use("/llm", llmRoute);

// Stats endpoint
app.get("/stats", async (req, res) => {
  const { getBudgetStatus } = await import("./core/budget.js");
  const { getCacheStats } = await import("./cache/cache.js");
  
  const [budget, cache] = await Promise.all([
    getBudgetStatus(),
    getCacheStats(),
  ]);

  res.json({
    budget,
    cache,
    providers: {
      openai: !!process.env.OPENAI_API_KEY,
      anthropic: !!process.env.ANTHROPIC_API_KEY,
    },
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error("[Server] Error:", err.message);
  res.status(500).json({
    error: "Internal server error",
    message: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: "Not found",
    path: req.path,
  });
});

// Start server
app.listen(PORT, async () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║           🚀 LLM Gateway (Production)                    ║
╠══════════════════════════════════════════════════════════╣
║  Server: http://localhost:${PORT}                          
║  Redis: ${process.env.REDIS_URL || "redis://localhost:6379"}
║  Budget: $${process.env.DAILY_BUDGET || 50}/day
╚══════════════════════════════════════════════════════════╝
  `);

  // Test Redis connection
  try {
    await redis.ping();
    console.log("[Server] ✓ Redis connected");
  } catch (err) {
    console.warn("[Server] ⚠ Redis not available, running without cache");
  }

  // Log provider status
  console.log("[Server] OpenAI:", process.env.OPENAI_API_KEY ? "✓" : "✗");
  console.log("[Server] Anthropic:", process.env.ANTHROPIC_API_KEY ? "✓" : "✗");
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("[Server] Shutting down...");
  await redis.quit();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("[Server] Shutting down...");
  await redis.quit();
  process.exit(0);
});

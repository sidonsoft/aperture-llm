import express from "express";
import { generateCacheKey } from "../utils/hash.js";
import { normalize } from "../utils/normalize.js";
import { estimateTokens, estimateCost, logTokenUsage } from "../utils/tokenEstimate.js";
import { getCache, setCache } from "../cache/cache.js";
import { classify } from "../core/classifier.js";
import { pickModel, getNextInChain } from "../core/router.js";
import { checkBudget, addUsage } from "../core/budget.js";
import { streamResponse, callProvider } from "../streaming/streamHandler.js";

const router = express.Router();

/**
 * POST /llm - Main LLM endpoint
 * Request body:
 * {
 *   task: string,        // Required: The task/prompt
 *   context?: string,    // Optional: Additional context
 *   stream?: boolean,    // Optional: Enable streaming (default: true)
 *   tier?: string,       // Optional: Force specific tier
 *   cache?: boolean      // Optional: Enable caching (default: true)
 * }
 */
router.post("/", async (req, res) => {
  const { task, context = "", stream = true, tier: forcedTier, cache = true } = req.body;

  if (!task) {
    return res.status(400).json({ error: "Task is required" });
  }

  const startTime = Date.now();
  const useCache = cache && !stream; // Only cache non-streaming responses

  try {
    // Normalize and generate cache key
    const normalized = normalize(task + context);
    const cacheKey = generateCacheKey({ task: normalized, context: normalized });

    // Check cache
    if (useCache) {
      const cached = await getCache(cacheKey);
      if (cached) {
        console.log("[LLM] Cache HIT");
        return res.json({
          cached: true,
          ...cached,
          responseTime: Date.now() - startTime,
        });
      }
    }

    // Classify task complexity
    const taskTier = forcedTier || classify(task, context.length);
    console.log(`[LLM] Task classified as: ${taskTier}`);

    // Check budget
    const budgetStatus = await checkBudget();
    if (!budgetStatus.allowed) {
      if (budgetStatus.shouldDowngrade) {
        console.log("[LLM] Budget low, downgrading to cheap model");
      } else {
        return res.status(429).json({
          error: "Daily budget exceeded",
          budget: budgetStatus,
        });
      }
    }

    // Pick model (downgrade if needed)
    let modelConfig = budgetStatus.shouldDowngrade
      ? pickModel("cheap")
      : pickModel(taskTier);

    // Build full prompt
    const prompt = context ? `${context}\n\nTask:\n${task}` : task;

    // Estimate cost
    const estimatedTokens = estimateTokens(prompt);
    const estimatedCost = estimateCost(estimatedTokens, modelConfig.model);

    console.log(`[LLM] Using model: ${modelConfig.provider}/${modelConfig.model}`);
    console.log(`[LLM] Estimated: ${estimatedTokens} tokens, $${estimatedCost.toFixed(6)}`);

    let result;
    let retryCount = 0;
    const maxRetries = 2;

    // Execute with retry logic
    while (retryCount <= maxRetries) {
      try {
        if (stream) {
          result = await streamResponse(modelConfig, prompt, res, true);
        } else {
          result = await callProvider(modelConfig, prompt);
        }
        break; // Success
      } catch (err) {
        retryCount++;
        console.log(`[LLM] Retry ${retryCount}/${maxRetries} after error:`, err.message);
        
        if (retryCount > maxRetries) {
          throw err;
        }

        // Try next model in chain
        const nextModel = getNextInChain(modelConfig.tier);
        if (nextModel) {
          modelConfig = nextModel;
          console.log(`[LLM] Escalating to: ${modelConfig.model}`);
        }
      }
    }

    // Log and cache results (for non-streaming)
    if (result && !stream) {
      const actualTokens = result.usage?.total_tokens || estimateTokens(result.text);
      const actualCost = estimateCost(actualTokens, modelConfig.model);
      
      logTokenUsage({
        model: modelConfig.model,
        promptTokens: result.usage?.prompt_tokens || estimatedTokens,
        completionTokens: result.usage?.completion_tokens || estimateTokens(result.text),
        cost: actualCost,
      });

      // Track budget usage
      await addUsage(actualCost);

      // Cache the result
      if (useCache) {
        await setCache(cacheKey, {
          text: result.text,
          model: modelConfig.model,
          tier: modelConfig.tier,
          usage: result.usage,
          cost: actualCost,
        });
      }

      // Send response if not already streamed
      if (!res.headersSent) {
        res.json({
          cached: false,
          text: result.text,
          model: modelConfig.model,
          tier: modelConfig.tier,
          usage: result.usage,
          cost: actualCost,
          responseTime: Date.now() - startTime,
        });
      }
    }

  } catch (err) {
    console.error("[LLM] Error:", err.message);
    
    if (!res.headersSent) {
      res.status(500).json({
        error: "LLM request failed",
        message: err.message,
        responseTime: Date.now() - startTime,
      });
    }
  }
});

/**
 * GET /llm/models - List available models
 */
router.get("/models", (req, res) => {
  const { getAvailableModels } = require("../core/router.js");
  res.json({
    models: getAvailableModels(),
    providers: {
      openai: !!process.env.OPENAI_API_KEY,
      anthropic: !!process.env.ANTHROPIC_API_KEY,
    },
  });
});

/**
 * GET /llm/budget - Get budget status
 */
router.get("/budget", async (req, res) => {
  const { getBudgetStatus } = require("../core/budget.js");
  const status = await getBudgetStatus();
  res.json(status);
});

/**
 * GET /llm/cache/stats - Get cache statistics
 */
router.get("/cache/stats", async (req, res) => {
  const { getCacheStats } = require("../cache/cache.js");
  const stats = await getCacheStats();
  res.json(stats);
});

export default router;

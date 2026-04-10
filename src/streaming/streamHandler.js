import { openaiStream, openaiCall } from "../providers/openai.js";
import { anthropicStream, anthropicCall } from "../providers/anthropic.js";

/**
 * Stream response based on provider
 * @param {object} config - Model configuration
 * @param {string} prompt - User prompt
 * @param {object} res - Express response object
 * @param {boolean} useStream - Whether to stream (default: true)
 * @returns {Promise<object>} Response data
 */
export async function streamResponse(config, prompt, res, useStream = true) {
  const { provider, model, temperature, maxTokens } = config;

  try {
    if (provider === "openai") {
      if (useStream) {
        return await openaiStream({ model, prompt, res, temperature, maxTokens });
      } else {
        const result = await openaiCall({ model, prompt, temperature, maxTokens });
        res.json(result);
        return result;
      }
    }

    if (provider === "anthropic") {
      if (useStream) {
        return await anthropicStream({ model, prompt, res, temperature, maxTokens });
      } else {
        const result = await anthropicCall({ model, prompt, temperature, maxTokens });
        res.json(result);
        return result;
      }
    }

    throw new Error(`Unknown provider: ${provider}`);
  } catch (err) {
    console.error(`[Stream] ${provider} error:`, err.message);
    
    if (!res.headersSent) {
      res.status(500).json({
        error: "Provider error",
        message: err.message,
        provider,
      });
    } else {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    }
    
    throw err;
  }
}

/**
 * Call provider without streaming
 * @param {object} config - Model configuration
 * @param {string} prompt - User prompt
 * @returns {Promise<object>} Response data
 */
export async function callProvider(config, prompt) {
  const { provider, model, temperature, maxTokens } = config;

  if (provider === "openai") {
    return await openaiCall({ model, prompt, temperature, maxTokens });
  }

  if (provider === "anthropic") {
    return await anthropicCall({ model, prompt, temperature, maxTokens });
  }

  throw new Error(`Unknown provider: ${provider}`);
}

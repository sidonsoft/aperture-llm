/**
 * Estimate token count from text
 * Rough approximation: ~4 characters per token
 * @param {string} text - Input text
 * @returns {number} Estimated token count
 */
export function estimateTokens(text) {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

/**
 * Estimate cost based on tokens and model
 * @param {number} tokens - Token count
 * @param {string} model - Model name
 * @returns {number} Estimated cost in USD
 */
export function estimateCost(tokens, model) {
  const rates = {
    "gpt-4o-mini": 0.00000015,    // $0.15 / 1M tokens
    "gpt-4o": 0.000005,           // $5.00 / 1M tokens
    "gpt-4-turbo": 0.00001,       // $10.00 / 1M tokens
    "claude-3-haiku": 0.00000025, // $0.25 / 1M tokens
    "claude-3-sonnet": 0.000003,  // $3.00 / 1M tokens
    "claude-3-opus": 0.000015,    // $15.00 / 1M tokens
  };
  
  const rate = rates[model] || 0.000003; // Default to mid-tier
  return tokens * rate;
}

/**
 * Log token usage for analytics
 * @param {object} usage - Token usage data
 */
export function logTokenUsage(usage) {
  const { model, promptTokens, completionTokens, cost } = usage;
  console.log(`[Tokens] ${model}: ${promptTokens}→${completionTokens} ($${cost?.toFixed(6) || "N/A"})`);
}

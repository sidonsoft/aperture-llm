import { TIERS } from "./classifier.js";

/**
 * Model routing configuration
 * Maps complexity tiers to provider + model combinations
 */
export const MODELS = {
  [TIERS.CHEAP]: {
    provider: "openai",
    model: process.env.CHEAP_MODEL || "gpt-4o-mini",
    maxTokens: 2048,
    temperature: 0.7,
  },
  [TIERS.MID]: {
    provider: "anthropic",
    model: process.env.MID_MODEL || "claude-3-sonnet-20240229",
    maxTokens: 4096,
    temperature: 0.5,
  },
  [TIERS.EXPENSIVE]: {
    provider: "openai",
    model: process.env.EXPENSIVE_MODEL || "gpt-4-turbo",
    maxTokens: 8192,
    temperature: 0.3,
  },
};

/**
 * Fallback model chain (for retries)
 */
export const FALLBACK_CHAIN = [
  TIERS.CHEAP,
  TIERS.MID,
  TIERS.EXPENSIVE,
];

/**
 * Pick model configuration based on tier
 * @param {string} tier - Complexity tier
 * @returns {object} Model configuration
 */
export function pickModel(tier) {
  const config = MODELS[tier] || MODELS[TIERS.MID];
  return {
    ...config,
    tier,
  };
}

/**
 * Get next model in fallback chain
 * @param {string} currentTier - Current tier
 * @returns {object|null} Next model config or null if at end
 */
export function getNextInChain(currentTier) {
  const currentIndex = FALLBACK_CHAIN.indexOf(currentTier);
  if (currentIndex === -1 || currentIndex >= FALLBACK_CHAIN.length - 1) {
    return null;
  }
  return pickModel(FALLBACK_CHAIN[currentIndex + 1]);
}

/**
 * Get all available models
 * @returns {object} All model configurations
 */
export function getAvailableModels() {
  return { ...MODELS };
}

/**
 * Check if provider is available
 * @param {string} provider - Provider name
 * @returns {boolean} Availability
 */
export function isProviderAvailable(provider) {
  const key = `${provider.toUpperCase()}_API_KEY`;
  return !!process.env[key];
}

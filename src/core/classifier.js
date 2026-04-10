/**
 * Task complexity tiers
 */
export const TIERS = {
  CHEAP: "cheap",
  MID: "mid",
  EXPENSIVE: "expensive",
};

/**
 * Keywords that indicate task complexity
 */
const COMPLEXITY_KEYWORDS = {
  [TIERS.EXPENSIVE]: [
    "architecture",
    "design system",
    "refactor entire",
    "comprehensive analysis",
    "write a book",
    "create a framework",
    "production-ready",
    "enterprise",
  ],
  [TIERS.MID]: [
    "refactor",
    "optimize",
    "implement",
    "create component",
    "write tests",
    "debug",
    "analyze",
    "review code",
  ],
};

/**
 * Classify task complexity
 * @param {string} task - Task description
 * @param {number} contextLength - Length of context (optional)
 * @returns {string} Complexity tier
 */
export function classify(task, contextLength = 0) {
  const taskLower = task.toLowerCase();
  const totalLength = task.length + contextLength;

  // Very short tasks = cheap
  if (totalLength < 200) {
    return TIERS.CHEAP;
  }

  // Check for expensive keywords
  for (const keyword of COMPLEXITY_KEYWORDS[TIERS.EXPENSIVE]) {
    if (taskLower.includes(keyword)) {
      return TIERS.EXPENSIVE;
    }
  }

  // Check for mid-tier keywords
  for (const keyword of COMPLEXITY_KEYWORDS[TIERS.MID]) {
    if (taskLower.includes(keyword)) {
      return TIERS.MID;
    }
  }

  // Long tasks default to mid
  if (totalLength > 1000) {
    return TIERS.MID;
  }

  // Default to cheap
  return TIERS.CHEAP;
}

/**
 * Get confidence score for classification
 * @param {string} task - Task description
 * @returns {number} Confidence (0-1)
 */
export function getClassificationConfidence(task) {
  const taskLower = task.toLowerCase();
  let score = 0.5;

  // More keywords = higher confidence
  for (const tier of Object.values(TIERS)) {
    const keywords = COMPLEXITY_KEYWORDS[tier] || [];
    const matches = keywords.filter(kw => taskLower.includes(kw)).length;
    if (matches > 0) {
      score = Math.min(0.9, 0.6 + (matches * 0.1));
      break;
    }
  }

  // Very long or very short = higher confidence
  if (task.length < 50 || task.length > 2000) {
    score = Math.max(score, 0.8);
  }

  return score;
}

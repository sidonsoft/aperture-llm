/**
 * Normalize input text for consistent caching
 * - Trims whitespace
 * - Normalizes spaces
 * - Removes timestamps and variable data
 * @param {string} input - Input text
 * @returns {string} Normalized text
 */
export function normalize(input) {
  if (!input) return "";
  
  return input
    .trim()
    .replace(/\s+/g, " ")                    // Normalize whitespace
    .replace(/[0-9]{10,}/g, "[TIMESTAMP]")  // Remove timestamps
    .replace(/\b[0-9a-f]{32,}\b/gi, "[HASH]") // Remove long hex strings
    .toLowerCase();
}

/**
 * Normalize for case-sensitive comparison
 * @param {string} input - Input text
 * @returns {string} Normalized text (case preserved)
 */
export function normalizePreserveCase(input) {
  if (!input) return "";
  
  return input
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[0-9]{10,}/g, "[TIMESTAMP]")
    .replace(/\b[0-9a-f]{32,}\b/gi, "[HASH]");
}

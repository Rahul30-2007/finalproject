// utils/helper.js

/**
 * Format a date string into a readable format (e.g., "Aug 12, 2025").
 * @param {string|Date} date
 * @returns {string}
 */
export function formatDate(date) {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

/**
 * Capitalize the first letter of a string.
 * @param {string} str
 * @returns {string}
 */
export function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Shorten long text with ellipsis.
 * @param {string} text
 * @param {number} maxLength
 * @returns {string}
 */
export function truncateText(text, maxLength = 100) {
  if (!text) return "";
  return text.length > maxLength ? text.slice(0, maxLength) + "..." : text;
}

/**
 * Safely parse JSON without throwing an error.
 * @param {string} json
 * @returns {any|null}
 */
export function safeJSONParse(json) {
  try {
    return JSON.parse(json);
  } catch (err) {
    console.error("Invalid JSON:", err);
    return null;
  }
}

/**
 * Convert a percentage number to a human-readable string.
 * @param {number} value
 * @returns {string}
 */
export function formatPercentage(value) {
  return `${Number(value).toFixed(2)}%`;
}

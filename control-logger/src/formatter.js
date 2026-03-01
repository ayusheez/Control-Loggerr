/**
 * formatter.js
 * Handles all log message formatting:
 * timestamps, level labels, prefixes, and final string construction.
 */

/**
 * Generate an ISO timestamp string.
 * @returns {string}
 */
function getTimestamp() {
  return new Date().toISOString();
}

/**
 * Build a prefix string based on config options.
 *
 * @param {string}  level
 * @param {object}  options
 * @param {boolean} options.showTimestamp
 * @param {boolean} options.showLevel
 * @param {string}  options.prefix       - Optional user-defined prefix label
 * @returns {string}
 */
function buildPrefix(level, options = {}) {
  const { showTimestamp = true, showLevel = true, prefix = '' } = options;

  const parts = [];

  if (showTimestamp) {
    parts.push(`[${getTimestamp()}]`);
  }

  if (showLevel) {
    parts.push(`[${level.toUpperCase()}]`);
  }

  if (prefix) {
    parts.push(`[${prefix}]`);
  }

  return parts.join(' ');
}

/**
 * Format a log entry into a plain string (used for storage/remote transports).
 *
 * @param {string}   level
 * @param {any[]}    args
 * @param {object}   options  - Same options as buildPrefix
 * @returns {string}
 */
function formatMessage(level, args, options = {}) {
  const prefix = buildPrefix(level, options);
  const message = args
    .map(arg => (typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)))
    .join(' ');

  return prefix ? `${prefix} ${message}` : message;
}

module.exports = { buildPrefix, formatMessage, getTimestamp };

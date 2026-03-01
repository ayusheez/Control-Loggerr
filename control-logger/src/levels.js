/**
 * levels.js
 * Defines log levels and their numeric priorities.
 * Higher number = higher severity.
 */

const LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  none: 4, // Use this to silence all logs
};

/**
 * Check if a given level string is valid.
 * @param {string} level
 * @returns {boolean}
 */
function isValidLevel(level) {
  return level in LEVELS;
}

/**
 * Check whether a candidate level meets the minimum threshold.
 * @param {string} candidateLevel - The level of the incoming log message
 * @param {string} minLevel       - The minimum level set in config
 * @returns {boolean}
 */
function shouldLog(candidateLevel, minLevel) {
  return LEVELS[candidateLevel] >= LEVELS[minLevel];
}

module.exports = { LEVELS, isValidLevel, shouldLog };

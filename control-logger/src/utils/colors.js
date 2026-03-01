/**
 * colors.js
 * Defines browser CSS styles and Node.js ANSI color codes for each log level.
 */

// Browser DevTools CSS styles (used with %c in console calls)
const BROWSER_STYLES = {
  debug: 'color: #9E9E9E; font-style: italic;',
  info:  'color: #4FC3F7; font-weight: normal;',
  warn:  'color: #FFB74D; font-weight: bold;',
  error: 'color: #E57373; font-weight: bold;',
};

// ANSI escape codes for Node.js terminal output
const ANSI = {
  reset:  '\x1b[0m',
  debug:  '\x1b[90m',       // Bright black (gray)
  info:   '\x1b[36m',       // Cyan
  warn:   '\x1b[33m',       // Yellow
  error:  '\x1b[31m',       // Red
};

/**
 * Wrap a string with ANSI color codes for Node.js.
 * @param {string} level
 * @param {string} text
 * @returns {string}
 */
function colorize(level, text) {
  const code = ANSI[level] || ANSI.reset;
  return `${code}${text}${ANSI.reset}`;
}

/**
 * Get the browser CSS style string for a given level.
 * @param {string} level
 * @returns {string}
 */
function getBrowserStyle(level) {
  return BROWSER_STYLES[level] || '';
}

module.exports = { colorize, getBrowserStyle, BROWSER_STYLES, ANSI };

/**
 * transports/console.js
 * Writes log messages to the console.
 * Handles browser (colored via %c) and Node.js (ANSI codes) separately.
 */

const { isBrowser } = require('../utils/environment');
const { colorize, getBrowserStyle } = require('../utils/colors');
const { buildPrefix } = require('../formatter');

// Map log levels to the appropriate console method
const CONSOLE_METHODS = {
  debug: 'log',
  info:  'info',
  warn:  'warn',
  error: 'error',
};

/**
 * Write a log entry to the console.
 *
 * @param {string}  level   - 'debug' | 'info' | 'warn' | 'error'
 * @param {any[]}   args    - The original arguments passed by the user
 * @param {object}  options - Formatter options (showTimestamp, showLevel, prefix)
 */
function write(level, args, options = {}) {
  const method = CONSOLE_METHODS[level] || 'log';
  const prefix = buildPrefix(level, options);

  if (isBrowser()) {
    // Use %c to apply CSS styles in browser DevTools
    const style = getBrowserStyle(level);
    if (prefix) {
      console[method](`%c${prefix}`, style, ...args);
    } else {
      console[method](...args);
    }
  } else {
    // Node.js: colorize the prefix with ANSI codes
    const coloredPrefix = prefix ? colorize(level, prefix) : '';
    if (coloredPrefix) {
      console[method](coloredPrefix, ...args);
    } else {
      console[method](...args);
    }
  }
}

module.exports = { write };

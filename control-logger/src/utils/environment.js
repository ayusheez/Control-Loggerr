/**
 * environment.js
 * Detects the current runtime environment.
 * Centralizes this check so no other file needs to repeat it.
 */

/**
 * Returns true if running inside a browser.
 * @returns {boolean}
 */
function isBrowser() {
  return typeof window !== 'undefined' && typeof window.document !== 'undefined';
}

/**
 * Returns true if running inside Node.js.
 * @returns {boolean}
 */
function isNode() {
  return typeof process !== 'undefined' &&
    process.versions != null &&
    process.versions.node != null;
}

/**
 * Returns a string describing the current environment.
 * @returns {'browser' | 'node' | 'unknown'}
 */
function getEnvironment() {
  if (isBrowser()) return 'browser';
  if (isNode())    return 'node';
  return 'unknown';
}

module.exports = { isBrowser, isNode, getEnvironment };

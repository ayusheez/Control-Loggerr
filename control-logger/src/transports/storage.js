/**
 * transports/storage.js
 * Persists log entries to:
 *   - localStorage (browser)
 *   - A .log file on disk (Node.js)
 *
 * Useful for post-mortem debugging — logs survive page refreshes or process restarts.
 */

const { formatMessage } = require('../formatter');
const { isBrowser }     = require('../utils/environment');

const DEFAULT_OPTIONS = {
  // Browser
  storageKey: 'control-logger:logs',  // localStorage key
  maxEntries:  500,                    // Max entries to keep in localStorage

  // Node.js
  filePath:   './app.log',            // Path to the log file
  append:     true,                   // true = append, false = overwrite on start
};

class StorageTransport {
  constructor(options = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this._fileStream = null;

    if (!isBrowser()) {
      this._initFileStream();
    }
  }

  /**
   * Write a log entry to storage.
   * @param {string}  level
   * @param {any[]}   args
   * @param {object}  formatterOptions
   */
  write(level, args, formatterOptions = {}) {
    const line = formatMessage(level, args, formatterOptions);

    if (isBrowser()) {
      this._writeToLocalStorage(level, line);
    } else {
      this._writeToFile(line);
    }
  }

  // ─── Browser ────────────────────────────────────────────────────────────────

  /**
   * Append an entry to localStorage, trimming old entries if over the limit.
   * @param {string} level
   * @param {string} line
   */
  _writeToLocalStorage(level, line) {
    try {
      const raw     = localStorage.getItem(this.options.storageKey);
      const entries = raw ? JSON.parse(raw) : [];

      entries.push({ level, line, ts: new Date().toISOString() });

      // Trim to max size
      if (entries.length > this.options.maxEntries) {
        entries.splice(0, entries.length - this.options.maxEntries);
      }

      localStorage.setItem(this.options.storageKey, JSON.stringify(entries));
    } catch (err) {
      console.warn('[StorageTransport] localStorage write failed:', err.message);
    }
  }

  /**
   * Read all stored browser log entries.
   * @returns {object[]}
   */
  getBrowserLogs() {
    try {
      const raw = localStorage.getItem(this.options.storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  /**
   * Clear all browser logs from localStorage.
   */
  clearBrowserLogs() {
    try {
      localStorage.removeItem(this.options.storageKey);
    } catch (err) {
      console.warn('[StorageTransport] Failed to clear logs:', err.message);
    }
  }

  // ─── Node.js ────────────────────────────────────────────────────────────────

  /**
   * Initialize the write stream for Node.js file logging.
   */
  _initFileStream() {
    try {
      const fs   = require('fs');
      const flag = this.options.append ? 'a' : 'w';
      this._fileStream = fs.createWriteStream(this.options.filePath, { flags: flag });

      this._fileStream.on('error', err => {
        console.error('[StorageTransport] File write stream error:', err.message);
      });
    } catch (err) {
      console.error('[StorageTransport] Could not open log file:', err.message);
    }
  }

  /**
   * Write a line to the log file.
   * @param {string} line
   */
  _writeToFile(line) {
    if (!this._fileStream) return;
    this._fileStream.write(line + '\n');
  }

  /**
   * Close the file stream gracefully.
   */
  destroy() {
    if (this._fileStream) {
      this._fileStream.end();
      this._fileStream = null;
    }
  }
}

module.exports = StorageTransport;

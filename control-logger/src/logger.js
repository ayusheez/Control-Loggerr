/**
 * logger.js
 * The core Logger class.
 *
 * Responsibilities:
 *  - Maintain config (level, enabled, formatting options)
 *  - Route log calls through shouldLog() check
 *  - Dispatch to registered transports
 *  - Provide child loggers
 *  - Maintain an in-memory history buffer (optional)
 */

const { isValidLevel, shouldLog } = require('./levels');
const consoleTransport             = require('./transports/console');

class Logger {
  /**
   * @param {object} [config]
   * @param {string}  [config.level='debug']        - Minimum log level
   * @param {boolean} [config.enabled=true]          - Master on/off switch
   * @param {boolean} [config.showTimestamp=true]
   * @param {boolean} [config.showLevel=true]
   * @param {string}  [config.prefix='']             - Global prefix label
   * @param {number}  [config.historyLimit=100]      - Max entries kept in memory (0 = disabled)
   */
  constructor(config = {}) {
    this._config = {
      level:         'debug',
      enabled:       true,
      showTimestamp: true,
      showLevel:     true,
      prefix:        '',
      historyLimit:  100,
      ...config,
    };

    // Registered transports beyond the default console transport
    // Each entry: { name: string, transport: object }
    this._transports = [];

    // In-memory log history
    this._history = [];

    // Bind public methods so they can be destructured safely
    this.debug = this.debug.bind(this);
    this.info  = this.info.bind(this);
    this.warn  = this.warn.bind(this);
    this.error = this.error.bind(this);
  }

  // ─── Core log methods ───────────────────────────────────────────────────────

  debug(...args) { this._log('debug', ...args); }
  info(...args)  { this._log('info',  ...args); }
  warn(...args)  { this._log('warn',  ...args); }
  error(...args) { this._log('error', ...args); }

  /**
   * Internal dispatch method.
   * @param {string} level
   * @param  {...any} args
   */
  _log(level, ...args) {
    if (!this._config.enabled) return;
    if (!shouldLog(level, this._config.level)) return;

    const formatterOptions = this._getFormatterOptions();

    // Write to the console transport by default
    consoleTransport.write(level, args, formatterOptions);

    // Write to all additional registered transports
    for (const { transport } of this._transports) {
      if (typeof transport.write === 'function') {
        transport.write(level, args, formatterOptions);
      }
    }

    // Store in history buffer
    this._addToHistory(level, args);
  }

  // ─── Config ─────────────────────────────────────────────────────────────────

  /**
   * Set the minimum log level.
   * @param {string} level
   */
  setLevel(level) {
    if (!isValidLevel(level)) {
      throw new Error(`[Logger] Invalid level "${level}". Valid levels: debug, info, warn, error, none`);
    }
    this._config.level = level;
    return this;
  }

  /** Enable all logging. */
  enable() {
    this._config.enabled = true;
    return this;
  }

  /** Disable all logging (silences everything including error). */
  disable() {
    this._config.enabled = false;
    return this;
  }

  /**
   * Set a global prefix label shown on every log line.
   * @param {string} prefix
   */
  setPrefix(prefix) {
    this._config.prefix = prefix;
    return this;
  }

  /**
   * Toggle timestamp display.
   * @param {boolean} [value=true]
   */
  setShowTimestamp(value = true) {
    this._config.showTimestamp = value;
    return this;
  }

  /**
   * Toggle level label display.
   * @param {boolean} [value=true]
   */
  setShowLevel(value = true) {
    this._config.showLevel = value;
    return this;
  }

  /**
   * Get a snapshot of the current config.
   * @returns {object}
   */
  getConfig() {
    return { ...this._config };
  }

  // ─── Transports ─────────────────────────────────────────────────────────────

  /**
   * Register an additional transport.
   *
   * @param {string} name      - A unique name for this transport
   * @param {object} transport - Must implement a write(level, args, options) method
   *
   * @example
   *   const RemoteTransport = require('./transports/remote');
   *   Logger.addTransport('remote', new RemoteTransport({ url: 'https://...' }));
   */
  addTransport(name, transport) {
    if (typeof transport.write !== 'function') {
      throw new Error(`[Logger] Transport "${name}" must implement a write() method.`);
    }
    // Remove existing transport with the same name (replace)
    this.removeTransport(name);
    this._transports.push({ name, transport });
    return this;
  }

  /**
   * Remove a transport by name.
   * @param {string} name
   */
  removeTransport(name) {
    const idx = this._transports.findIndex(t => t.name === name);
    if (idx !== -1) {
      const { transport } = this._transports[idx];
      if (typeof transport.destroy === 'function') transport.destroy();
      this._transports.splice(idx, 1);
    }
    return this;
  }

  /**
   * Get a list of registered transport names.
   * @returns {string[]}
   */
  getTransports() {
    return this._transports.map(t => t.name);
  }

  // ─── History ────────────────────────────────────────────────────────────────

  /**
   * Store a log entry in the in-memory history buffer.
   * @param {string}  level
   * @param {any[]}   args
   */
  _addToHistory(level, args) {
    if (this._config.historyLimit <= 0) return;

    this._history.push({
      level,
      args,
      timestamp: new Date().toISOString(),
    });

    if (this._history.length > this._config.historyLimit) {
      this._history.shift();
    }
  }

  /**
   * Get a copy of the in-memory log history.
   * @returns {object[]}
   */
  getHistory() {
    return [...this._history];
  }

  /**
   * Clear the in-memory history.
   */
  clearHistory() {
    this._history = [];
    return this;
  }

  // ─── Child loggers ──────────────────────────────────────────────────────────

  /**
   * Create a child logger that inherits config but prepends its own prefix.
   * Useful for isolating logs per module or component.
   *
   * @param {string} childPrefix
   * @returns {Logger}
   *
   * @example
   *   const authLogger = Logger.child('Auth');
   *   authLogger.info('User logged in'); // → [INFO] [Auth] User logged in
   */
  child(childPrefix) {
    const parent = this;

    // Build combined prefix: parent prefix + child prefix
    const combinedPrefix = [this._config.prefix, childPrefix]
      .filter(Boolean)
      .join(':');

    const childLogger = new Logger({
      ...this._config,
      prefix: combinedPrefix,
    });

    // Proxy transport writes back to the parent's transport list
    // so child logs also go through all registered transports
    childLogger._log = function (level, ...args) {
      if (!this._config.enabled) return;
      if (!shouldLog(level, this._config.level)) return;

      const formatterOptions = this._getFormatterOptions();
      consoleTransport.write(level, args, formatterOptions);

      for (const { transport } of parent._transports) {
        if (typeof transport.write === 'function') {
          transport.write(level, args, formatterOptions);
        }
      }

      this._addToHistory(level, args);
    };

    return childLogger;
  }

  // ─── Utilities ───────────────────────────────────────────────────────────────

  /**
   * Build the options object passed to formatter/transports.
   * @returns {object}
   */
  _getFormatterOptions() {
    return {
      showTimestamp: this._config.showTimestamp,
      showLevel:     this._config.showLevel,
      prefix:        this._config.prefix,
    };
  }

  /**
   * Temporarily override the log level for a single async operation.
   *
   * @param {string}   level
   * @param {Function} fn   - async or sync function to run
   * @returns {Promise<any>}
   *
   * @example
   *   await Logger.withLevel('error', async () => {
   *     await someNoisyOperation();
   *   });
   */
  async withLevel(level, fn) {
    const previous = this._config.level;
    this.setLevel(level);
    try {
      return await fn();
    } finally {
      this._config.level = previous;
    }
  }

  /**
   * Time how long a function takes and log the result.
   *
   * @param {string}   label
   * @param {Function} fn
   * @returns {Promise<any>}
   *
   * @example
   *   const result = await Logger.time('fetchUsers', () => api.getUsers());
   */
  async time(label, fn) {
    const start = Date.now();
    try {
      const result = await fn();
      const ms = Date.now() - start;
      this.debug(`⏱ ${label} completed in ${ms}ms`);
      return result;
    } catch (err) {
      const ms = Date.now() - start;
      this.error(`⏱ ${label} failed after ${ms}ms`, err);
      throw err;
    }
  }
}

module.exports = Logger;

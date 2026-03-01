/**
 * transports/remote.js
 * Batches log entries and ships them to a remote HTTP endpoint.
 *
 * Usage:
 *   Logger.addTransport('remote', { url: 'https://your-log-api.com/ingest' });
 *
 * Features:
 *  - Configurable batch size and flush interval
 *  - Automatic retry on failure (up to maxRetries)
 *  - Graceful flush on process exit (Node.js only)
 */

const { formatMessage } = require('../formatter');

const DEFAULT_OPTIONS = {
  url:           '',       // Required: the remote endpoint
  batchSize:     10,       // Send when this many logs are queued
  flushInterval: 5000,     // Also send every N milliseconds
  maxRetries:    3,        // Retry failed requests up to this many times
  headers:       {},       // Extra HTTP headers (e.g. Authorization)
  onError:       null,     // Optional callback: fn(error, batch)
};

class RemoteTransport {
  constructor(options = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };

    if (!this.options.url) {
      throw new Error('[RemoteTransport] A "url" option is required.');
    }

    this._queue     = [];
    this._timer     = null;
    this._retries   = 0;

    this._startFlushTimer();
    this._registerExitHandler();
  }

  /**
   * Add a log entry to the queue. Flushes if batch size is reached.
   * @param {string}  level
   * @param {any[]}   args
   * @param {object}  formatterOptions
   */
  write(level, args, formatterOptions = {}) {
    const entry = {
      level,
      message:   formatMessage(level, args, formatterOptions),
      timestamp: new Date().toISOString(),
    };

    this._queue.push(entry);

    if (this._queue.length >= this.options.batchSize) {
      this.flush();
    }
  }

  /**
   * Immediately send all queued entries to the remote endpoint.
   * @returns {Promise<void>}
   */
  async flush() {
    if (this._queue.length === 0) return;

    const batch       = [...this._queue];
    this._queue       = [];
    this._retries     = 0;

    await this._sendWithRetry(batch);
  }

  /**
   * Attempt to send a batch, retrying on failure.
   * @param {object[]} batch
   * @returns {Promise<void>}
   */
  async _sendWithRetry(batch) {
    while (this._retries <= this.options.maxRetries) {
      try {
        await this._send(batch);
        return; // Success
      } catch (err) {
        this._retries++;

        if (this._retries > this.options.maxRetries) {
          if (typeof this.options.onError === 'function') {
            this.options.onError(err, batch);
          } else {
            console.error('[RemoteTransport] Failed to send logs after retries:', err.message);
          }
          return;
        }

        // Wait before retrying (exponential backoff)
        const delay = Math.pow(2, this._retries) * 200;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  /**
   * Perform the actual HTTP POST.
   * @param {object[]} batch
   * @returns {Promise<void>}
   */
  async _send(batch) {
    const response = await fetch(this.options.url, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.options.headers,
      },
      body: JSON.stringify({ logs: batch }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  }

  /**
   * Start the interval timer that flushes logs periodically.
   */
  _startFlushTimer() {
    this._timer = setInterval(() => {
      this.flush().catch(err => {
        console.error('[RemoteTransport] Flush error:', err.message);
      });
    }, this.options.flushInterval);

    // Don't block Node.js process exit
    if (this._timer.unref) {
      this._timer.unref();
    }
  }

  /**
   * Flush remaining logs when the Node.js process exits.
   */
  _registerExitHandler() {
    if (typeof process !== 'undefined') {
      process.on('exit', () => {
        // Synchronous flush isn't possible on exit, but clear the queue
        if (this._queue.length > 0) {
          console.warn(`[RemoteTransport] ${this._queue.length} log(s) were not sent before exit.`);
        }
      });

      process.on('SIGINT', async () => {
        await this.flush();
        process.exit(0);
      });
    }
  }

  /**
   * Stop the flush timer and flush remaining logs.
   */
  async destroy() {
    clearInterval(this._timer);
    await this.flush();
  }
}

module.exports = RemoteTransport;

/**
 * examples/remote-logging.js
 * Demonstrates shipping logs to a remote HTTP endpoint.
 *
 * NOTE: Replace the URL below with your real log ingestion endpoint.
 * This example uses a mock that just prints what would be sent.
 */

const Logger           = require('../index');
const RemoteTransport  = require('../src/transports/remote');
const StorageTransport = require('../src/transports/storage');

// ── Remote Transport ──────────────────────────────────────────
const remote = new RemoteTransport({
  url:           'https://your-api.example.com/logs',
  batchSize:     3,       // Send every 3 logs
  flushInterval: 10000,   // Or every 10 seconds
  headers: {
    Authorization: 'Bearer YOUR_TOKEN_HERE',
  },
  onError: (err, batch) => {
    console.error(`Failed to send ${batch.length} log(s):`, err.message);
  },
});

Logger.addTransport('remote', remote);

// ── Storage Transport (Node.js file logging) ──────────────────
const storage = new StorageTransport({
  filePath: './examples/output.log',
  append:   false, // Overwrite on each run for this example
});

Logger.addTransport('storage', storage);

// ── Now log some things ───────────────────────────────────────
Logger.info('User signed in', { userId: 'u_123' });
Logger.debug('Fetching user profile...');
Logger.warn('Rate limit approaching', { remaining: 5 });
Logger.info('Profile fetched successfully');
Logger.error('Payment processing failed', { orderId: 'o_456', code: 'CARD_DECLINED' });

// These logs will:
//  1. Print to the console (default transport)
//  2. Be queued in the RemoteTransport (sent when 3 are queued)
//  3. Be written to ./examples/output.log (StorageTransport)

// ── Clean up ──────────────────────────────────────────────────
setTimeout(async () => {
  // Flush any remaining remote logs
  await remote.flush();
  storage.destroy();
  console.log('\nAll transports flushed and closed.');
}, 1000);

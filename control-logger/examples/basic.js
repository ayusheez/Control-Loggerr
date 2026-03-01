/**
 * examples/basic.js
 * Demonstrates basic logger usage.
 */

const Logger = require('../index');

// ── Basic logging ─────────────────────────────────────────────
Logger.debug('App starting...');
Logger.info('Server listening on port 3000');
Logger.warn('Config file not found, using defaults');
Logger.error('Database connection failed', { code: 'ECONNREFUSED', host: 'localhost' });

// ── Change log level ──────────────────────────────────────────
console.log('\n--- Setting level to "warn" ---');
Logger.setLevel('warn');

Logger.debug('This will NOT appear');
Logger.info('This will NOT appear either');
Logger.warn('This WILL appear');
Logger.error('This WILL appear too');

// ── Disable / Enable ──────────────────────────────────────────
console.log('\n--- Disabling logger ---');
Logger.disable();
Logger.error('This is completely silenced');

Logger.enable();
Logger.setLevel('debug');
Logger.info('Logger re-enabled');

// ── Prefix ────────────────────────────────────────────────────
console.log('\n--- With prefix ---');
Logger.setPrefix('MyApp');
Logger.info('All logs now have a [MyApp] prefix');
Logger.setPrefix(''); // clear it

// ── Timestamps off ────────────────────────────────────────────
console.log('\n--- Without timestamps ---');
Logger.setShowTimestamp(false);
Logger.info('No timestamp on this line');
Logger.setShowTimestamp(true);

// ── History ───────────────────────────────────────────────────
console.log('\n--- History ---');
const history = Logger.getHistory();
console.log(`Logger has stored ${history.length} entries in memory`);

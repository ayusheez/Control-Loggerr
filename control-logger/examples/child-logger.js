/**
 * examples/child-logger.js
 * Demonstrates child loggers for isolating logs per module.
 */

const Logger = require('../index');

Logger.setPrefix('App');

// Create child loggers for different modules
const authLogger    = Logger.child('Auth');
const dbLogger      = Logger.child('DB');
const serverLogger  = Logger.child('Server');

serverLogger.info('Starting up...');
dbLogger.info('Connecting to database...');
dbLogger.debug('Using connection pool of size 5');
authLogger.info('Auth middleware ready');
authLogger.warn('JWT secret not set — using default (insecure!)');
serverLogger.info('Listening on port 3000');

// Child of a child
const oauthLogger = authLogger.child('OAuth');
oauthLogger.info('Google OAuth callback registered');

// Simulate an error
dbLogger.error('Query timeout', { query: 'SELECT * FROM users', duration: '30s' });

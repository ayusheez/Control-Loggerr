/**
 * tests/logger.test.js
 */

const Logger = require('../src/logger');

describe('Logger – core', () => {
  let logger;

  beforeEach(() => {
    logger = new Logger({ historyLimit: 50 });
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'info').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  // ── Level filtering ────────────────────────────────────────────────────────

  test('logs at all levels when level is "debug"', () => {
    logger.setLevel('debug');
    logger.debug('d');
    logger.info('i');
    logger.warn('w');
    logger.error('e');

    expect(console.log).toHaveBeenCalledTimes(1);
    expect(console.info).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  test('suppresses debug and info when level is "warn"', () => {
    logger.setLevel('warn');
    logger.debug('d');
    logger.info('i');
    logger.warn('w');
    logger.error('e');

    expect(console.log).not.toHaveBeenCalled();
    expect(console.info).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  test('suppresses everything when level is "none"', () => {
    logger.setLevel('none');
    logger.debug('d');
    logger.info('i');
    logger.warn('w');
    logger.error('e');

    expect(console.log).not.toHaveBeenCalled();
    expect(console.info).not.toHaveBeenCalled();
    expect(console.warn).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  test('throws on invalid level', () => {
    expect(() => logger.setLevel('verbose')).toThrow();
  });

  // ── Enable / Disable ───────────────────────────────────────────────────────

  test('disable() silences all output', () => {
    logger.disable();
    logger.error('should be silent');
    expect(console.error).not.toHaveBeenCalled();
  });

  test('enable() restores output after disable()', () => {
    logger.disable();
    logger.enable();
    logger.info('hello');
    expect(console.info).toHaveBeenCalledTimes(1);
  });

  // ── History ────────────────────────────────────────────────────────────────

  test('stores entries in history', () => {
    logger.info('first');
    logger.warn('second');
    const history = logger.getHistory();
    expect(history).toHaveLength(2);
    expect(history[0].level).toBe('info');
    expect(history[1].level).toBe('warn');
  });

  test('clears history on clearHistory()', () => {
    logger.debug('entry');
    logger.clearHistory();
    expect(logger.getHistory()).toHaveLength(0);
  });

  test('trims history when historyLimit is exceeded', () => {
    const small = new Logger({ historyLimit: 3 });
    small.info('a');
    small.info('b');
    small.info('c');
    small.info('d'); // This should push 'a' out
    expect(small.getHistory()).toHaveLength(3);
    expect(small.getHistory()[0].args[0]).toBe('b');
  });

  // ── Config ─────────────────────────────────────────────────────────────────

  test('getConfig() returns a snapshot, not a reference', () => {
    const config = logger.getConfig();
    config.level = 'error';
    expect(logger.getConfig().level).toBe('debug'); // unchanged
  });

  test('setPrefix() updates prefix in config', () => {
    logger.setPrefix('TestApp');
    expect(logger.getConfig().prefix).toBe('TestApp');
  });

  // ── Chaining ───────────────────────────────────────────────────────────────

  test('config methods return the logger for chaining', () => {
    const result = logger
      .setLevel('info')
      .setPrefix('App')
      .setShowTimestamp(false);

    expect(result).toBe(logger);
  });

  // ── withLevel ──────────────────────────────────────────────────────────────

  test('withLevel() restores original level after async fn', async () => {
    logger.setLevel('debug');
    await logger.withLevel('error', async () => {
      expect(logger.getConfig().level).toBe('error');
    });
    expect(logger.getConfig().level).toBe('debug');
  });

  test('withLevel() restores level even if fn throws', async () => {
    logger.setLevel('debug');
    await expect(
      logger.withLevel('error', async () => { throw new Error('boom'); })
    ).rejects.toThrow('boom');
    expect(logger.getConfig().level).toBe('debug');
  });

  // ── time() ─────────────────────────────────────────────────────────────────

  test('time() logs debug on success and returns result', async () => {
    const result = await logger.time('myOp', async () => 42);
    expect(result).toBe(42);
    expect(console.log).toHaveBeenCalledTimes(1);
    expect(console.log.mock.calls[0][1]).toMatch(/myOp/);
  });

  test('time() logs error and rethrows on failure', async () => {
    await expect(
      logger.time('badOp', async () => { throw new Error('fail'); })
    ).rejects.toThrow('fail');
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  // ── Transports ─────────────────────────────────────────────────────────────

  test('addTransport() requires a write() method', () => {
    expect(() => logger.addTransport('bad', {})).toThrow();
  });

  test('registered transport receives log calls', () => {
    const mockTransport = { write: jest.fn() };
    logger.addTransport('mock', mockTransport);
    logger.info('hello transport');
    expect(mockTransport.write).toHaveBeenCalledWith(
      'info',
      ['hello transport'],
      expect.any(Object)
    );
  });

  test('removeTransport() stops calling the transport', () => {
    const mockTransport = { write: jest.fn() };
    logger.addTransport('mock', mockTransport);
    logger.removeTransport('mock');
    logger.info('after removal');
    expect(mockTransport.write).not.toHaveBeenCalled();
  });

  test('getTransports() returns registered transport names', () => {
    logger.addTransport('alpha', { write: jest.fn() });
    logger.addTransport('beta',  { write: jest.fn() });
    expect(logger.getTransports()).toEqual(['alpha', 'beta']);
  });
});

// ── Child loggers ─────────────────────────────────────────────────────────────

describe('Logger – child()', () => {
  let logger;

  beforeEach(() => {
    logger = new Logger();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'info').mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  test('child logger inherits parent level', () => {
    logger.setLevel('warn');
    const child = logger.child('Child');
    expect(child.getConfig().level).toBe('warn');
  });

  test('child logger prepends its prefix', () => {
    logger.setPrefix('App');
    const child = logger.child('Auth');
    expect(child.getConfig().prefix).toBe('App:Auth');
  });

  test('child of child combines prefixes', () => {
    const child    = logger.child('Auth');
    const grandChild = child.child('OAuth');
    expect(grandChild.getConfig().prefix).toBe('Auth:OAuth');
  });

  test('child logger dispatches through parent transports', () => {
    const mockTransport = { write: jest.fn() };
    logger.addTransport('mock', mockTransport);
    const child = logger.child('Module');
    child.info('test');
    expect(mockTransport.write).toHaveBeenCalledTimes(1);
  });
});

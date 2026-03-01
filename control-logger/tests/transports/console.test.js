/**
 * tests/transports/console.test.js
 */

const consoleTransport = require('../../src/transports/console');

describe('ConsoleTransport – write()', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'info').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  test('routes "debug" to console.log', () => {
    consoleTransport.write('debug', ['msg'], { showTimestamp: false, showLevel: false });
    expect(console.log).toHaveBeenCalledTimes(1);
  });

  test('routes "info" to console.info', () => {
    consoleTransport.write('info', ['msg'], { showTimestamp: false, showLevel: false });
    expect(console.info).toHaveBeenCalledTimes(1);
  });

  test('routes "warn" to console.warn', () => {
    consoleTransport.write('warn', ['msg'], { showTimestamp: false, showLevel: false });
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  test('routes "error" to console.error', () => {
    consoleTransport.write('error', ['msg'], { showTimestamp: false, showLevel: false });
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  test('passes original args through', () => {
    consoleTransport.write('info', ['hello', 'world'], { showTimestamp: false, showLevel: false });
    const callArgs = console.info.mock.calls[0];
    expect(callArgs).toContain('hello');
    expect(callArgs).toContain('world');
  });
});

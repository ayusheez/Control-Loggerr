/**
 * tests/formatter.test.js
 */

const { buildPrefix, formatMessage } = require('../src/formatter');

describe('buildPrefix()', () => {
  test('includes timestamp and level by default', () => {
    const prefix = buildPrefix('info', { showTimestamp: true, showLevel: true });
    expect(prefix).toMatch(/\[\d{4}-\d{2}-\d{2}T/); // ISO timestamp
    expect(prefix).toContain('[INFO]');
  });

  test('omits timestamp when showTimestamp is false', () => {
    const prefix = buildPrefix('info', { showTimestamp: false, showLevel: true });
    expect(prefix).not.toMatch(/\[\d{4}/);
    expect(prefix).toContain('[INFO]');
  });

  test('omits level when showLevel is false', () => {
    const prefix = buildPrefix('warn', { showTimestamp: false, showLevel: false });
    expect(prefix).toBe('');
  });

  test('includes custom prefix when provided', () => {
    const prefix = buildPrefix('debug', { showTimestamp: false, showLevel: false, prefix: 'MyApp' });
    expect(prefix).toBe('[MyApp]');
  });

  test('level label is uppercased', () => {
    const prefix = buildPrefix('error', { showTimestamp: false, showLevel: true });
    expect(prefix).toBe('[ERROR]');
  });
});

describe('formatMessage()', () => {
  test('serializes object args as JSON', () => {
    const msg = formatMessage('info', [{ key: 'val' }], { showTimestamp: false, showLevel: false });
    expect(msg).toContain('"key": "val"');
  });

  test('joins multiple args with spaces', () => {
    const msg = formatMessage('debug', ['hello', 'world'], { showTimestamp: false, showLevel: false });
    expect(msg).toBe('hello world');
  });

  test('prefixes the message when prefix options are set', () => {
    const msg = formatMessage('info', ['hi'], { showTimestamp: false, showLevel: true, prefix: '' });
    expect(msg).toBe('[INFO] hi');
  });
});

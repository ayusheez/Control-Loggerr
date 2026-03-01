/**
 * tests/transports/remote.test.js
 */

const RemoteTransport = require('../../src/transports/remote');

// Mock global fetch
global.fetch = jest.fn();

describe('RemoteTransport', () => {
  beforeEach(() => {
    fetch.mockClear();
    fetch.mockResolvedValue({ ok: true });
  });

  afterEach(() => jest.clearAllTimers());

  test('throws if no URL is provided', () => {
    expect(() => new RemoteTransport({})).toThrow('"url"');
  });

  test('flush() sends queued logs via fetch', async () => {
    const transport = new RemoteTransport({ url: 'https://test.example.com/logs' });
    transport.write('info', ['hello'], { showTimestamp: false, showLevel: false });
    transport.write('error', ['oops'], { showTimestamp: false, showLevel: false });

    await transport.flush();

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('https://test.example.com/logs');
    const body = JSON.parse(options.body);
    expect(body.logs).toHaveLength(2);
    expect(body.logs[0].level).toBe('info');
    expect(body.logs[1].level).toBe('error');

    await transport.destroy();
  });

  test('auto-flushes when batchSize is reached', async () => {
    const transport = new RemoteTransport({
      url:       'https://test.example.com/logs',
      batchSize: 2,
    });

    transport.write('debug', ['a'], {});
    transport.write('debug', ['b'], {}); // Should trigger flush

    // Give the flush a tick to complete
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(fetch).toHaveBeenCalledTimes(1);

    await transport.destroy();
  });

  test('calls onError callback on fetch failure', async () => {
    fetch.mockRejectedValue(new Error('Network error'));

    const onError = jest.fn();
    const transport = new RemoteTransport({
      url:        'https://test.example.com/logs',
      maxRetries: 0, // No retries for this test
      onError,
    });

    transport.write('warn', ['test'], {});
    await transport.flush();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0].message).toBe('Network error');

    await transport.destroy();
  });

  test('flush() does nothing if queue is empty', async () => {
    const transport = new RemoteTransport({ url: 'https://test.example.com/logs' });
    await transport.flush();
    expect(fetch).not.toHaveBeenCalled();
    await transport.destroy();
  });
});

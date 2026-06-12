import { describe, it, expect, vi } from 'vitest';
import { createApiClient } from '../src/api-client';

describe('createApiClient', () => {
  it('makes GET request with Authorization header', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true, status: 200,
      json: () => Promise.resolve({ items: [{ id: '1' }] }),
    });
    const client = createApiClient({
      fetch: mockFetch as unknown as typeof fetch,
      getAccessToken: () => 'test-token',
    });
    const result = await client.get('https://youtube.googleapis.com/youtube/v3/channels', { part: 'snippet' });
    expect(mockFetch).toHaveBeenCalledWith(
      'https://youtube.googleapis.com/youtube/v3/channels?part=snippet',
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer test-token' }) }),
    );
    expect(result).toEqual({ items: [{ id: '1' }] });
  });

  it('throws YouTubeError on non-ok response', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false, status: 403,
      json: () => Promise.resolve({ error: { message: 'Quota exceeded' } }),
    });
    const client = createApiClient({
      fetch: mockFetch as unknown as typeof fetch,
      getAccessToken: () => 'test-token',
    });
    await expect(client.get('https://example.com/api')).rejects.toMatchObject({ status: 403, message: 'Quota exceeded' });
  });

  it('retries on 429 with exponential backoff', async () => {
    vi.useFakeTimers();
    const mockFetch = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 429, json: () => Promise.resolve({ error: { message: 'Rate limit' } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ items: [] }) });
    const client = createApiClient({
      fetch: mockFetch as unknown as typeof fetch,
      getAccessToken: () => 'test-token',
    });
    const promise = client.get('https://example.com/api');
    await vi.runAllTimersAsync();
    await expect(promise).resolves.toEqual({ items: [] });
    expect(mockFetch).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});

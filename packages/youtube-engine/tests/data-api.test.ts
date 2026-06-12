import { describe, it, expect, vi } from 'vitest';
import type { ApiClient } from '../src/api-client';
import { createDataApiClient } from '../src/data-api';

function mockClient(response: unknown): ApiClient {
  return { get: vi.fn().mockResolvedValue(response), post: vi.fn() };
}

describe('createDataApiClient', () => {
  it('fetchMyChannels returns channel list', async () => {
    const client = mockClient({
      items: [{
        id: 'UC123',
        snippet: { title: 'My Channel', thumbnails: { default: { url: 'https://img/1.jpg' } } },
        statistics: { subscriberCount: '1000', viewCount: '50000', videoCount: '25' },
      }],
    });
    const api = createDataApiClient(client);
    const channels = await api.fetchMyChannels();
    expect(channels).toEqual([{ id: 'UC123', title: 'My Channel', thumbnail: 'https://img/1.jpg', subscriberCount: 1000, viewCount: 50000, videoCount: 25 }]);
  });
});

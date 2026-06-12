import { describe, it, expect, vi } from 'vitest';
import type { ApiClient } from '../src/api-client';
import { createAnalyticsApiClient } from '../src/analytics-api';

function mockClient(response: unknown): ApiClient {
  return { get: vi.fn().mockResolvedValue(response), post: vi.fn() };
}

describe('createAnalyticsApiClient', () => {
  const dateRange = { startDate: '2026-05-14', endDate: '2026-06-11' };

  it('fetchChannelMetrics returns structured metrics', async () => {
    const client = mockClient({
      rows: [[5000, 1200, 10, 2, 15.5, 8000, 2.5, 180]],
      columnHeaders: [
        { name: 'views' }, { name: 'estimatedMinutesWatched' },
        { name: 'subscribersGained' }, { name: 'subscribersLost' },
        { name: 'estimatedRevenue' }, { name: 'impressions' },
        { name: 'impressionClickThroughRate' }, { name: 'averageViewDuration' },
      ],
    });
    const api = createAnalyticsApiClient(client);
    const result = await api.fetchChannelMetrics('UC123', dateRange);
    expect(result).toMatchObject({
      channelId: 'UC123', totalViews: 5000, totalWatchTimeMinutes: 1200,
      totalSubscribersGained: 10, totalSubscribersLost: 2, netSubscribers: 8,
      estimatedRevenue: 15.5, totalImpressions: 8000, averageCTR: 2.5, averageViewDuration: 180,
    });
  });

  it('handles empty rows', async () => {
    const client = mockClient({ rows: [], columnHeaders: [] });
    const api = createAnalyticsApiClient(client);
    const result = await api.fetchChannelMetrics('UC123', dateRange);
    expect(result.channelId).toBe('UC123');
    expect(result.totalViews).toBe(0);
  });
});

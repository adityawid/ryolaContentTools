import type { ApiClient } from './api-client';
import type { ChannelMetrics, DailyMetric } from './types';

const ANALYTICS_API_BASE = 'https://youtubeanalytics.googleapis.com/v2';

interface DateRange { startDate: string; endDate: string; }

interface AnalyticsResponse {
  rows?: number[][];
  columnHeaders?: Array<{ name: string }>;
}

export function createAnalyticsApiClient(client: ApiClient) {
  function buildColumnMap(headers: Array<{ name: string }>): Record<string, number> {
    const map: Record<string, number> = {};
    headers.forEach((h, i) => { map[h.name] = i; });
    return map;
  }

  async function fetchChannelMetrics(channelId: string, dateRange: DateRange): Promise<ChannelMetrics> {
    const data = (await client.get(`${ANALYTICS_API_BASE}/reports`, {
      ids: `channel==${channelId}`,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      metrics: 'views,estimatedMinutesWatched,subscribersGained,subscribersLost,estimatedRevenue,impressions,impressionClickThroughRate,averageViewDuration',
    })) as AnalyticsResponse;
    const rows = data.rows;
    const colMap = buildColumnMap(data.columnHeaders || []);
    const zero = (key: string) => {
      if (!rows || rows.length === 0) return 0;
      const idx = colMap[key];
      if (idx === undefined) return 0;
      return rows[0][idx] ?? 0;
    };
    const totalSubscribersGained = zero('subscribersGained');
    const totalSubscribersLost = zero('subscribersLost');
    return {
      channelId, totalViews: zero('views'), totalWatchTimeMinutes: zero('estimatedMinutesWatched'),
      totalSubscribersGained, totalSubscribersLost, netSubscribers: totalSubscribersGained - totalSubscribersLost,
      estimatedRevenue: zero('estimatedRevenue'), totalImpressions: zero('impressions'),
      averageCTR: zero('impressionClickThroughRate'), averageViewDuration: zero('averageViewDuration'),
      dailyMetrics: (rows || []).map((row) => ({
        date: dateRange.startDate, views: row[colMap['views'] ?? -1] ?? 0,
        watchTimeMinutes: row[colMap['estimatedMinutesWatched'] ?? -1] ?? 0,
        subscribersGained: row[colMap['subscribersGained'] ?? -1] ?? 0, subscribersLost: row[colMap['subscribersLost'] ?? -1] ?? 0,
        estimatedRevenue: row[colMap['estimatedRevenue'] ?? -1] ?? 0, impressions: row[colMap['impressions'] ?? -1] ?? 0,
        ctr: row[colMap['impressionClickThroughRate'] ?? -1] ?? 0, averageViewDuration: row[colMap['averageViewDuration'] ?? -1] ?? 0,
      })),
    };
  }

  async function fetchDailyMetrics(channelId: string, dateRange: DateRange): Promise<DailyMetric[]> {
    const data = (await client.get(`${ANALYTICS_API_BASE}/reports`, {
      ids: `channel==${channelId}`,
      startDate: dateRange.startDate, endDate: dateRange.endDate,
      metrics: 'views,estimatedMinutesWatched,subscribersGained,subscribersLost,estimatedRevenue,impressions,impressionClickThroughRate,averageViewDuration',
      dimensions: 'day', sort: 'day',
    })) as AnalyticsResponse;
    const colMap = buildColumnMap(data.columnHeaders || []);
    return (data.rows || []).map((row) => ({
      date: row[colMap['day']] ? String(row[colMap['day']]) : '',
      views: row[colMap['views']] ?? 0, watchTimeMinutes: row[colMap['estimatedMinutesWatched']] ?? 0,
      subscribersGained: row[colMap['subscribersGained']] ?? 0, subscribersLost: row[colMap['subscribersLost']] ?? 0,
      estimatedRevenue: row[colMap['estimatedRevenue']] ?? 0, impressions: row[colMap['impressions']] ?? 0,
      ctr: row[colMap['impressionClickThroughRate']] ?? 0, averageViewDuration: row[colMap['averageViewDuration']] ?? 0,
    }));
  }

  return { fetchChannelMetrics, fetchDailyMetrics };
}

export type AnalyticsApiClient = ReturnType<typeof createAnalyticsApiClient>;

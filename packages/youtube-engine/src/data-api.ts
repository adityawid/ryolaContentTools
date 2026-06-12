import type { ApiClient } from './api-client';
import type { ChannelInfo } from './types';

const DATA_API_BASE = 'https://youtube.googleapis.com/youtube/v3';

export function createDataApiClient(client: ApiClient) {
  async function fetchMyChannels(): Promise<ChannelInfo[]> {
    const data = (await client.get(`${DATA_API_BASE}/channels`, {
      part: 'snippet,statistics',
      mine: 'true',
      maxResults: '50',
    })) as {
      items?: Array<{
        id: string;
        snippet: { title: string; thumbnails: { default?: { url: string }; medium?: { url: string }; high?: { url: string } } };
        statistics: { subscriberCount?: string; viewCount?: string; videoCount?: string };
      }>;
    };
    if (!data.items) return [];
    return data.items.map((item) => ({
      id: item.id,
      title: item.snippet.title,
      thumbnail: item.snippet.thumbnails.default?.url || item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.high?.url || '',
      subscriberCount: parseInt(item.statistics.subscriberCount || '0', 10),
      viewCount: parseInt(item.statistics.viewCount || '0', 10),
      videoCount: parseInt(item.statistics.videoCount || '0', 10),
    }));
  }
  return { fetchMyChannels };
}

export type DataApiClient = ReturnType<typeof createDataApiClient>;

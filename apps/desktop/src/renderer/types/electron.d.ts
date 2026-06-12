import type { ChannelInfo, ChannelMetrics, DailyMetric, MetricSummary, TimeRange } from '@spectrum/youtube-engine';

export {};

declare global {
  interface Window {
    electronAPI?: {
      openFileDialog: (options: any) => Promise<{ canceled: boolean; filePaths: string[] }>;
      saveFileDialog: (options: any) => Promise<{ canceled: boolean; filePath?: string }>;
      readFile: (path: string) => Promise<ArrayBuffer>;
      writeFile: (path: string, data: ArrayBuffer) => Promise<boolean>;
      youtubeAuthStart: () => Promise<{ userEmail: string; userName: string; channels: ChannelInfo[] }>;
      youtubeAuthStatus: () => Promise<boolean>;
      youtubeAuthLogout: () => Promise<boolean>;
      youtubeAuthLogoutChannel: (channelId: string) => Promise<boolean>;
      youtubeGetChannels: () => Promise<ChannelInfo[]>;
      youtubeFetchOverview: (channelIds: string[], dateRange: { startDate: string; endDate: string }) => Promise<ChannelMetrics[]>;
      youtubeFetchChannelDetail: (channelId: string, dateRange: { startDate: string; endDate: string }) => Promise<DailyMetric[]>;
    };
  }
}

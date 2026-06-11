export interface ChannelInfo {
  id: string;
  title: string;
  thumbnail: string;
  subscriberCount: number;
  viewCount: number;
  videoCount: number;
}

export interface MetricSummary {
  totalViews: number;
  totalWatchTimeMinutes: number;
  totalSubscribersGained: number;
  totalSubscribersLost: number;
  netSubscribers: number;
  estimatedRevenue: number;
  totalImpressions: number;
  averageCTR: number;
  averageViewDuration: number;
}

export interface ChannelMetrics extends MetricSummary {
  channelId: string;
  dailyMetrics: DailyMetric[];
}

export interface DailyMetric {
  date: string;
  views: number;
  watchTimeMinutes: number;
  subscribersGained: number;
  subscribersLost: number;
  estimatedRevenue: number;
  impressions: number;
  ctr: number;
  averageViewDuration: number;
}

export type TimeRangePreset = '7d' | '28d' | '90d' | '365d' | 'custom';

export interface TimeRange {
  preset: TimeRangePreset;
  startDate: string | null;
  endDate: string | null;
}

export interface TokenData {
  accessToken: string;
  refreshToken: string;
  expiryDate: number;
}

export type AuthStatus = 'disconnected' | 'connecting' | 'connected';

export interface UserInfo {
  email: string;
  name: string;
  picture: string;
}

export interface YouTubeError {
  code: string;
  message: string;
  status: number;
}

export interface DashboardState {
  authStatus: AuthStatus;
  userEmail: string | null;
  userName: string | null;
  channels: ChannelInfo[];
  selectedChannelId: string | null;
  timeRange: TimeRange;
  overview: MetricSummary | null;
  channelMetrics: Record<string, ChannelMetrics>;
  viewMode: 'overview' | 'detail';
  loading: boolean;
  error: string | null;
}

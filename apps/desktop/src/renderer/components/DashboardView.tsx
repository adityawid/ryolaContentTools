import { useStore } from '../store/useStore';
import { OverviewCards } from './OverviewCards';
import { ComparisonTable } from './ComparisonTable';
import { ChannelDetail } from './ChannelDetail';
import { useEffect } from 'react';
import { subDays } from 'date-fns';

export function DashboardView() {
  const viewMode = useStore((s) => s.dashboard.viewMode);
  const channels = useStore((s) => s.dashboard.channels);
  const overview = useStore((s) => s.dashboard.overview);
  const channelMetrics = useStore((s) => s.dashboard.channelMetrics);
  const timeRange = useStore((s) => s.dashboard.timeRange);
  const loading = useStore((s) => s.dashboard.loading);
  const setDashboardLoading = useStore((s) => s.setDashboardLoading);
  const setDashboardError = useStore((s) => s.setDashboardError);
  const setDashboard = useStore((s) => s.setDashboard);
  const error = useStore((s) => s.dashboard.error);

  useEffect(() => {
    if (viewMode !== 'overview' || channels.length === 0) return;

    const days = parseInt(timeRange.preset) || 28;
    const endDate = timeRange.endDate || new Date().toISOString().slice(0, 10);
    const startDate = timeRange.startDate || subDays(new Date(), days).toISOString().slice(0, 10);

    async function fetchData() {
      setDashboardLoading(true);
      try {
        const metrics = await window.electronAPI!.youtubeFetchOverview(
          channels.map((c) => c.id),
          { startDate, endDate },
        );

        const metricsMap: Record<string, (typeof metrics)[0]> = {};
        for (const m of metrics) {
          metricsMap[m.channelId] = m;
        }

        const aggregated = {
          totalViews: metrics.reduce((s, m) => s + m.totalViews, 0),
          totalWatchTimeMinutes: metrics.reduce((s, m) => s + m.totalWatchTimeMinutes, 0),
          totalSubscribersGained: metrics.reduce((s, m) => s + m.totalSubscribersGained, 0),
          totalSubscribersLost: metrics.reduce((s, m) => s + m.totalSubscribersLost, 0),
          netSubscribers: metrics.reduce((s, m) => s + m.netSubscribers, 0),
          estimatedRevenue: metrics.reduce((s, m) => s + m.estimatedRevenue, 0),
          totalImpressions: metrics.reduce((s, m) => s + m.totalImpressions, 0),
          averageCTR: metrics.length
            ? metrics.reduce((s, m) => s + m.averageCTR, 0) / metrics.length
            : 0,
          averageViewDuration: metrics.length
            ? metrics.reduce((s, m) => s + m.averageViewDuration, 0) / metrics.length
            : 0,
        };

        setDashboard({ overview: aggregated, channelMetrics: metricsMap });
        setDashboardLoading(false);
      } catch (err: any) {
        setDashboardError(err?.message || 'Gagal fetch data');
      }
    }

    fetchData();
  }, [viewMode, channels, timeRange]);

  if (viewMode === 'detail') {
    return <ChannelDetail />;
  }

  return (
    <div className="flex-1 overflow-y-auto p-5">
      {error && (
        <div className="mb-4 rounded-lg bg-red-900/30 border border-red-800 px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="mb-5">
        <OverviewCards metrics={overview} loading={loading && !overview} />
      </div>

      <ComparisonTable
        metrics={Object.values(channelMetrics)}
        loading={loading && Object.keys(channelMetrics).length === 0}
      />
    </div>
  );
}

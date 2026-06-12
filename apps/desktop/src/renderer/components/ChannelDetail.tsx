import { useStore } from '../store/useStore';
import { OverviewCards } from './OverviewCards';
import { DashboardChart } from './DashboardChart';
import { useEffect } from 'react';
import { subDays } from 'date-fns';

export function ChannelDetail() {
  const selectedChannelId = useStore((s) => s.dashboard.selectedChannelId);
  const selectChannel = useStore((s) => s.selectChannel);
  const channels = useStore((s) => s.dashboard.channels);
  const channelMetrics = useStore((s) => s.dashboard.channelMetrics);
  const timeRange = useStore((s) => s.dashboard.timeRange);
  const loading = useStore((s) => s.dashboard.loading);
  const setDashboardLoading = useStore((s) => s.setDashboardLoading);
  const setDashboardError = useStore((s) => s.setDashboardError);
  const setDashboard = useStore((s) => s.setDashboard);

  const channel = channels.find((c) => c.id === selectedChannelId);
  const metrics = selectedChannelId ? channelMetrics[selectedChannelId] : undefined;

  useEffect(() => {
    if (!selectedChannelId) return;

    const days = parseInt(timeRange.preset) || 28;
    const endDate = timeRange.endDate || new Date().toISOString().slice(0, 10);
    const startDate = timeRange.startDate || subDays(new Date(), days).toISOString().slice(0, 10);

    async function fetchData() {
      setDashboardLoading(true);
      try {
        const dailyMetrics = await window.electronAPI!.youtubeFetchChannelDetail(
          selectedChannelId!,
          { startDate, endDate },
        );

        setDashboard({
          channelMetrics: {
            ...channelMetrics,
            [selectedChannelId!]: {
              channelId: selectedChannelId!,
              totalViews: dailyMetrics.reduce((s, d) => s + d.views, 0),
              totalWatchTimeMinutes: dailyMetrics.reduce((s, d) => s + d.watchTimeMinutes, 0),
              totalSubscribersGained: dailyMetrics.reduce((s, d) => s + d.subscribersGained, 0),
              totalSubscribersLost: dailyMetrics.reduce((s, d) => s + d.subscribersLost, 0),
              netSubscribers: dailyMetrics.reduce((s, d) => s + d.subscribersGained - d.subscribersLost, 0),
              estimatedRevenue: dailyMetrics.reduce((s, d) => s + d.estimatedRevenue, 0),
              totalImpressions: dailyMetrics.reduce((s, d) => s + d.impressions, 0),
              averageCTR: dailyMetrics.length
                ? dailyMetrics.reduce((s, d) => s + d.ctr, 0) / dailyMetrics.length
                : 0,
              averageViewDuration: dailyMetrics.length
                ? dailyMetrics.reduce((s, d) => s + d.averageViewDuration, 0) / dailyMetrics.length
                : 0,
              dailyMetrics,
            },
          },
        });
        setDashboardLoading(false);
      } catch (err: any) {
        setDashboardError(err?.message || 'Gagal fetch data channel');
      }
    }

    if (!metrics?.dailyMetrics.length) {
      fetchData();
    }
  }, [selectedChannelId, timeRange]);

  return (
    <div className="flex-1 overflow-y-auto p-5">
      <button
        onClick={() => selectChannel(null)}
        className="mb-4 text-xs text-accent hover:underline"
      >
        &larr; Semua Channel
      </button>

      <h2 className="mb-4 text-sm font-semibold text-white">
        {channel?.title || 'Channel Detail'}
      </h2>

      <div className="mb-5">
        <OverviewCards metrics={metrics || null} loading={loading} />
      </div>

      {metrics?.dailyMetrics && metrics.dailyMetrics.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <DashboardChart
            data={metrics.dailyMetrics}
            dataKey="views"
            label="Views per Hari"
            color="#6366f1"
          />
          <DashboardChart
            data={metrics.dailyMetrics}
            dataKey="watchTimeMinutes"
            label="Watch Time per Hari (menit)"
            color="#8b5cf6"
          />
          <DashboardChart
            data={metrics.dailyMetrics}
            dataKey="subscribersGained"
            label="Subscribers Baru per Hari"
            color="#22c55e"
          />
          <DashboardChart
            data={metrics.dailyMetrics}
            dataKey="estimatedRevenue"
            label="Revenue per Hari (USD)"
            color="#f59e0b"
          />
        </div>
      )}
    </div>
  );
}

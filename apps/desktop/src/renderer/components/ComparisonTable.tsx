import { useStore } from '../store/useStore';
import type { ChannelMetrics } from '@spectrum/youtube-engine';

function formatNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

interface ComparisonTableProps {
  metrics: ChannelMetrics[];
  loading: boolean;
}

export function ComparisonTable({ metrics, loading }: ComparisonTableProps) {
  const channels = useStore((s) => s.dashboard.channels);
  const selectChannel = useStore((s) => s.selectChannel);

  if (loading) {
    return (
      <div className="rounded-lg bg-zinc-800 p-4">
        <div className="h-4 w-48 rounded bg-zinc-700 mb-3 animate-pulse" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-8 rounded bg-zinc-700 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (metrics.length === 0) return null;

  return (
    <div className="rounded-lg bg-zinc-800 overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-700 text-xs font-semibold text-zinc-200">
        Perbandingan Channel
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-700 text-zinc-500">
              <th className="px-4 py-2 text-left font-medium">Channel</th>
              <th className="px-4 py-2 text-left font-medium">Views</th>
              <th className="px-4 py-2 text-left font-medium">Watch Time</th>
              <th className="px-4 py-2 text-left font-medium">Subs</th>
              <th className="px-4 py-2 text-left font-medium">Revenue</th>
              <th className="px-4 py-2 text-left font-medium">Impressions</th>
              <th className="px-4 py-2 text-left font-medium">CTR</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => {
              const ch = channels.find((c) => c.id === m.channelId);
              return (
                <tr
                  key={m.channelId}
                  onClick={() => selectChannel(m.channelId)}
                  className="border-b border-zinc-700/50 cursor-pointer hover:bg-zinc-700/50"
                >
                  <td className="px-4 py-2.5 text-zinc-200">{ch?.title || m.channelId}</td>
                  <td className="px-4 py-2.5 text-zinc-300">{formatNum(m.totalViews)}</td>
                  <td className="px-4 py-2.5 text-zinc-300">{formatNum(Math.floor(m.totalWatchTimeMinutes / 60))}j</td>
                  <td className="px-4 py-2.5 text-green-500">+{m.netSubscribers}</td>
                  <td className="px-4 py-2.5 text-zinc-300">${m.estimatedRevenue.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-zinc-300">{formatNum(m.totalImpressions)}</td>
                  <td className="px-4 py-2.5 text-zinc-300">{m.averageCTR.toFixed(1)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

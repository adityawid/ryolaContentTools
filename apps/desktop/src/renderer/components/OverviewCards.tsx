import { MetricCard } from './MetricCard';
import type { MetricSummary } from '@spectrum/youtube-engine';

interface OverviewCardsProps {
  metrics: MetricSummary | null;
  loading: boolean;
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function OverviewCards({ metrics, loading }: OverviewCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-lg bg-zinc-800 p-3.5 animate-pulse">
            <div className="h-3 w-16 rounded bg-zinc-700" />
            <div className="mt-2 h-7 w-20 rounded bg-zinc-700" />
          </div>
        ))}
      </div>
    );
  }

  if (!metrics) return null;

  return (
    <div className="grid grid-cols-4 gap-3">
      <MetricCard label="Total Views" value={formatNumber(metrics.totalViews)} />
      <MetricCard
        label="Watch Time (jam)"
        value={formatNumber(Math.floor(metrics.totalWatchTimeMinutes / 60))}
      />
      <MetricCard label="Subscribers" value={formatNumber(metrics.netSubscribers)} />
      <MetricCard label="Est. Revenue" value={`$${metrics.estimatedRevenue.toLocaleString()}`} />
    </div>
  );
}

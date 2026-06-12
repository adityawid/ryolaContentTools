interface MetricCardProps {
  label: string;
  value: string;
  change?: { direction: 'up' | 'down'; text: string } | null;
}

export function MetricCard({ label, value, change }: MetricCardProps) {
  return (
    <div className="rounded-lg bg-zinc-800 p-3.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <p className="mt-1 text-xl font-bold text-white">{value}</p>
      {change && (
        <p className={`mt-0.5 text-[11px] ${change.direction === 'up' ? 'text-green-500' : 'text-red-400'}`}>
          {change.direction === 'up' ? '\u2191' : '\u2193'} {change.text}
        </p>
      )}
    </div>
  );
}

import { useStore } from '../store/useStore';
import type { TimeRangePreset } from '@spectrum/youtube-engine';

const PRESETS: { id: TimeRangePreset; label: string }[] = [
  { id: '7d', label: '7H' },
  { id: '28d', label: '28H' },
  { id: '90d', label: '90H' },
  { id: '365d', label: '365H' },
];

export function TimeRangeSelector() {
  const timeRange = useStore((s) => s.dashboard.timeRange);
  const setTimeRange = useStore((s) => s.setTimeRange);

  return (
    <div>
      <h3 className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        Jangka Waktu
      </h3>
      <div className="flex flex-wrap gap-1">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            onClick={() => setTimeRange({ preset: preset.id, startDate: null, endDate: null })}
            className={`rounded px-2 py-1 text-[11px] font-medium ${
              timeRange.preset === preset.id
                ? 'bg-accent text-white'
                : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}

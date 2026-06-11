import { useStore } from '../store/useStore';
import { THEMES } from '@spectrum/shared';
import type { VisualizerMode, ThemeColors } from '@spectrum/shared';

const MODES: { id: VisualizerMode; label: string }[] = [
  { id: 'bars', label: 'Bars' },
  { id: 'circle', label: 'Circle' },
  { id: 'wave', label: 'Wave' },
  { id: 'particles', label: 'Particles' },
];

export function VisualizerPanel() {
  const visualizer = useStore((s) => s.visualizer);
  const themeName = useStore((s) => s.themeName);
  const setVisualizerMode = useStore((s) => s.setVisualizerMode);
  const setVisualizerConfig = useStore((s) => s.setVisualizerConfig);
  const setTheme = useStore((s) => s.setTheme);

  return (
    <div className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Visualizer
      </h2>

      <div className="flex gap-1">
        {MODES.map((mode) => (
          <button
            key={mode.id}
            onClick={() => setVisualizerMode(mode.id)}
            className={`flex-1 rounded px-2 py-1 text-xs transition-colors ${
              visualizer.mode === mode.id
                ? 'bg-accent text-white'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>Sensitivity</span>
          <span>{visualizer.sensitivity.toFixed(1)}</span>
        </div>
        <input
          type="range"
          min={0.1}
          max={5}
          step={0.1}
          value={visualizer.sensitivity}
          onChange={(e) =>
            setVisualizerConfig({ sensitivity: parseFloat(e.target.value) })
          }
          className="w-full accent-accent"
        />
      </div>

      {visualizer.mode === 'bars' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Bar Count</span>
            <span>{visualizer.barCount}</span>
          </div>
          <input
            type="range"
            min={8}
            max={128}
            step={1}
            value={visualizer.barCount}
            onChange={(e) =>
              setVisualizerConfig({ barCount: parseInt(e.target.value) })
            }
            className="w-full accent-accent"
          />
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Spacing</span>
            <span>{visualizer.barSpacing}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={10}
            step={1}
            value={visualizer.barSpacing}
            onChange={(e) =>
              setVisualizerConfig({ barSpacing: parseInt(e.target.value) })
            }
            className="w-full accent-accent"
          />
        </div>
      )}

      <div className="space-y-1">
        <span className="text-xs text-zinc-500">Theme</span>
        <select
          value={themeName}
          onChange={(e) => setTheme(e.target.value)}
          className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-300"
        >
          {Object.keys(THEMES).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <div className="flex gap-1 pt-1">
          {(Object.entries(THEMES) as [string, ThemeColors][]).map(([name, colors]) => (
            <div
              key={name}
              className={`h-5 flex-1 cursor-pointer rounded border transition-opacity hover:opacity-80 ${
                themeName === name ? 'border-white' : 'border-transparent'
              }`}
              style={{
                background: `linear-gradient(90deg, ${colors.primary}, ${colors.secondary}, ${colors.tertiary})`,
              }}
              onClick={() => setTheme(name)}
              title={name}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

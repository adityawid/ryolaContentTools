import type { EqualizerBand } from '@spectrum/shared';
import { useStore } from '../store/useStore';
import { EQUALIZER_PRESETS } from '@spectrum/shared';
import { useAudioPlayer } from '../hooks/useAudioPlayer';

const LABELS = ['60Hz', '230Hz', '910Hz', '4kHz', '14kHz'];

export function EqualizerPanel() {
  const equalizer = useStore((s) => s.equalizer);
  const setEqualizerBand = useStore((s) => s.setEqualizerBand);
  const setEqualizerPreset = useStore((s) => s.setEqualizerPreset);
  const { setEqualizerBand: setRealBand, applyEqualizerPreset } = useAudioPlayer();

  const handleBandChange = (i: number, gain: number) => {
    setEqualizerBand(i, gain);
    setRealBand(i, gain);
  };

  const handlePresetChange = (name: string) => {
    setEqualizerPreset(name);
    applyEqualizerPreset(name);
  };

  return (
    <div className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Equalizer
      </h2>

      <select
        value={equalizer.preset}
        onChange={(e) => handlePresetChange(e.target.value)}
        className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-300"
      >
        {Object.keys(EQUALIZER_PRESETS).map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>

      <div className="flex items-end justify-between gap-1" style={{ height: 120 }}>
        {equalizer.bands.map((band: EqualizerBand, i: number) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <input
              type="range"
              min={-12}
              max={12}
              step={0.5}
              value={band.gain}
              onChange={(e) => handleBandChange(i, parseFloat(e.target.value))}
              className="w-full rotate-180 accent-accent"
              style={{
                writingMode: 'vertical-lr' as any,
                direction: 'rtl',
                height: 80,
              }}
            />
            <span className="text-[10px] text-zinc-600">{LABELS[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

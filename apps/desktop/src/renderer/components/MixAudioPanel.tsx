import { useState, useCallback } from 'react';

interface AudioTrack {
  id: string;
  name: string;
  volume: number;
  muted: boolean;
}

export function MixAudioPanel() {
  const [tracks, setTracks] = useState<AudioTrack[]>([]);

  const handleAddTrack = useCallback(async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      setTracks((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          name: file.name.replace(/\.[^.]+$/, ''),
          volume: 100,
          muted: false,
        },
      ]);
    };
    input.click();
  }, []);

  const updateTrack = useCallback((id: string, updates: Partial<AudioTrack>) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
  }, []);

  const removeTrack = useCallback((id: string) => {
    setTracks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Mix Audio
      </h2>

      {tracks.length === 0 ? (
        <div className="rounded border border-dashed border-zinc-700 p-6 text-center">
          <p className="text-xs text-zinc-500">No tracks loaded</p>
          <p className="mt-1 text-[10px] text-zinc-600">
            Add audio files to start mixing
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {tracks.map((track) => (
            <div
              key={track.id}
              className="rounded bg-zinc-800/50 p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-300 truncate">
                  {track.name}
                </span>
                <button
                  onClick={() => removeTrack(track.id)}
                  className="text-zinc-600 hover:text-red-400 text-[10px]"
                >
                  Remove
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-500 w-8">Vol</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={track.volume}
                  onChange={(e) =>
                    updateTrack(track.id, { volume: Number(e.target.value) })
                  }
                  className="flex-1 h-1 accent-accent"
                />
                <span className="text-[10px] text-zinc-400 w-8 text-right">
                  {track.volume}%
                </span>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() =>
                    updateTrack(track.id, { muted: !track.muted })
                  }
                  className={`rounded px-2 py-0.5 text-[10px] transition-colors ${
                    track.muted
                      ? 'bg-red-900/50 text-red-400'
                      : 'bg-zinc-700 text-zinc-400 hover:bg-zinc-600'
                  }`}
                >
                  {track.muted ? 'Muted' : 'Mute'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={handleAddTrack}
        className="w-full rounded border border-dashed border-zinc-700 px-3 py-2 text-xs text-zinc-400 transition-colors hover:border-accent hover:text-accent"
      >
        + Add Track
      </button>
    </div>
  );
}

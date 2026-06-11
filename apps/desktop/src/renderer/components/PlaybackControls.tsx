import { useRef } from 'react';
import { useStore } from '../store/useStore';
import { useAudioPlayer } from '../hooks/useAudioPlayer';

export function PlaybackControls() {
  const inputRef = useRef<HTMLInputElement>(null);
  const audio = useStore((s) => s.audio);
  const audioFile = useStore((s) => s.audioFile);
  const { loadFile, togglePlay, stop, seek, setVolume, toggleMute, toggleLoop } =
    useAudioPlayer();

  const handleFileSelect = () => {
    inputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await loadFile(file);
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Audio
      </h2>

      <input
        ref={inputRef}
        type="file"
        accept=".mp3,.wav"
        onChange={handleFileChange}
        className="hidden"
      />

      <button
        onClick={handleFileSelect}
        className="w-full rounded border border-dashed border-zinc-700 px-3 py-2 text-xs text-zinc-400 transition-colors hover:border-zinc-500 hover:text-zinc-300"
      >
        {audioFile ? audioFile.name : 'Import Audio (MP3/WAV)'}
      </button>

      {audioFile && (
        <>
          <div className="flex items-center gap-2">
            <button
              onClick={togglePlay}
              className="rounded bg-accent px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-accent/80"
            >
              {audio.isPlaying && !audio.isPaused ? 'Pause' : 'Play'}
            </button>
            <button
              onClick={stop}
              className="rounded bg-zinc-800 px-3 py-1 text-xs text-zinc-400 transition-colors hover:bg-zinc-700"
            >
              Stop
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span>{formatTime(audio.currentTime)}</span>
            <input
              type="range"
              min={0}
              max={audio.duration || 100}
              value={audio.currentTime}
              onChange={(e) => seek(parseFloat(e.target.value))}
              className="flex-1 accent-accent"
            />
            <span>{formatTime(audio.duration)}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleMute}
              className={`rounded px-2 py-1 text-xs transition-colors ${
                audio.isMuted
                  ? 'bg-accent text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              }`}
            >
              M
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={audio.volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="flex-1 accent-accent"
            />
            <button
              onClick={toggleLoop}
              className={`rounded px-2 py-1 text-xs transition-colors ${
                audio.isLooping
                  ? 'bg-accent text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              }`}
            >
              L
            </button>
          </div>
        </>
      )}
    </div>
  );
}

import { useState, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { ExportEngine } from '@spectrum/export-engine';
import { EXPORT_RESOLUTIONS } from '@spectrum/shared';
import { Compositor, BackgroundLayer, SpectrumLayer, AlbumCoverLayer, MetadataLayer } from '@spectrum/composition-engine';

export function ExportPanel() {
  const [resolution, setResolution] = useState<'720p' | '1080p'>('1080p');
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');

  const audioBuffer = useStore((s) => s.audioBuffer);
  const audioFile = useStore((s) => s.audioFile);
  const visualizer = useStore((s) => s.visualizer);
  const background = useStore((s) => s.background);
  const albumCover = useStore((s) => s.albumCover);
  const metadata = useStore((s) => s.metadata);

  const handleExport = useCallback(async () => {
    if (!audioBuffer || !audioFile) {
      setStatus('Import audio first');
      return;
    }

    const baseName = audioFile.name.replace(/\.[^.]+$/, '');
    const win = window as any;
    let savePath: string | null = null;

    if (win.electronAPI?.saveFileDialog) {
      try {
        const result = await win.electronAPI.saveFileDialog({
          title: 'Save Visualizer',
          defaultPath: `${baseName}_visualizer.mp4`,
          filters: [{ name: 'MP4 Video', extensions: ['mp4'] }],
        });
        if (result.canceled || !result.filePath) {
          setStatus('Export cancelled');
          return;
        }
        savePath = result.filePath;
      } catch {
        savePath = null;
      }
    }

    setExporting(true);
    setProgress(0);
    setStatus('Preparing...');

    try {
      const res = EXPORT_RESOLUTIONS[resolution];
      const canvas = document.createElement('canvas');
      canvas.width = res.width;
      canvas.height = res.height;
      const compositor = new Compositor(canvas);

      const spectrumLayer = new SpectrumLayer(canvas, visualizer.colors);
      spectrumLayer.setMode(visualizer.mode);
      spectrumLayer.setSensitivity(visualizer.sensitivity);

      compositor.setLayers([
        new BackgroundLayer(background),
        albumCover.src ? new AlbumCoverLayer(albumCover) : null,
        spectrumLayer,
        new MetadataLayer(metadata),
      ].filter(Boolean) as any);

      const engine = new ExportEngine(visualizer.barCount);
      engine.setCompositor(compositor);

      const blob = await engine.export(
        audioBuffer,
        { resolution, outputPath: '' },
        (p: number, stage: string) => {
          setProgress(Math.round(p));
          setStatus(stage);
        },
      );

      engine.dispose();

      if (!blob) {
        setStatus('Export failed: no output');
        return;
      }

      if (savePath && win.electronAPI?.writeFile) {
        const buf = await blob.arrayBuffer();
        await win.electronAPI.writeFile(savePath, buf);
        setStatus(`Saved: ${savePath}`);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${baseName}_visualizer.mp4`;
        a.click();
        setStatus('Downloading — check your Downloads folder');
        setTimeout(() => {
          URL.revokeObjectURL(url);
          setStatus('Download complete');
        }, 3000);
      }
    } catch (err) {
      setStatus(`Export failed: ${(err as Error).message}`);
    } finally {
      setExporting(false);
    }
  }, [audioBuffer, audioFile, resolution, visualizer, background, albumCover, metadata]);

  return (
    <div className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Export
      </h2>

      <div className="flex gap-1">
        <button
          onClick={() => setResolution('720p')}
          className={`flex-1 rounded px-2 py-1 text-xs transition-colors ${
            resolution === '720p'
              ? 'bg-accent text-white'
              : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
          }`}
        >
          720p
        </button>
        <button
          onClick={() => setResolution('1080p')}
          className={`flex-1 rounded px-2 py-1 text-xs transition-colors ${
            resolution === '1080p'
              ? 'bg-accent text-white'
              : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
          }`}
        >
          1080p
        </button>
      </div>

      <button
        onClick={handleExport}
        disabled={exporting || !audioBuffer}
        className="w-full rounded bg-accent px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-accent/80 disabled:opacity-50"
      >
        {exporting ? `Exporting ${progress}%` : 'Export MP4'}
      </button>

      {status && (
        <p className="text-center text-[10px] text-zinc-600">{status}</p>
      )}

      {exporting && (
        <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}

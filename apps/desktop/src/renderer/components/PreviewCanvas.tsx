import { useRef } from 'react';
import { useVisualizerLoop } from '../hooks/useVisualizerLoop';

export function PreviewCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useVisualizerLoop(canvasRef);

  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-950">
      <canvas
        ref={canvasRef}
        className="h-full w-full"
        style={{ aspectRatio: '16/9', maxHeight: '100%', maxWidth: '100%' }}
      />
    </div>
  );
}

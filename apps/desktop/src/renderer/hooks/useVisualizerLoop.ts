import { useEffect, useRef } from 'react';
import { VisualizerCanvas } from '@spectrum/visualizer-engine';
import { useStore } from '../store/useStore';
import { getAudioEngine, getFFTData } from './useAudioPlayer';

export function useVisualizerLoop(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const vizRef = useRef<VisualizerCanvas | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const colors = useStore.getState().visualizer.colors;
    const viz = new VisualizerCanvas(canvas, colors);
    vizRef.current = viz;

    const unsub = useStore.subscribe((s) => {
      if (vizRef.current) {
        vizRef.current.colors = s.visualizer.colors;
      }
    });

    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        const w = parent.clientWidth;
        const h = parent.clientHeight;
        canvas.width = w;
        canvas.height = h;
        vizRef.current?.resize(w, h);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      const { frequency } = getFFTData();
      vizRef.current?.render(frequency);
      rafRef.current = requestAnimationFrame(render);
    };
    rafRef.current = requestAnimationFrame(render);

    return () => {
      unsub();
      window.removeEventListener('resize', resize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      viz.dispose();
    };
  }, [canvasRef]);

  useEffect(() => {
    const unsub = useStore.subscribe((s) => {
      const viz = vizRef.current;
      if (!viz) return;
      viz.setMode(s.visualizer.mode);
      viz.sensitivity = s.visualizer.sensitivity;
    });
    return unsub;
  }, []);
}

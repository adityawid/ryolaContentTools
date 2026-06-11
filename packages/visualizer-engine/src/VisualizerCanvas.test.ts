import { describe, it, expect } from 'vitest';
import { VisualizerCanvas } from './VisualizerCanvas';
import { THEMES } from '@spectrum/shared';

describe('VisualizerCanvas', () => {
  it('creates and renders without error', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const viz = new VisualizerCanvas(canvas, THEMES.Cyberpunk);
    const data = new Float32Array(64).fill(0.5);
    expect(() => viz.render(data)).not.toThrow();
  });

  it('switches modes', () => {
    const canvas = document.createElement('canvas');
    const viz = new VisualizerCanvas(canvas, THEMES.Cyberpunk);
    expect(() => viz.setMode('circle')).not.toThrow();
    expect(() => viz.setMode('wave')).not.toThrow();
    expect(() => viz.setMode('particles')).not.toThrow();
  });
});

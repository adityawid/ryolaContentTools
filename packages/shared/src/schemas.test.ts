import { describe, it, expect } from 'vitest';
import { projectSchema } from './schemas';
import { PROJECT_VERSION } from './constants';

describe('projectSchema', () => {
  it('validates a correct project', () => {
    const project = {
      version: PROJECT_VERSION,
      audioPath: '/path/to/audio.mp3',
      background: {
        type: 'gradient',
        value: '#000',
        gradientStart: '#000',
        gradientEnd: '#fff',
      },
      albumCover: {
        src: null,
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        borderRadius: 0,
        shadow: 0,
        animation: 'none',
      },
      metadata: {
        title: 'Test',
        artist: 'Test',
        album: 'Test',
        fontFamily: 'Arial',
        fontSize: 28,
        color: '#fff',
        fontWeight: 700,
        shadow: 8,
      },
      equalizer: {
        bands: [
          { frequency: 60, gain: 0 },
          { frequency: 230, gain: 0 },
          { frequency: 910, gain: 0 },
          { frequency: 4000, gain: 0 },
          { frequency: 14000, gain: 0 },
        ],
        preset: 'Flat',
      },
      visualizer: {
        mode: 'bars',
        barCount: 64,
        barSpacing: 2,
        sensitivity: 1,
        colors: {
          primary: '#ff00ff',
          secondary: '#00ffff',
          tertiary: '#ffff00',
          background: '#0d0221',
        },
      },
      theme: 'Cyberpunk',
      template: null,
    };
    const result = projectSchema.safeParse(project);
    expect(result.success).toBe(true);
  });

  it('rejects invalid gain values', () => {
    const project = {
      version: PROJECT_VERSION,
      audioPath: null,
      background: { type: 'solid', value: '#000' },
      albumCover: {
        src: null,
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        borderRadius: 0,
        shadow: 0,
        animation: 'none',
      },
      metadata: {
        title: '',
        artist: '',
        album: '',
        fontFamily: 'Arial',
        fontSize: 28,
        color: '#fff',
        fontWeight: 700,
        shadow: 8,
      },
      equalizer: {
        bands: [
          { frequency: 60, gain: 0 },
          { frequency: 230, gain: 0 },
          { frequency: 910, gain: 0 },
          { frequency: 4000, gain: 0 },
          { frequency: 14000, gain: 50 },
        ],
        preset: 'Flat',
      },
      visualizer: {
        mode: 'bars',
        barCount: 64,
        barSpacing: 2,
        sensitivity: 1,
        colors: {
          primary: '#ff00ff',
          secondary: '#00ffff',
          tertiary: '#ffff00',
          background: '#0d0221',
        },
      },
      theme: 'Cyberpunk',
      template: null,
    };
    const result = projectSchema.safeParse(project);
    expect(result.success).toBe(false);
  });
});

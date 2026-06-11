import type { EqualizerBand, ThemeColors } from './types';

export const PROJECT_VERSION = '1.0.0';

export const EQUALIZER_BANDS: EqualizerBand[] = [
  { frequency: 60, gain: 0 },
  { frequency: 230, gain: 0 },
  { frequency: 910, gain: 0 },
  { frequency: 4000, gain: 0 },
  { frequency: 14000, gain: 0 },
];

export const EQUALIZER_PRESETS: Record<string, EqualizerBand[]> = {
  Flat: [
    { frequency: 60, gain: 0 },
    { frequency: 230, gain: 0 },
    { frequency: 910, gain: 0 },
    { frequency: 4000, gain: 0 },
    { frequency: 14000, gain: 0 },
  ],
  'Bass Boost': [
    { frequency: 60, gain: 6 },
    { frequency: 230, gain: 4 },
    { frequency: 910, gain: 0 },
    { frequency: 4000, gain: 0 },
    { frequency: 14000, gain: 0 },
  ],
  Acoustic: [
    { frequency: 60, gain: 2 },
    { frequency: 230, gain: 3 },
    { frequency: 910, gain: 2 },
    { frequency: 4000, gain: 1 },
    { frequency: 14000, gain: 0 },
  ],
  Electronic: [
    { frequency: 60, gain: 4 },
    { frequency: 230, gain: 2 },
    { frequency: 910, gain: -1 },
    { frequency: 4000, gain: 2 },
    { frequency: 14000, gain: 3 },
  ],
  Rock: [
    { frequency: 60, gain: 3 },
    { frequency: 230, gain: 2 },
    { frequency: 910, gain: 1 },
    { frequency: 4000, gain: -1 },
    { frequency: 14000, gain: 0 },
  ],
  Pop: [
    { frequency: 60, gain: 2 },
    { frequency: 230, gain: 3 },
    { frequency: 910, gain: 2 },
    { frequency: 4000, gain: 1 },
    { frequency: 14000, gain: 1 },
  ],
};

export const THEMES: Record<string, ThemeColors> = {
  Cyberpunk: {
    primary: '#ff00ff',
    secondary: '#00ffff',
    tertiary: '#ffff00',
    background: '#0d0221',
  },
  Synthwave: {
    primary: '#ff6b9d',
    secondary: '#c77dff',
    tertiary: '#ffd166',
    background: '#1a0533',
  },
  Matrix: {
    primary: '#00ff41',
    secondary: '#008f11',
    tertiary: '#003b00',
    background: '#000000',
  },
  Glacier: {
    primary: '#00b4d8',
    secondary: '#48cae4',
    tertiary: '#90e0ef',
    background: '#03045e',
  },
  Sunset: {
    primary: '#ff6b35',
    secondary: '#f7c59f',
    tertiary: '#ff3366',
    background: '#1a0a2e',
  },
};

export const EXPORT_RESOLUTIONS = {
  '720p': { width: 1280, height: 720 },
  '1080p': { width: 1920, height: 1080 },
} as const;

export const FPS = 30;

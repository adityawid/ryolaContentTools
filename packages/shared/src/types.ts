export interface AudioState {
  isPlaying: boolean;
  isPaused: boolean;
  duration: number;
  currentTime: number;
  volume: number;
  isMuted: boolean;
  isLooping: boolean;
}

export interface EqualizerBand {
  frequency: number;
  gain: number;
}

export interface EqualizerState {
  bands: EqualizerBand[];
  preset: string;
}

export type VisualizerMode = 'bars' | 'circle' | 'wave' | 'particles';

export interface VisualizerConfig {
  mode: VisualizerMode;
  barCount: number;
  barSpacing: number;
  sensitivity: number;
  colors: ThemeColors;
}

export interface ThemeColors {
  primary: string;
  secondary: string;
  tertiary: string;
  background: string;
}

export interface BackgroundConfig {
  type: 'solid' | 'gradient' | 'image';
  value: string;
  gradientStart?: string;
  gradientEnd?: string;
}

export interface AlbumCoverConfig {
  src: string | null;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  borderRadius: number;
  shadow: number;
  animation: 'none' | 'pulse' | 'rotate';
}

export interface MetadataConfig {
  title: string;
  artist: string;
  album: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  fontWeight: number;
  shadow: number;
}

export type TemplateId = 'monstercat' | 'ncs' | 'podcast' | 'minimal';

export interface Project {
  version: string;
  audioPath: string | null;
  background: BackgroundConfig;
  albumCover: AlbumCoverConfig;
  metadata: MetadataConfig;
  equalizer: EqualizerState;
  visualizer: VisualizerConfig;
  theme: string;
  template: TemplateId | null;
}

export interface ExportSettings {
  resolution: '720p' | '1080p';
  outputPath: string;
}

import type {
  VisualizerMode,
  ThemeColors,
  BackgroundConfig,
  AlbumCoverConfig,
  MetadataConfig,
  VisualizerConfig,
} from '@spectrum/shared';

export interface TemplateConfig {
  name: string;
  visualizer: {
    mode: VisualizerMode;
    barCount?: number;
  };
  background: BackgroundConfig;
  albumCover: Partial<AlbumCoverConfig>;
  metadata: Partial<MetadataConfig>;
  colors: ThemeColors;
}

import type { TemplateConfig } from './types';
import type {
  VisualizerConfig,
  BackgroundConfig,
  AlbumCoverConfig,
  MetadataConfig,
  TemplateId,
  ThemeColors,
} from '@spectrum/shared';
import { THEMES } from '@spectrum/shared';

const templates: Record<TemplateId, TemplateConfig> = {
  monstercat: {
    name: 'Monstercat',
    visualizer: {
      mode: 'bars',
      barCount: 64,
    },
    background: {
      type: 'gradient',
      value: '#0f0f1a',
      gradientStart: '#0f0f1a',
      gradientEnd: '#1a0f2e',
    },
    albumCover: {
      x: 0,
      y: 0,
      scale: 1,
      borderRadius: 0,
      shadow: 0,
    },
    metadata: {
      fontFamily: 'Arial, sans-serif',
      fontSize: 28,
      color: '#ffffff',
      fontWeight: 700,
      shadow: 8,
    },
    colors: THEMES.Cyberpunk,
  },
  ncs: {
    name: 'NCS',
    visualizer: {
      mode: 'circle',
      barCount: 48,
    },
    background: {
      type: 'gradient',
      value: '#0a0a0a',
      gradientStart: '#0a0a0a',
      gradientEnd: '#1a1a2e',
    },
    albumCover: {
      x: 0,
      y: 0,
      scale: 0.8,
      borderRadius: 50,
      shadow: 10,
    },
    metadata: {
      fontFamily: 'Arial, sans-serif',
      fontSize: 24,
      color: '#00d4ff',
      fontWeight: 600,
      shadow: 6,
    },
    colors: THEMES.Synthwave,
  },
  podcast: {
    name: 'Podcast',
    visualizer: {
      mode: 'wave',
    },
    background: {
      type: 'solid',
      value: '#1a1a2e',
    },
    albumCover: {
      x: 0,
      y: 0,
      scale: 0.6,
      borderRadius: 50,
      shadow: 8,
    },
    metadata: {
      fontFamily: 'Arial, sans-serif',
      fontSize: 32,
      color: '#ffffff',
      fontWeight: 700,
      shadow: 4,
    },
    colors: THEMES.Glacier,
  },
  minimal: {
    name: 'Minimal',
    visualizer: {
      mode: 'bars',
      barCount: 32,
    },
    background: {
      type: 'solid',
      value: '#000000',
    },
    albumCover: {
      src: null,
      x: 0,
      y: 0,
      scale: 0,
      borderRadius: 0,
      shadow: 0,
      animation: 'none',
    },
    metadata: {
      fontFamily: 'Arial, sans-serif',
      fontSize: 20,
      color: '#aaaaaa',
      fontWeight: 400,
      shadow: 0,
    },
    colors: THEMES.Matrix,
  },
};

export class TemplateEngine {
  getTemplate(id: TemplateId): TemplateConfig {
    const template = templates[id];
    if (!template) {
      throw new Error(`Template "${id}" not found`);
    }
    return { ...template, albumCover: { ...template.albumCover } };
  }

  getTemplateIds(): TemplateId[] {
    return Object.keys(templates) as TemplateId[];
  }

  applyVisualizerConfig(template: TemplateConfig): Partial<VisualizerConfig> {
    return {
      mode: template.visualizer.mode,
      barCount: template.visualizer.barCount ?? 64,
    };
  }

  applyBackgroundConfig(template: TemplateConfig): BackgroundConfig {
    return { ...template.background };
  }

  applyAlbumCoverConfig(template: TemplateConfig): AlbumCoverConfig {
    return {
      src: null,
      x: template.albumCover.x ?? 0,
      y: template.albumCover.y ?? 0,
      scale: template.albumCover.scale ?? 1,
      rotation: template.albumCover.rotation ?? 0,
      borderRadius: template.albumCover.borderRadius ?? 0,
      shadow: template.albumCover.shadow ?? 0,
      animation: template.albumCover.animation ?? 'none',
    };
  }

  applyMetadataConfig(template: TemplateConfig): MetadataConfig {
    return {
      title: '',
      artist: '',
      album: '',
      fontFamily: template.metadata.fontFamily ?? 'Arial, sans-serif',
      fontSize: template.metadata.fontSize ?? 24,
      color: template.metadata.color ?? '#ffffff',
      fontWeight: template.metadata.fontWeight ?? 600,
      shadow: template.metadata.shadow ?? 4,
    };
  }

  applyColors(template: TemplateConfig): ThemeColors {
    return { ...template.colors };
  }
}

import { create } from 'zustand';
import type {
  AudioState,
  EqualizerState,
  EqualizerBand,
  VisualizerConfig,
  BackgroundConfig,
  AlbumCoverConfig,
  MetadataConfig,
  TemplateId,
  ThemeColors,
  Project,
} from '@spectrum/shared';
import type { ChannelInfo, MetricSummary, ChannelMetrics, TimeRange, AuthStatus } from '@spectrum/youtube-engine';
import {
  EQUALIZER_BANDS,
  THEMES,
  EQUALIZER_PRESETS,
  PROJECT_VERSION,
} from '@spectrum/shared';
import type { ExportSettings } from '@spectrum/shared';

export type TabId = 'spectrum' | 'mix-audio' | 'dashboard';

interface Store {
  audio: AudioState;
  equalizer: EqualizerState;
  visualizer: VisualizerConfig;
  background: BackgroundConfig;
  albumCover: AlbumCoverConfig;
  metadata: MetadataConfig;
  themeName: string;
  currentTemplate: TemplateId | null;
  audioFile: File | null;
  audioBuffer: AudioBuffer | null;
  activeTab: TabId;

  dashboard: {
    authStatus: AuthStatus;
    userEmail: string | null;
    userName: string | null;
    channels: ChannelInfo[];
    selectedChannelId: string | null;
    timeRange: TimeRange;
    overview: MetricSummary | null;
    channelMetrics: Record<string, ChannelMetrics>;
    viewMode: 'overview' | 'detail';
    loading: boolean;
    error: string | null;
  };
  setDashboard: (partial: Partial<Store['dashboard']>) => void;
  setDashboardLoading: (loading: boolean) => void;
  setDashboardError: (error: string | null) => void;
  selectChannel: (channelId: string | null) => void;
  setTimeRange: (timeRange: TimeRange) => void;
  addChannels: (channels: ChannelInfo[]) => void;
  removeChannel: (channelId: string) => void;

  setAudio: (partial: Partial<AudioState>) => void;
  setAudioFile: (file: File | null, buffer: AudioBuffer | null) => void;
  setEqualizerBand: (index: number, gain: number) => void;
  setEqualizerPreset: (preset: string) => void;
  setVisualizerConfig: (partial: Partial<VisualizerConfig>) => void;
  setVisualizerMode: (mode: VisualizerConfig['mode']) => void;
  setBackground: (config: BackgroundConfig) => void;
  setAlbumCover: (partial: Partial<AlbumCoverConfig>) => void;
  setAlbumCoverSrc: (src: string | null) => void;
  setMetadata: (partial: Partial<MetadataConfig>) => void;
  setTheme: (name: string) => void;
  applyTemplate: (id: TemplateId | null) => void;
  getProject: () => Project;
  loadProject: (project: Project) => void;
  resetProject: () => void;
  setActiveTab: (tab: TabId) => void;
}

const defaultState = {
  audio: {
    isPlaying: false,
    isPaused: false,
    duration: 0,
    currentTime: 0,
    volume: 1,
    isMuted: false,
    isLooping: false,
  } as AudioState,
  equalizer: {
    bands: EQUALIZER_BANDS.map((b: EqualizerBand) => ({ ...b })),
    preset: 'Flat',
  } as EqualizerState,
  visualizer: {
    mode: 'bars' as const,
    barCount: 64,
    barSpacing: 2,
    sensitivity: 1,
    colors: THEMES.Cyberpunk,
  } as VisualizerConfig,
  background: {
    type: 'gradient' as const,
    value: '#0f0f1a',
    gradientStart: '#0f0f1a',
    gradientEnd: '#1a0f2e',
  } as BackgroundConfig,
  albumCover: {
    src: null,
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0,
    borderRadius: 0,
    shadow: 0,
    animation: 'none' as const,
  } as AlbumCoverConfig,
  metadata: {
    title: '',
    artist: '',
    album: '',
    fontFamily: 'Arial, sans-serif',
    fontSize: 28,
    color: '#ffffff',
    fontWeight: 700,
    shadow: 8,
  } as MetadataConfig,
  themeName: 'Cyberpunk',
  currentTemplate: null as TemplateId | null,
  audioFile: null as File | null,
  audioBuffer: null as AudioBuffer | null,
  activeTab: 'spectrum' as TabId,
  dashboard: {
    authStatus: 'disconnected' as AuthStatus,
    userEmail: null,
    userName: null,
    channels: [] as ChannelInfo[],
    selectedChannelId: null,
    timeRange: { preset: '28d', startDate: null, endDate: null } as TimeRange,
    overview: null,
    channelMetrics: {} as Record<string, ChannelMetrics>,
    viewMode: 'overview' as const,
    loading: false,
    error: null,
  },
};

export const useStore = create<Store>((set, get) => ({
  ...defaultState,

  setAudio: (partial) =>
    set((state) => ({ audio: { ...state.audio, ...partial } })),

  setAudioFile: (file, buffer) => set({ audioFile: file, audioBuffer: buffer }),

  setEqualizerBand: (index, gain) =>
    set((state) => {
      const bands = state.equalizer.bands.map((b: EqualizerBand, i: number) =>
        i === index ? { ...b, gain } : b,
      );
      return { equalizer: { bands, preset: 'Custom' } };
    }),

  setEqualizerPreset: (preset) =>
    set((state) => {
      const presetBands = EQUALIZER_PRESETS[preset];
      if (!presetBands) return state;
      return {
        equalizer: {
          bands: presetBands.map((b: EqualizerBand) => ({ ...b })),
          preset,
        },
      };
    }),

  setVisualizerConfig: (partial) =>
    set((state) => ({ visualizer: { ...state.visualizer, ...partial } })),

  setVisualizerMode: (mode) =>
    set((state) => ({ visualizer: { ...state.visualizer, mode } })),

  setBackground: (config) => set({ background: config }),

  setAlbumCover: (partial) =>
    set((state) => ({ albumCover: { ...state.albumCover, ...partial } })),

  setAlbumCoverSrc: (src) =>
    set((state) => ({ albumCover: { ...state.albumCover, src } })),

  setMetadata: (partial) =>
    set((state) => ({ metadata: { ...state.metadata, ...partial } })),

  setTheme: (name) => {
    const colors = THEMES[name];
    if (colors) {
      set({
        themeName: name,
        visualizer: { ...get().visualizer, colors },
      });
    }
  },

  applyTemplate: (id) => {
    if (!id) {
      set({ currentTemplate: null });
      return;
    }
    const { TemplateEngine } = require('@spectrum/template-engine');
    const engine = new TemplateEngine();
    const template = engine.getTemplate(id);
    set({
      currentTemplate: id,
      visualizer: {
        ...get().visualizer,
        ...engine.applyVisualizerConfig(template),
        colors: engine.applyColors(template),
      },
      background: engine.applyBackgroundConfig(template),
      albumCover: engine.applyAlbumCoverConfig(template),
      metadata: engine.applyMetadataConfig(template),
      themeName: id.charAt(0).toUpperCase() + id.slice(1),
    });
  },

  getProject: () => {
    const state = get();
    return {
      version: PROJECT_VERSION,
      audioPath: state.audioFile ? (state.audioFile as any).path || state.audioFile.name : null,
      background: state.background,
      albumCover: state.albumCover,
      metadata: state.metadata,
      equalizer: state.equalizer,
      visualizer: state.visualizer,
      theme: state.themeName,
      template: state.currentTemplate,
    };
  },

  loadProject: (project: Project) => {
    set({
      background: project.background,
      albumCover: project.albumCover,
      metadata: project.metadata,
      equalizer: project.equalizer,
      visualizer: project.visualizer,
      themeName: project.theme,
      currentTemplate: project.template,
    });
  },

  resetProject: () => {
    set({ ...defaultState });
  },

  setActiveTab: (tab) => set({ activeTab: tab }),

  setDashboard: (partial) =>
    set((state) => ({ dashboard: { ...state.dashboard, ...partial } })),

  setDashboardLoading: (loading) =>
    set((state) => ({ dashboard: { ...state.dashboard, loading, error: loading ? null : state.dashboard.error } })),

  setDashboardError: (error) =>
    set((state) => ({ dashboard: { ...state.dashboard, error, loading: false } })),

  selectChannel: (channelId) =>
    set((state) => ({
      dashboard: {
        ...state.dashboard,
        selectedChannelId: channelId,
        viewMode: channelId ? 'detail' : 'overview',
      },
    })),

  setTimeRange: (timeRange) =>
    set((state) => ({
      dashboard: { ...state.dashboard, timeRange },
    })),

  addChannels: (newChannels) =>
    set((state) => {
      const existingIds = new Set(state.dashboard.channels.map((c) => c.id));
      const merged = [
        ...state.dashboard.channels,
        ...newChannels.filter((c) => !existingIds.has(c.id)),
      ];
      return { dashboard: { ...state.dashboard, channels: merged } };
    }),

  removeChannel: (channelId) =>
    set((state) => {
      const channels = state.dashboard.channels.filter((c) => c.id !== channelId);
      const newChannelMetrics = { ...state.dashboard.channelMetrics };
      delete newChannelMetrics[channelId];
      const selectedChannelId =
        state.dashboard.selectedChannelId === channelId ? null : state.dashboard.selectedChannelId;
      return {
        dashboard: {
          ...state.dashboard,
          channels,
          channelMetrics: newChannelMetrics,
          selectedChannelId,
          authStatus: channels.length === 0 ? 'disconnected' as const : state.dashboard.authStatus,
          userEmail: channels.length === 0 ? null : state.dashboard.userEmail,
          userName: channels.length === 0 ? null : state.dashboard.userName,
        },
      };
    }),
}));

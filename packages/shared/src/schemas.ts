import { z } from 'zod';

export const equalizerBandSchema = z.object({
  frequency: z.number(),
  gain: z.number().min(-12).max(12),
});

export const equalizerStateSchema = z.object({
  bands: z.array(equalizerBandSchema).length(5),
  preset: z.string(),
});

export const visualizerConfigSchema = z.object({
  mode: z.enum(['bars', 'circle', 'wave', 'particles']),
  barCount: z.number().min(8).max(128),
  barSpacing: z.number().min(0).max(10),
  sensitivity: z.number().min(0.1).max(5),
  colors: z.object({
    primary: z.string(),
    secondary: z.string(),
    tertiary: z.string(),
    background: z.string(),
  }),
});

export const backgroundConfigSchema = z.object({
  type: z.enum(['solid', 'gradient', 'image']),
  value: z.string(),
  gradientStart: z.string().optional(),
  gradientEnd: z.string().optional(),
});

export const albumCoverConfigSchema = z.object({
  src: z.string().nullable(),
  x: z.number(),
  y: z.number(),
  scale: z.number(),
  rotation: z.number(),
  borderRadius: z.number(),
  shadow: z.number(),
  animation: z.enum(['none', 'pulse', 'rotate']),
});

export const metadataConfigSchema = z.object({
  title: z.string(),
  artist: z.string(),
  album: z.string(),
  fontFamily: z.string(),
  fontSize: z.number(),
  color: z.string(),
  fontWeight: z.number(),
  shadow: z.number(),
});

export const projectSchema = z.object({
  version: z.string(),
  audioPath: z.string().nullable(),
  background: backgroundConfigSchema,
  albumCover: albumCoverConfigSchema,
  metadata: metadataConfigSchema,
  equalizer: equalizerStateSchema,
  visualizer: visualizerConfigSchema,
  theme: z.string(),
  template: z.enum(['monstercat', 'ncs', 'podcast', 'minimal']).nullable(),
});

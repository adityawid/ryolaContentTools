import { describe, it, expect } from 'vitest';
import { FFTProcessor } from './FFTProcessor';

describe('FFTProcessor', () => {
  it('processes frequency data into bands', () => {
    const processor = new FFTProcessor(64);
    const input = new Uint8Array(128);
    for (let i = 0; i < 128; i++) {
      input[i] = Math.floor(Math.random() * 256);
    }
    const result = processor.process(input, 1);
    expect(result.length).toBe(64);
    result.forEach((v) => {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    });
  });

  it('smooths data between frames', () => {
    const processor = new FFTProcessor(64);
    const current = new Float32Array(64).fill(1);
    const previous = new Float32Array(64).fill(0);
    const result = processor.smooth(current, previous, 0.5);
    result.forEach((v) => expect(v).toBe(0.5));
  });
});

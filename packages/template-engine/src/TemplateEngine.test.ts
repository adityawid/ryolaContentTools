import { describe, it, expect } from 'vitest';
import { TemplateEngine } from './TemplateEngine';

describe('TemplateEngine', () => {
  it('returns all template IDs', () => {
    const engine = new TemplateEngine();
    const ids = engine.getTemplateIds();
    expect(ids).toContain('monstercat');
    expect(ids).toContain('ncs');
    expect(ids).toContain('podcast');
    expect(ids).toContain('minimal');
  });

  it('applies Monstercat template correctly', () => {
    const engine = new TemplateEngine();
    const template = engine.getTemplate('monstercat');
    expect(template.visualizer.mode).toBe('bars');
    expect(template.visualizer.barCount).toBe(64);
  });

  it('applies NCS template with circle mode', () => {
    const engine = new TemplateEngine();
    const template = engine.getTemplate('ncs');
    expect(template.visualizer.mode).toBe('circle');
  });

  it('throws on unknown template', () => {
    const engine = new TemplateEngine();
    expect(() => engine.getTemplate('unknown' as any)).toThrow();
  });
});

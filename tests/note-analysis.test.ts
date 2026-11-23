import { describe, expect, it } from 'vitest';
import {
  allocate,
  analyzeNote,
  extractKeyIdeas,
  insertKeyIdeas,
  planForIdeaCount,
  planStudy,
} from '../src/lib/note-analysis.js';

const noteWithIdeas = (n: number) =>
  `# T\n\n## Resumen\n\nr\n\n## Ideas clave\n\n${Array.from({ length: n }, (_, i) => `- idea ${i + 1}`).join('\n')}\n`;

describe('note-analysis', () => {
  it('extrae ideas y detecta sección ausente', () => {
    expect(extractKeyIdeas(noteWithIdeas(2))).toHaveLength(2);
    expect(extractKeyIdeas('# T\n\ntexto largo '.repeat(10))).toBeNull();
  });

  it('dimensiona por nº de ideas: 2 no se trata como 20', () => {
    const micro = analyzeNote(noteWithIdeas(2));
    const huge = analyzeNote(noteWithIdeas(20));
    expect(micro.plan.tier).toBe('micro');
    expect(micro.plan.questions).toBe(2);
    expect(micro.plan.scenes).toBe(2);
    expect(micro.plan.cards).toBe(2);
    expect(huge.plan.tier).toBe('muyExtensa');
    expect(huge.plan.questions).toBe(12);
    expect(huge.plan.palaceParts).toBe(2);
    expect(huge.plan.maxChars).toBeGreaterThan(micro.plan.maxChars);
  });

  it('estima ideas sin sección (heurística)', () => {
    const analysis = analyzeNote('# T\n\n## Tema uno\n\nx\n\n## Tema dos\n\ny\n\n- bullet\n');
    expect(analysis.hasKeyIdeas).toBe(false);
    expect(analysis.ideaCount).toBe(3);
  });

  it('reparte preguntas en proporción a ideas (2 vs 20)', () => {
    const plan = planStudy([analyzeNote(noteWithIdeas(2)), analyzeNote(noteWithIdeas(20))]);
    expect(plan.allocation).toHaveLength(2);
    expect(plan.allocation[1]!).toBeGreaterThan(plan.allocation[0]!);
    expect(plan.allocation[0]).toBeGreaterThanOrEqual(1);
    expect(plan.allocation.reduce((a, b) => a + b, 0)).toBe(plan.questions);
  });

  it('allocate: suma exacta y mínimo 1', () => {
    expect(allocate(5, [0, 0])).toEqual([3, 2]);
    expect(allocate(3, [10, 0, 0])).toEqual([1, 1, 1]);
    expect(allocate(0, [1, 2])).toEqual([0, 0]);
  });

  it('planForIdeaCount tiene topes seguros', () => {
    expect(planForIdeaCount(0).questions).toBe(3);
    expect(planForIdeaCount(100).questions).toBeLessThanOrEqual(12);
  });

  it('inserta ## Ideas clave tras Resumen y no duplica', () => {
    const original = '# T\n\n## Resumen\n\nr\n\n## Transcripción\n\ntexto\n';
    const filled = insertKeyIdeas(original, ['una', 'dos']);
    expect(filled).toContain('## Ideas clave\n\n- una\n- dos');
    expect(filled.indexOf('## Resumen')).toBeLessThan(filled.indexOf('## Ideas clave'));
    expect(filled.indexOf('## Ideas clave')).toBeLessThan(filled.indexOf('## Transcripción'));
    expect(insertKeyIdeas(filled, ['otra'])).toBe(filled);
  });
});

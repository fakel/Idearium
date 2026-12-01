import { describe, expect, it } from 'vitest';
import {
  OBSIDIAN_CALLOUTS_ES,
  OBSIDIAN_MARKDOWN_RULES_EN,
  OBSIDIAN_MARKDOWN_RULES_ES,
} from '../src/lib/obsidian-markdown-rules.js';

describe('obsidian-markdown-rules', () => {
  it('documenta wikilink por nombre de archivo, pipe escapado en tablas y tags no numéricos', () => {
    for (const rules of [OBSIDIAN_MARKDOWN_RULES_ES, OBSIDIAN_MARKDOWN_RULES_EN]) {
      expect(rules).toMatch(/\[\[0007-[^\]]+\|0007\]\]/);
      expect(rules).toMatch(/\[\[(Nota|Note)\\\|Alias\]\]/);
      expect(rules).toContain('#1984book');
      expect(rules).toMatch(/#1984 (is invalid|es inválido)/);
    }
  });

  it('lista los callouts de estudio (question/warning/example/tip/important)', () => {
    for (const callout of ['[!question]', '[!warning]', '[!example]', '[!tip]', '[!important]']) {
      expect(OBSIDIAN_CALLOUTS_ES).toContain(callout);
    }
  });
});

import { randomUUID } from 'node:crypto';
import { readFile, readdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { hasKeyIdeas, insertKeyIdeas } from '../lib/note-analysis.js';
import { OBSIDIAN_MARKDOWN_RULES_ES } from '../lib/obsidian-markdown-rules.js';
import { assertInsideVault } from '../lib/vault-path.js';
import type { Indexer } from './indexer.service.js';

export interface IdeasLlm {
  completeJson<T>(request: {
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[];
    parse: (value: unknown) => T;
    inputChars?: number;
    temperature?: number;
  }): Promise<{ value: T }>;
}

export interface IdeasBackfillResult {
  scanned: number;
  generated: number;
  skipped: number;
  failed: Array<{ path: string; error: string }>;
}

export interface IdeasBackfillConfig {
  vaultPath: string;
  /** Notas con menos caracteres se dejan en paz (no hay nada que destilar). */
  minChars?: number;
}

const MIN_CHARS = 80;

/**
 * Reescaneo: las notas sin `## Ideas clave` reciben la sección generada
 * por el LLM a partir de su contenido, para que el análisis dinámico
 * (quiz/palacio/tarjetas) tenga un conteo fiable. Nunca toca notas
 * que ya la tienen, palacios ni estudios generados.
 */
export class IdeasBackfillService {
  private readonly minChars: number;

  constructor(
    private readonly config: IdeasBackfillConfig,
    private readonly llm: IdeasLlm,
    private readonly indexer?: Indexer,
  ) {
    this.minChars = config.minChars ?? MIN_CHARS;
  }

  async scanAll(): Promise<IdeasBackfillResult> {
    const result: IdeasBackfillResult = { scanned: 0, generated: 0, skipped: 0, failed: [] };
    const files = await this.listMarkdownFiles(path.resolve(this.config.vaultPath));
    for (const file of files) {
      result.scanned += 1;
      const relative = path.relative(path.resolve(this.config.vaultPath), file);
      if (isManaged(relative)) {
        result.skipped += 1;
        continue;
      }
      let raw: string;
      try {
        raw = await readFile(file, 'utf8');
      } catch {
        result.failed.push({ path: relative, error: 'no se pudo leer' });
        continue;
      }
      const parsed = matter(raw);
      const body = parsed.content.trim();
      if (hasKeyIdeas(body) || body.length < this.minChars) {
        result.skipped += 1;
        continue;
      }
      try {
        const ideas = await this.generate(body);
        if (ideas.length === 0) {
          result.skipped += 1;
          continue;
        }
        const updated = matter.stringify(insertKeyIdeas(parsed.content.replace(/\s+$/, '\n'), ideas), parsed.data);
        const tmp = `${file}.tmp-${randomUUID()}`;
        await writeFile(tmp, updated, 'utf8');
        await assertInsideVault(this.config.vaultPath, tmp).catch(() => tmp);
        await rename(tmp, file);
        await this.indexer?.indexFile(file, { force: true }).catch(() => undefined);
        result.generated += 1;
      } catch (error) {
        result.failed.push({ path: relative, error: error instanceof Error ? error.message : String(error) });
      }
    }
    return result;
  }

  private async generate(body: string): Promise<string[]> {
    const result = await this.llm.completeJson({
      messages: [
        {
          role: 'system',
          content: [
            'Destilas las ideas clave de una nota personal.',
            'Devuelve SOLO JSON válido: {"key_ideas":["...","..."]}',
            'Extrae entre 1 y 20 ideas, una por elemento: cada idea debe ser una frase breve y autocontenida.',
            'No inventes contenido que no esté en la nota. Mantén el idioma de la nota.',
            OBSIDIAN_MARKDOWN_RULES_ES,
          ].join('\n'),
        },
        { role: 'user', content: body.slice(0, 12_000) },
      ],
      parse: (value: unknown): string[] => {
        const record = (typeof value === 'string' ? JSON.parse(value) : value) as { key_ideas?: unknown };
        if (!Array.isArray(record?.key_ideas)) throw new Error('La respuesta no contiene key_ideas.');
        return record.key_ideas
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 20);
      },
      inputChars: body.length,
      temperature: 0.3,
    });
    return result.value;
  }

  private async listMarkdownFiles(root: string): Promise<string[]> {
    const entries = await readdir(root, { recursive: true, withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
      .map((entry) => path.join(entry.parentPath, entry.name))
      .filter(
        (file) =>
          !file.includes(`${path.sep}.obsidian${path.sep}`) && !file.includes(`${path.sep}.trash${path.sep}`),
      );
  }
}

function isManaged(relativePath: string): boolean {
  const segments = relativePath.split(path.sep);
  if (segments[0] === 'Palacios') return true;
  return /^\d{4}-\d{2}-\d{2}-(cluster|palacio)-/.test(path.basename(relativePath));
}

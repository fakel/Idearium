import { createHash, randomUUID } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { assertInsideVault } from '../lib/vault-path.js';
import type { Indexer } from './indexer.service.js';
import { OBSIDIAN_MARKDOWN_RULES_ES } from '../lib/obsidian-markdown-rules.js';
import type { NoteSelectorService } from './note-selector.service.js';

export interface NoteUpdateLlm {
  completeText(request: {
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[];
    inputChars?: number;
    temperature?: number;
  }): Promise<{ value: string }>;
}

export interface NoteUpdateProposal {
  path: string;
  relativePath: string;
  title: string;
  original: string;
  updated: string;
  /** Hash del archivo en el momento de la propuesta; apply lo verifica. */
  originalHash: string;
}

export interface NoteUpdateConfig {
  vaultPath: string;
}

/**
 * Actualiza una nota con el LLM: propone el cuerpo nuevo sin tocar el
 * archivo. El bot lo muestra al usuario y solo escribe al confirmar.
 */
export class NoteUpdateService {
  constructor(
    private readonly config: NoteUpdateConfig,
    private readonly selector: NoteSelectorService,
    private readonly llm: NoteUpdateLlm,
    private readonly indexer?: Indexer,
  ) {}

  /** Genera la propuesta de actualización para una nota exacta. */
  async propose(target: string, request: string): Promise<NoteUpdateProposal> {
    const trimmed = target.trim();
    const instruction = request.trim();
    if (!trimmed) throw new Error('Indica la nota a actualizar.');
    if (!instruction) throw new Error('Indica qué quieres cambiar en la nota.');

    const ref = await this.selector.resolveExplicit(trimmed);
    if (!ref) {
      throw new Error(`No encontré la nota "${trimmed}". Usa su número, el título exacto o la ruta .md.`);
    }
    if (ref.type === 'palacio') {
      throw new Error('Eso es un palacio. Los palacios se editan con /palacio, no con /update.');
    }

    const root = path.resolve(this.config.vaultPath);
    const resolved = path.resolve(ref.path);
    if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
      throw new Error('La nota está fuera del vault.');
    }

    const raw = await readFile(resolved, 'utf8');
    const original = matter(raw).content.trim();
    if (!original) throw new Error('La nota está vacía; no hay nada que actualizar.');
    const updated = await this.revise(ref.title, original, instruction);
    if (updated === original) {
      throw new Error('La propuesta es idéntica a la nota actual; no hay cambios que guardar.');
    }
    return {
      path: resolved,
      relativePath: path.relative(root, resolved),
      title: ref.title,
      original,
      updated,
      originalHash: hash(raw),
    };
  }

  /** Reescribe un cuerpo de nota aplicando una instrucción (propuesta o ajuste). */
  async revise(title: string, base: string, instruction: string): Promise<string> {
    const completion = await this.llm.completeText({
      messages: [
        {
          role: 'system',
          content: [
            'Reescribes una nota personal de Obsidian aplicando la petición del usuario.',
            'Devuelve SOLO el cuerpo Markdown actualizado: sin frontmatter, sin bloques de código, sin explicaciones.',
            'Aplica únicamente el cambio pedido; conserva la estructura, el idioma y el resto del contenido.',
            'No inventes datos que no estén en la nota ni en la petición.',
            OBSIDIAN_MARKDOWN_RULES_ES,
          ].join('\n'),
        },
        {
          role: 'user',
          content: `Nota: ${title}\n\nPetición: ${instruction}\n\n--- NOTA ACTUAL ---\n${base}`,
        },
      ],
      inputChars: base.length + instruction.length,
      temperature: 0.3,
    });
    const updated = stripBody(completion.value);
    if (!updated) throw new Error('El modelo no devolvió una nota actualizada. Inténtalo de nuevo.');
    return updated;
  }

  /**
   * Escribe la propuesta confirmada. Si la nota cambió en disco desde la
   * propuesta, se aborta para no pisar ediciones ajenas.
   */
  async apply(proposal: NoteUpdateProposal): Promise<{ path: string; title: string }> {
    const safe = await assertInsideVault(this.config.vaultPath, proposal.path);
    const raw = await readFile(safe, 'utf8');
    if (hash(raw) !== proposal.originalHash) {
      throw new Error('La nota cambió desde que se generó la propuesta. Vuelve a pedir /update para no pisar los cambios.');
    }
    const parsed = matter(raw);
    const frontmatter = {
      ...parsed.data,
      updated: new Date().toISOString(),
    };
    const content = matter.stringify(`${proposal.updated.trim()}\n`, frontmatter);
    const tmp = `${safe}.tmp-${randomUUID()}`;
    await writeFile(tmp, content, 'utf8');
    await rename(tmp, safe);
    await this.indexer?.indexFile(safe, { force: true }).catch(() => undefined);
    return { path: safe, title: proposal.title };
  }
}

export function hashContent(raw: string): string {
  return hash(raw);
}

function hash(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

/** Quita fences y frontmatter si el modelo los devuelve pese a la orden. */
export function stripBody(value: string): string {
  let text = value.replace(/\r\n/g, '\n').trim();
  text = text.replace(/^```(?:md|markdown)?\s*\n?/i, '').replace(/```\s*$/, '').trim();
  if (text.startsWith('---\n')) {
    const end = text.indexOf('\n---', 3);
    if (end > 0) text = text.slice(end + 4).trim();
  }
  return text;
}

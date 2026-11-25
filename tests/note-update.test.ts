import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import matter from 'gray-matter';
import { afterEach, describe, expect, it } from 'vitest';
import { NoteUpdateService, stripBody, type NoteUpdateLlm } from '../src/services/note-update.service.js';
import { PendingUpdateStore } from '../src/services/pending-update.service.js';
import { NoteSelectorService } from '../src/services/note-selector.service.js';
import type { Embedder } from '../src/services/embedding.service.js';
import type { VectorStore } from '../src/services/vector.service.js';

const emptyVector = {
  search: async () => [],
  upsertNote: async () => undefined,
  deleteByPath: async () => undefined,
  count: async () => 0,
  clear: async () => undefined,
} as VectorStore;
const emptyEmbedder = { embed: async () => [] } as unknown as Embedder;

const dirs: string[] = [];

async function vault(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'idearium-update-'));
  dirs.push(dir);
  return dir;
}

function llmReturning(value: string, calls: string[] = []): NoteUpdateLlm {
  return {
    completeText: async (request) => {
      calls.push(request.messages[1]?.content ?? '');
      return { value };
    },
  } as NoteUpdateLlm;
}

function service(dir: string, llm: NoteUpdateLlm, indexed: string[] = []) {
  const selector = new NoteSelectorService({ vaultPath: dir }, emptyVector, emptyEmbedder);
  const indexer = { indexFile: async (file: string) => void indexed.push(file) } as never;
  return new NoteUpdateService({ vaultPath: dir }, selector, llm, indexer);
}

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('NoteUpdateService', () => {
  it('propone con el cuerpo actual + petición y aplica conservando frontmatter', async () => {
    const dir = await vault();
    const file = path.join(dir, 'nota.md');
    await writeFile(
      file,
      '---\ntitle: Nota\nnote_number: 7\ncustom: keepme\n---\n\n# Nota\n\nViejo.\n',
      'utf8',
    );
    const calls: string[] = [];
    const indexed: string[] = [];
    const svc = service(dir, llmReturning('```md\n# Nota\n\nNuevo.\n```', calls), indexed);

    const proposal = await svc.propose('7', 'cambia viejo por nuevo');
    expect(calls[0]).toContain('Viejo.');
    expect(calls[0]).toContain('cambia viejo por nuevo');
    expect(proposal.updated).toBe('# Nota\n\nNuevo.');
    // La propuesta no escribe nada aún.
    expect(await readFile(file, 'utf8')).toContain('Viejo.');

    await svc.apply(proposal);
    const parsed = matter(await readFile(file, 'utf8'));
    expect(parsed.content).toContain('Nuevo.');
    expect(parsed.data.note_number).toBe(7);
    expect(parsed.data.custom).toBe('keepme');
    expect(parsed.data.updated).toBeTruthy();
    expect(indexed).toEqual([file]);
  });

  it('aborta si el archivo cambió desde la propuesta', async () => {
    const dir = await vault();
    const file = path.join(dir, 'nota.md');
    await writeFile(file, '---\ntitle: Nota\n---\n\n# Nota\n\nViejo.\n', 'utf8');
    const svc = service(dir, llmReturning('# Nota\n\nNuevo.'));
    const proposal = await svc.propose('nota.md', 'cambio');
    await writeFile(file, '---\ntitle: Nota\n---\n\n# Nota\n\nEditado por otro.\n', 'utf8');
    await expect(svc.apply(proposal)).rejects.toThrow('cambió desde que se generó la propuesta');
    expect(await readFile(file, 'utf8')).toContain('Editado por otro.');
  });

  it('rechaza palacios y notas inexistentes', async () => {
    const dir = await vault();
    await writeFile(path.join(dir, 'p.md'), '---\ntitle: P\ntype: palacio\n---\n\n# P\n\nx\n', 'utf8');
    await writeFile(path.join(dir, 'n.md'), '---\ntitle: N\n---\n\n# N\n\nx\n', 'utf8');
    const svc = service(dir, llmReturning('x'));
    await expect(svc.propose('p.md', 'cambio')).rejects.toThrow('palacio');
    await expect(svc.propose('inexistente', 'cambio')).rejects.toThrow('No encontré la nota');
  });

  it('stripBody quita fences y frontmatter devueltos por el modelo', () => {
    expect(stripBody('---\ntitle: X\n---\n# Hola\n')).toBe('# Hola');
    expect(stripBody('```md\n# Hola\n```')).toBe('# Hola');
  });
});

describe('PendingUpdateStore', () => {
  it('expira y permite corregir el texto', () => {
    let now = 1000;
    const store = new PendingUpdateStore(100, () => now);
    store.create(1, '/v/n.md', 'N', 'propuesta', 'hash');
    expect(store.has(1)).toBe(true);
    store.updateText(1, 'corregido');
    expect(store.get(1)?.updated).toBe('corregido');
    now = 2000;
    expect(store.has(1)).toBe(false);
  });
});

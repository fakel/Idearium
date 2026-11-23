import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { IdeasBackfillService } from '../src/services/ideas-backfill.service.js';

const dirs: string[] = [];

async function vault(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'idearium-backfill-'));
  dirs.push(dir);
  return dir;
}

const llm = {
  completeJson: async (request: any) => ({
    value: request.parse({ key_ideas: ['Primera idea destilada', 'Segunda idea destilada'] }),
  }),
};

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('IdeasBackfillService (reescaneo)', () => {
  it('genera ## Ideas clave solo donde falta', async () => {
    const dir = await vault();
    const long = 'Contenido extenso de la nota. '.repeat(10);
    await writeFile(path.join(dir, 'a.md'), `---\ntitle: A\n---\n\n# A\n\n## Resumen\n\nr\n\n${long}\n`, 'utf8');
    await writeFile(path.join(dir, 'b.md'), `---\ntitle: B\n---\n\n# B\n\n## Ideas clave\n\n- ya existe\n\n${long}\n`, 'utf8');
    await mkdirPalacios(dir);
    await writeFile(path.join(dir, 'Palacios', 'p.md'), `---\ntype: palacio\n---\n\n# P\n\n${long}\n`, 'utf8');

    const result = await new IdeasBackfillService({ vaultPath: dir }, llm as any).scanAll();
    expect(result.generated).toBe(1);

    const a = await readFile(path.join(dir, 'a.md'), 'utf8');
    expect(a).toContain('## Ideas clave\n\n- Primera idea destilada\n- Segunda idea destilada');
    const b = await readFile(path.join(dir, 'b.md'), 'utf8');
    expect(b).not.toContain('Primera idea destilada');
    const p = await readFile(path.join(dir, 'Palacios', 'p.md'), 'utf8');
    expect(p).not.toContain('Ideas clave');
  });
});

async function mkdirPalacios(dir: string) {
  const { mkdir } = await import('node:fs/promises');
  await mkdir(path.join(dir, 'Palacios'), { recursive: true });
}

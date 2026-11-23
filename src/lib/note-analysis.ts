/**
 * Análisis determinista de una nota para dimensionar el estudio:
 * cuántas ideas/conceptos hay y, por tanto, cuántas preguntas,
 * escenas de palacio y tarjetas generan. Sin llamadas al LLM.
 */

export type StudyTier = 'micro' | 'normal' | 'extensa' | 'muyExtensa';

export interface StudyPlan {
  tier: StudyTier;
  /** Preguntas de quiz (total, para multi-nota). */
  questions: number;
  /** Escenas del palacio. */
  scenes: number;
  /** Tarjetas por nota. */
  cards: number;
  /** Tope de caracteres de la historia del palacio. */
  maxChars: number;
  /** Palacios a generar (notas muy extensas con ideas extraídas). */
  palaceParts: number;
}

export interface NoteAnalysis {
  ideaCount: number;
  /** Ideas de `## Ideas clave`, o null si la sección no existe/vacía. */
  ideas: string[] | null;
  hasKeyIdeas: boolean;
  plan: StudyPlan;
}

export interface StudyPlanMulti extends StudyPlan {
  totalIdeas: number;
  /** Preguntas por nota, en el mismo orden que la entrada. */
  allocation: number[];
}

const KEY_IDEAS_HEADING = /^##\s+Ideas claves?\s*$/im;
const KNOWN_NON_IDEA_HEADINGS = /^(resumen|transcripci[oó]n|acciones|palacio de la memoria|notas fuente|ideas claves?|estudio|palacios?)\s*$/i;

/** Bullets de `## Ideas clave`; null si la sección no existe o está vacía. */
export function extractKeyIdeas(content: string): string[] | null {
  const match = KEY_IDEAS_HEADING.exec(content);
  if (!match || match.index === undefined) return null;
  const rest = content.slice(match.index + match[0].length);
  const nextHeading = /\n##\s+/.exec(rest);
  const section = nextHeading ? rest.slice(0, nextHeading.index) : rest;
  const ideas = section
    .split('\n')
    .map((line) => line.replace(/^\s*[-*+]\s*\[[ xX]\]\s+/, '').replace(/^\s*[-*+]\s+/, '').trim())
    .filter((line) => line && !line.startsWith('>') && line !== '_Sin acciones pendientes._');
  return ideas.length > 0 ? ideas : null;
}

export function hasKeyIdeas(content: string): boolean {
  return extractKeyIdeas(content) !== null;
}

/**
 * Estima ideas sin sección: headings de contenido + bullets + párrafos
 * densos. Es una heurística, no un conteo exacto.
 */
export function estimateIdeaCount(content: string): number {
  let count = 0;
  const lines = content.split('\n');
  for (const line of lines) {
    const heading = line.match(/^#{2,}\s+(.+?)\s*$/);
    if (heading && !KNOWN_NON_IDEA_HEADINGS.test(heading[1]!)) count += 1;
    else if (/^\s*[-*+]\s+/.test(line) && !/^\s*[-*+]\s*\[[ xX]\]/.test(line)) count += 1;
    else if (line.trim().length >= 80) count += 1;
  }
  return count;
}

export function planForIdeaCount(ideaCount: number): StudyPlan {
  const n = Math.max(0, ideaCount);
  // Sin ideas detectables (nota corta/sin estructura): fallback legacy.
  if (n === 0) {
    return { tier: 'normal', questions: 3, scenes: 4, cards: 5, maxChars: 1500, palaceParts: 1 };
  }
  if (n <= 3) {
    return { tier: 'micro', questions: Math.max(1, n), scenes: Math.max(1, n), cards: Math.max(1, n), maxChars: 800, palaceParts: 1 };
  }
  if (n <= 7) {
    return { tier: 'normal', questions: n, scenes: Math.min(6, Math.max(4, n)), cards: 5, maxChars: 1500, palaceParts: 1 };
  }
  if (n <= 14) {
    return { tier: 'extensa', questions: Math.min(10, Math.max(8, Math.round(n * 0.75))), scenes: 8, cards: 7, maxChars: 2400, palaceParts: 1 };
  }
  return { tier: 'muyExtensa', questions: 12, scenes: 10, cards: 10, maxChars: 3000, palaceParts: Math.max(1, Math.ceil(n / 10)) };
}

export function analyzeNote(content: string): NoteAnalysis {
  const ideas = extractKeyIdeas(content);
  const ideaCount = ideas ? ideas.length : estimateIdeaCount(content);
  return { ideaCount, ideas, hasKeyIdeas: ideas !== null, plan: planForIdeaCount(ideaCount) };
}

/** Reparte `total` en proporción a los pesos (resto mayor, mín. 1 si alcanza). */
export function allocate(total: number, weights: number[]): number[] {
  const n = weights.length;
  if (n === 0) return [];
  const sum = weights.reduce((a, b) => a + b, 0);
  const result = new Array<number>(n).fill(0);
  if (total <= 0) return result;
  const quotas = weights.map((w) => (sum > 0 ? (total * w) / sum : total / n));
  quotas.forEach((q, i) => {
    result[i] = Math.floor(q);
  });
  let remaining = total - result.reduce((a, b) => a + b, 0);
  const order = quotas
    .map((q, i) => ({ i, frac: q - Math.floor(q) }))
    .sort((a, b) => b.frac - a.frac);
  let k = 0;
  while (remaining > 0 && order.length > 0) {
    result[order[k % order.length]!.i]! += 1;
    remaining -= 1;
    k += 1;
  }
  // Mínimo 1 por nota robando a la que más tiene, si el total lo permite.
  if (total >= n) {
    for (let i = 0; i < n; i += 1) {
      if (result[i] === 0) {
        const donor = result.indexOf(Math.max(...result));
        if (donor >= 0 && result[donor]! > 1) {
          result[donor]! -= 1;
          result[i] = 1;
        }
      }
    }
  }
  return result;
}

/** Plan agregado para varias notas: dimensiona por la suma de ideas. */
export function planStudy(analyses: NoteAnalysis[]): StudyPlanMulti {
  const totalIdeas = analyses.reduce((total, a) => total + a.ideaCount, 0);
  const base = planForIdeaCount(totalIdeas);
  // Cobertura mínima: al menos una pregunta por nota (tope 6, como antes).
  const questions = Math.max(base.questions, Math.min(analyses.length, 6));
  const allocation = allocate(questions, analyses.map((a) => Math.max(1, a.ideaCount)));
  return { ...base, questions, allocation, totalIdeas };
}

/**
 * Inserta (o rellena) la sección `## Ideas clave` sin tocar el resto.
 * Si ya hay bullets, no hace nada. Orden canónico: tras `## Resumen`
 * si existe, antes del resto de secciones; si no, al final.
 */
export function insertKeyIdeas(content: string, ideas: string[]): string {
  const clean = ideas.map((i) => i.trim()).filter(Boolean);
  if (clean.length === 0) return content;
  const block = `## Ideas clave\n\n${clean.map((i) => `- ${i}`).join('\n')}`;
  if (hasKeyIdeas(content)) return content;

  // Sección existente pero vacía: rellenar en su sitio.
  const empty = KEY_IDEAS_HEADING.exec(content);
  if (empty && empty.index !== undefined) {
    const rest = content.slice(empty.index + empty[0].length);
    const nextHeading = /\n##\s+/.exec(rest);
    const end = nextHeading ? empty.index + empty[0].length + nextHeading.index : content.length;
    return `${content.slice(0, empty.index)}${block}\n${content.slice(end)}`.replace(/\n{3,}/g, '\n\n');
  }

  const lines = content.split('\n');
  // Tras la sección Resumen si existe.
  let insertAt = -1;
  let inResumen = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    if (/^##\s+Resumen\s*$/i.test(line)) inResumen = true;
    else if (inResumen && /^##\s+/.test(line)) {
      insertAt = i;
      break;
    }
  }
  if (insertAt === -1) insertAt = lines.length;
  const before = lines.slice(0, insertAt).join('\n').replace(/\s+$/, '');
  const after = lines.slice(insertAt).join('\n').replace(/^\s+/, '');
  return `${before}\n\n${block}\n${after ? `\n${after}` : ''}`.replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '\n');
}

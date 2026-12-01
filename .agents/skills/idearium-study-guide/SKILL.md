---
name: idearium-study-guide
description: Create a study guide (guía de estudio) for Idearium from one or more source notes, text, or documents — sized by key ideas, in the exact Markdown format Idearium expects (frontmatter, sections, wikilinks, file naming) so it can be dropped into an Obsidian vault and indexed. Use when asked to make, generate, or write a study guide, resumen de estudio, or material de estudio for Idearium, or to turn notes into a quiz/palace/flashcards-ready guide. Also use with `/skill:idearium-study-guide <tema o notas>`.
license: BSL-1.1
metadata:
  project: Idearium
  format-source: src/services/cluster.service.ts, src/services/memorize.service.ts, src/services/obsidian.service.ts, src/lib/note-analysis.ts
---

# Idearium study guide

Generate ONE Markdown file that a human (or any LLM) can paste into an
Obsidian vault and that Idearium's watcher will index and Idearium's
`/quiz`, `/memorize` and `/tarjeta` commands can consume directly.
Do not invent a new format — follow this one exactly.

## 1. Inputs

Ask for (or infer from context, saying what you assumed):

- **Topic** — what the guide is about.
- **Source material** — the notes/text supplied by the user. If none is
  supplied, say so and stop; never fabricate source content.
- **Language** — default: the language of the source material. Headings
  stay in Spanish (see §4) even for English guides, because Idearium's
  parsers look for them.

## 2. Size it by key ideas (do not guess length)

Count the key ideas in the source first — Idearium sizes everything from
this count (`src/lib/note-analysis.ts`). One idea = one atomic concept,
fact, or procedure step the reader must remember.

**Sizing table:** [references/sizing.md](references/sizing.md)
(idea count → tier, guide length, quiz questions, palace scenes,
flashcards). State the idea count and tier at the top of your reply so
the user can check the sizing.

## 3. Content rules

- **Callouts where they fit** ([references/callouts.md](references/callouts.md)):
  `> [!important]` key facts, `> [!example]` worked examples,
  `> [!warning]` pitfalls, `> [!tip]` hints, `> [!question]` quiz
  questions.
- **Only what is in the source.** If something is missing, write one
  line in `## Preguntas abiertas` saying so — never fill gaps.
- Distil, don't copy: no paragraph longer than ~3 copied sentences.
- One idea per bullet/paragraph. Atomic and self-contained.
- Flag contradictions between sources in `## Conexiones` (this is what
  `/cluster` does; see `seed/aprendizaje/idearium/0017 Cluster agrupar ideas.md`).
- Cite every claim with a wikilink to its source note:
  `[[0007-comprar-filtros-de-cafe-061126|0007]]` (file name first, number as
  display text — Obsidian resolves wikilinks by file name, NOT by the
  `aliases` property, so a bare `[[0007]]` never resolves). If the source
  has no note number, use its exact title: `[[Título]]`.
  See [references/obsidian-markdown.md](references/obsidian-markdown.md).
- No frontmatter inside the body, no code fences around the whole file.

## 4. Exact output format

File name (the user renames to this, or you write it if you have the vault):

```text
Estudios/YYYY-MM-DD-cluster-<slug-del-tema>.md
```

- `YYYY-MM-DD` = today. Slug: no accents, lowercase, hyphens.
- This name matters: Idearium's watcher treats `Estudios/YYYY-MM-DD-cluster-*`
  as a generated study and does **not** renumber it (`isManagedNotePath` in
  `src/services/obsidian.service.ts`). Any other name gets renumbered to
  `NNNN-slug-DDMMAA.md` and pollutes the note numbering.

Frontmatter (YAML, exactly these keys). Custom keys like `note_number`
render in Obsidian as plain YAML properties, not structured UI fields
(checked against the official PROPERTIES.md reference) — no schema change.

```yaml
---
title: <Título del estudio>
created: <ISO 8601 UTC, e.g. 2026-11-27T12:00:00.000Z>
updated: <same as created>
source: cluster
tags:
  - cluster
  - <slug-del-tema>
topic: <tema tal como lo pidió el usuario>
notes_used:
  - <ruta o título de cada nota fuente>
---
```

Body (headings are fixed Spanish strings — Idearium parses them):

```markdown
# <Título del estudio>

## Resumen

<3–5 sentences. The whole topic in one breath.>

## Ideas clave

- <una idea atómica por bullet, con [[wikilink]] a su fuente>

## Temas principales

### <subtema>

<2–4 short paragraphs or bullets, grouped by affinity, not by source note>

## Conexiones

<how the ideas relate; contradictions and open links between sources>

## Preguntas abiertas

<what the sources don't answer; one bullet each. Delete this section
only if there are genuinely none — never invent questions to fill it.>
```

Hard rules:

- `## Ideas clave` bullets are plain `- ` lines (no checkboxes). This is
  the section Idearium counts to size quiz/palace/flashcards
  (`extractKeyIdeas`). Keep one idea per bullet.
- Exactly one `# ` title, matching the frontmatter `title`.
- No `## Resumen`/`## Ideas clave` duplicates elsewhere in the file.

## 5. Optional blocks (only if asked, or if the tier requires them)

**Quiz** — appendix `## Quiz` at the end, one block per question
(`> [!question]` callouts, see [references/callouts.md](references/callouts.md)):

```markdown
## Quiz

**1.** <pregunta abierta>
<respuesta esperada>

**2.** …
```

Never put the answer inside the question (Idearium's flashcard validator
rejects cards where the answer appears in the question).

**Palace (memory palace)** — separate file, not inside the guide:
`Palacios/YYYY-MM-DD-palacio-<tema>.md`, frontmatter `type: palacio`,
`category: aprendizaje`, `tags: [palacio, memoria]`, `source_notes: [...]`,
body `# Palacio — <tema>` + `## Notas fuente` + `## Palacio de la memoria`
with exactly N numbered scenes (N = scenes from the table in §2), each
scene ≤ 2 sentences: concrete place + the idea + one absurd visual image.
Only the story goes there — no headings inside the story.

**Flashcards** — JSON, exact shape Idearium validates
(`src/services/flashcard-generator.service.ts`):

```json
{"cards":[{"question":"...","answer":"...","tags":["etiqueta"]}]}
```

- Question ≤ 500 chars, answer ≤ 2,000 chars, ≤ 8 tags (lowercase, no `#`).
- Atomic: one fact per card. No duplicates. Answer must not appear in
  the question.
- Count = flashcards column in §2.

## 6. Hand-off checklist (print this with the file)

- [ ] File name and folder correct (`Estudios/YYYY-MM-DD-cluster-*.md`)
- [ ] Frontmatter has all 7 keys; `notes_used` lists every source
- [ ] One `# ` title, five `## ` sections in order
- [ ] `## Ideas clave` count matches the tier table in §2
- [ ] Every factual claim has a `[[wikilink]]`
- [ ] Nothing in the guide that isn't in the source
- [ ] Drop the file in the vault → watchdog indexes it in ~500 ms;
      verify with `/query <tema>`, then `/quiz <tema>` and
      `/tarjeta <título>` (flashcards need a real note number/title).
- [ ] If the guide was split (15+ ideas): one `## Quiz`/palace per part,
      and say so in `## Preguntas abiertas`? No — say it in your reply,
      not in the file.

## 7. Copy-paste base prompt (for any other LLM)

If the user doesn't have this skill loaded, give them this prompt verbatim
(fill the two bracketed parts):

```text
Actúa como el generador de guías de estudio de Idearium. Crea UNA guía
en Markdown a partir del material que te paso abajo, siguiendo EXACTAMENTE
este formato; no inventes el formato ni el contenido.

Tema: [TEMA]
Idioma de la guía: [el del material]

Reglas:
1. Cuenta primero las ideas clave (un concepto atómico por idea) y di el
   número y el nivel: micro (1-3 ideas, ~300 palabras), normal (4-7,
   ~600), extensa (8-14, ~1000), muy extensa (15+, ~1400 y una guía por
   cada ~10 ideas).
2. Solo contenido del material. Lo que falte va a "Preguntas abiertas".
   Nada de copiar párrafos enteros.
3. Cita cada afirmación con un wikilink por nombre de archivo: [[0007-<nombre-completo-del-archivo>|0007]] (nombre exacto del archivo sin extensión) si la fuente es una nota numerada (nunca [[0007]] suelto: los wikilinks resuelven por nombre de archivo, no por alias), o [[Título exacto]] si no lo es.
4. Salida: UN solo bloque Markdown, sin cercas de código, sin frontmatter
   en el cuerpo, con esta estructura exacta:

---
title: <Título del estudio>
created: <ISO UTC de hoy>
updated: <igual>
source: cluster
tags: [cluster, <slug-del-tema>]
topic: <tema>
notes_used: [<cada fuente>]
---

# <Título del estudio>

## Resumen
<3-5 frases>

## Ideas clave
- <una idea por bullet, con su [[wikilink]]>

## Temas principales
### <subtema>
<agrupado por afinidad, no por nota>

## Conexiones
<relaciones y contradicciones entre fuentes>

## Preguntas abiertas
<lo que el material no responde>

5. Nombres de archivo: Estudios/YYYY-MM-DD-cluster-<slug>.md (hoy, sin
   acentos). No renombres nada más.
6. Si el material es muy extenso (15+ ideas), genera una guía por parte
   y avísalo antes de empezar.

Material:
[PEGAR AQUÍ EL TEXTO O LAS NOTAS]
```

## 8. Worked example

Input: 2 ideas ("SM-2 ajusta la facilidad entre 1,3 y 3,0", "Otra vez
reinicia el intervalo a 10 minutos") from note `0007`.

→ Tier micro → ~300 words, 2 quiz questions, 2 palace scenes,
2 flashcards. File `Estudios/2026-11-27-cluster-repaso-espaciado.md`.

```markdown
---
title: Repaso espaciado SM-2
created: 2026-11-27T12:00:00.000Z
updated: 2026-11-27T12:00:00.000Z
source: cluster
tags:
  - cluster
  - repaso-espaciado
topic: repaso espaciado
notes_used:
  - 0007
---

# Repaso espaciado SM-2

## Resumen

El algoritmo SM-2 simplificado programa repasos según el
rendimiento: fallar reinicia el intervalo y acertar lo multiplica.
[[0007|0007]]

## Ideas clave

- Fallar («Otra vez») reinicia el intervalo a 10 minutos. [[0007|0007]]
- La facilidad se ajusta entre 1,3 y 3,0 según las calificaciones. [[0007|0007]]

## Temas principales

### Intervalos

«Otra vez» corta el intervalo a 10 minutos; el resto de
calificaciones lo multiplican. [[0007|0007]]

## Conexiones

La facilidad regula cuánto crece el intervalo tras cada acierto. [[0007|0007]]

## Preguntas abiertas

- ¿Cómo se fijan los multiplicadores 1,2 / 2,5 / 3,2?
```

# Study-guide chat template for Idearium

> **What:** copy-paste prompt to turn source material into a study guide
> in the exact format Idearium expects, when using a web chat UI instead
> of the bot or Pi.
> **Companion skill:** `.agents/skills/idearium-study-guide/SKILL.md`
> (the full rules, optional quiz/palace/flashcard blocks, worked example).
> **Versioned:** yes — edit this file, not a pasted copy, so the chat
> template and the skill stay in sync. Last sync: 2026-11-30.

Why a separate template: DeepSeek has no persistent instructions (the
whole format must fit in one paste, and it tends to add code fences and
intros), and NotebookLM only answers from its sources (good) but cites
them in its own style, truncates long output, and keeps custom
instructions per notebook. The short version below is tuned for
NotebookLM's Custom Instructions field; the long version is for
DeepSeek-style chats.

---

## Version A — full template (DeepSeek and similar chats)

Copy everything inside the ```` ```text ```` block, fill the two
bracketed parts, and paste it into the chat along with your sources.

```text
Actúa como el generador de guías de estudio de Idearium. Genera UNA guía
en Markdown a partir SOLO de las fuentes que te di. No inventes nada:
lo que no esté en las fuentes va a "## Preguntas abiertas".

Tema: [TEMA]
Idioma: [el de las fuentes]

PASO 1 — ANTES DE LA GUÍA (fuera del archivo, en texto normal):
Escribe una sola línea: "Ideas: N · Nivel: micro|normal|extensa|muyExtensa"
- 1–3 ideas → micro (~300 palabras)
- 4–7 ideas → normal (~600 palabras)
- 8–14 ideas → extensa (~1000 palabras)
- 15+ ideas → muyExtensa: genera SOLO la parte 1 (~1400 palabras,
  las primeras ~10 ideas) y dime cuántas partes faltan. No intentes
  resumir todo en una guía corta.

PASO 2 — LA GUÍA. Devuélvela como UN solo bloque, sin cercas de código
(```), sin texto antes ni después, con esta estructura EXACTA. Los
encabezados van SIEMPRE en español, aunque la guía sea en otro idioma:

---
title: <Título del estudio>
created: <hoy, formato AAAA-MM-DDT00:00:00.000Z>
updated: <igual que created>
source: cluster
tags:
  - cluster
  - <slug-del-tema: minúsculas, sin acentos, con guiones>
topic: <tema tal como lo escribí arriba>
notes_used:
  - <cada fuente, con su título exacto>
---

# <Título del estudio>

## Resumen
<3–5 frases con lo esencial del tema>

## Ideas clave
- <una idea atómica por bullet; cada bullet lleva su cita>
- <nunca uses casillas [ ] aquí; solo guiones - >

## Temas principales

### <subtema agrupado por afinidad, NO por fuente>
<2–4 párrafos cortos o bullets>

## Conexiones
<cómo se relacionan las ideas; marca contradicciones entre fuentes>

## Preguntas abiertas
<lo que las fuentes NO responden; una por bullet>

REGLAS DURAS:
1. Cada afirmación lleva una cita a su fuente por nombre de archivo:
   [[0007 Documentos y extraccion de texto|0007]] si la fuente es una nota numerada de Idearium, o
   [[Título exacto de la fuente]] si no. Si la fuente es una nota numerada de Idearium, el nombre exacto del archivo está en tu lista de fuentes; cópialo literal. NUNCA [[0007]] suelto: los
   wikilinks de Obsidian resuelven por nombre de archivo, no por la
   propiedad aliases. En tablas Markdown escapa la barra: [[Nota\|Alias]].
   Si tu plataforma cita con otro estilo (notas al pie, [1], etc.),
   sustitúyelo por este formato wikilink.
1b. Callouts de Obsidian donde encajen: > [!question] para preguntas,
   > [!warning] errores comunes, > [!example] ejemplos resueltos,
   > [!tip] pistas, > [!important] datos clave.
1c. Tags con al menos un carácter no numérico: #1984 es inválido,
   #1984book es válido.
2. Destila, no copies: ningún párrafo puede ser copia literal de más
   de 3 frases de la fuente.
3. Un solo "# " (el título, igual que el de frontmatter) y las cinco
   secciones "##" en este orden, sin repetirlas.
4. Nombre de archivo sugerido al final de tu mensaje (fuera del bloque):
   Estudios/AAAA-MM-DD-cluster-<slug-del-tema>.md con la fecha de hoy.
   Ej: Estudios/2026-11-27-cluster-repaso-espaciado.md
   Si la guía salió partida (muyExtensa), el nombre lleva -parte-1,
   -parte-2, etc.
5. Si las fuentes son contradictorias o incompletas, dilo en
   "## Conexiones" / "## Preguntas abiertas" en vez de rellenar huecos.
   (Claves personalizadas como note_number se renderizan en Obsidian
   como propiedades YAML planas, no como campos estructurados.)
```

## Version B — short template (NotebookLM Custom Instructions)

Paste this once into NotebookLM's Custom Instructions field (per
notebook). Afterwards, per chat you only send `Tema: <tema>` and the
sources are already attached to the notebook.

```text
Formato de salida de Idearium, obligatorio en cada respuesta:
- Devuelve UN archivo Markdown en español, sin cercas de código,
  sin intro ni cierre, con frontmatter (title, created, updated,
  source: cluster, tags, topic, notes_used) y exactamente:
  # Título, ## Resumen, ## Ideas clave (un bullet por idea),
  ## Temas principales, ## Conexiones, ## Preguntas abiertas.
- Cita cada afirmación con el nombre exacto del archivo sin extensión, ej. [[0007 Documentos y extraccion de texto|0007]]; nunca [[0007]] a pelo ni un título inventado.
- Solo contenido de las fuentes. Lo ausente va a Preguntas abiertas.
- Antes del archivo, una línea: "Ideas: N · Nivel: micro|normal|extensa|muyExtensa"
  (1–3 ideas ≈300 palabras, 4–7 ≈600, 8–14 ≈1000, 15+ parte 1 ≈1400).
- Nombre sugerido fuera del bloque: Estudios/AAAA-MM-DD-cluster-<slug>.md
```

NotebookLM workflow: create a notebook → add sources (PDF, Docs, or
paste text) → open the chat panel → paste Version B into Custom
Instructions → send `Tema: <tema>`. If the answer is truncated, ask
"continúa desde donde cortaste, sin repetir" and merge both halves
into a single `.md` before importing.

## After generation — 30-second checklist

1. Copy only the Markdown block (drop any intro text or code fences
   the chat added).
2. Save it in your vault as `Estudios/AAAA-MM-DD-cluster-<slug>.md`.
   That exact folder and name means Idearium's watcher indexes it in
   ~0.5 s and does **not** renumber it (any other name gets renamed to
   `NNNN-slug-DDMMAA.md`).
3. Sanity-check before importing:
   - [ ] One `# ` title, matching the frontmatter `title`
   - [ ] Five `## ` sections, in order, no duplicates
   - [ ] No `[ ]` checkboxes in `## Ideas clave`
   - [ ] Every bullet/claim has a `[[wikilink]]`
   - [ ] Nothing in the guide that isn't in the sources
   - [ ] Frontmatter has all 7 keys, `notes_used` lists every source
4. Verify in Idearium: `/query <tema>` finds it, `/quiz <tema>` runs
   on it, `/tarjeta <título>` accepts it as a source note.

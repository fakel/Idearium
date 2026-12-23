# Note-format chat template for Idearium

> **What:** copy-paste prompt to have a chat UI (NotebookLM, DeepSeek,
> Gemini, Claude…) produce notes in the exact format Idearium writes and
> indexes — the *capture note* format (`## Resumen`, `## Ideas clave`,
> `## Acciones`, `## Transcripción`), not the study-guide format.
> **Companion:** `templates/study-guide-chat.md` (study guides) and
> `.agents/skills/idearium-study-guide/SKILL.md`.
> **Format source:** `src/services/obsidian.service.ts` (`render`),
> `src/schemas/noteDigest.schema.ts` (field limits),
> `src/services/indexer.service.ts` (fields the index reads).
> **Versioned:** edit this file, not a pasted copy.

Two different formats exist in Idearium — don't mix them:

| | Capture note (this file) | Study guide (`study-guide-chat.md`) |
|---|---|---|
| Sections | Resumen, Ideas clave, Acciones, Transcripción | Resumen, Ideas clave, Temas principales, Conexiones, Preguntas abiertas |
| Path | anywhere in the vault (bot renumbers → `NNNN-slug-DDMMAA.md`) | `Estudios/AAAA-MM-DD-cluster-<slug>.md` |
| Frontmatter | title, summary, category, tags, created, updated, language | title, created, updated, source: cluster, tags, topic, notes_used |
| Produced by | bot capture, `/update`, manual | `/cluster` |

---

## The prompt

Copy everything inside the ```` ```text ```` block into the notebook's
custom instructions or the chat.

```text
Genera notas con el formato EXACTO de Idearium. Una nota por idea o tema
distinto. Devuelve UN bloque Markdown por nota, sin cercas de código, sin
texto antes ni después (si necesitas explicar algo, hazlo al final, fuera
de los bloques).

FRONTMATTER (YAML, obligatorio, en este orden):
---
title: <título claro, 3–120 caracteres, sin comillas si no hay : o #>
summary: <una frase, 10–1200 caracteres, que resuma la nota>
category: <una de: idea | tarea | aprendizaje | referencia | proyecto | personal | otro>
tags:
  - <3–8 etiquetas, minúsculas, sin #, sin acentos, con guiones>
created: <AAAA-MM-DD>
updated: <AAAA-MM-DD igual que created>
language: <código de dos letras: es, en, ...>
---

CUERPO (los encabezados van SIEMPRE en español, en este orden y con
estos nombres exactos):

# <mismo texto que title, sin el prefijo de número>

## Resumen
<2–4 frases. Lo esencial de la nota; el mismo contenido que summary,
pero desarrollado.>

## Ideas clave
- <una idea atómica por bullet, autosuficiente, máx. 300 caracteres>
- <entre 1 y 20 bullets; nunca casillas [ ] aquí, solo guiones - >

## Acciones
- [ ] <tarea concreta y accionable, máx. 300 caracteres>
- [ ] <máx. 20; si no hay ninguna acción, escribe exactamente:
      _Sin acciones pendientes._ >

## Transcripción
<el contenido original completo, sin resumir y sin editar. Si no hay
original que transcribir, escribe: _Sin transcripción._ >

REGLAS:
1. No inventes datos. Si algo no está en el material, no lo pongas.
2. Los 4 encabezados "##" son obligatorios y no se reordenan ni se
   repiten. El único "# " es el título.
3. category y tags no son decorativos: category clasifica la nota y
   cada tag es una arista de búsqueda. Nada de tags genéricas como
   "nota" o "texto".
4. Una nota = un tema. Si el material cubre varios temas distintos,
   genera varias notas, cada una con su frontmatter completo.
5. Nombres de archivo sugeridos al final de tu respuesta, uno por nota:
   <slug-del-título>.md  (minúsculas, guiones). Idearium lo renumerará
   solo a NNNN-slug-DDMMAA.md al indexarlo.
```

## Gotchas

- **Don't emit `id`, `note_number` or `aliases`** — Idearium assigns them
  when numbering the file. Invented values get preserved and can collide.
- **No `source` field** in manual notes: the enum only accepts
  `telegram_*` / `cli_*`, and the indexer doesn't need it.
- **`## Transcripción` is raw original text.** It's what `/query` and
  `/update` use as ground truth; summarizing it destroys the source.
- **Long material:** ask "genera tantas notas como temas haya, una por
  tema, no una sola nota gigante" so RAG can retrieve each separately.
- **NotebookLM truncation:** ask "continúa con la nota N, sin repetir el
  frontmatter de las anteriores", then save each block as its own `.md`.
- **`## Acciones` left empty** must use the literal
  `_Sin acciones pendientes._` line — the bundler writes the same marker.

## After generation

1. Save each block as `<slug>.md` anywhere in the vault (a subfolder is
   fine; `/notas`, the watcher and `/quiz` all resolve by title/number).
2. The watcher renames it to `NNNN-slug-DDMMAA.md` and adds
   `note_number` + `aliases` in ~0.5 s, then indexes it.
3. Check: 4 `##` sections in order, one `#` title, no `[ ]` in
   `## Ideas clave`, 3–8 tags, valid `category`.
4. Verify: `/notas <texto>` lists it, `/query <tema>` retrieves it,
   `/quiz <título>` accepts it.

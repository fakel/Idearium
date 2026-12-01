/**
 * Reglas de borde de Obsidian para los prompts que generan o reescriben
 * Markdown de notas. Fuente: skill oficial obsidian-markdown (wikilinks
 * resuelven por nombre de archivo, no por aliases; pipe de alias escapado
 * en tablas; tags con al menos un carácter no numérico).
 * Se importa en cada servicio que pide Markdown al LLM — no duplicar.
 */

/** Reglas en español, para prompts en español. */
export const OBSIDIAN_MARKDOWN_RULES_ES = [
  'Wikilinks: resuelven por nombre de archivo, NO por la propiedad aliases; nunca escribas [[0007]] a pelo, escribe [[0007-nombre-completo-del-archivo|0007]] o [[Nombre real del archivo]].',
  'Tablas Markdown: escapa la barra del alias como [[Nota\\|Alias]] para que no cierre la celda.',
  'Tags: deben contener al menos un carácter no numérico; #1984 es inválido, #1984book es válido.',
].join('\n');

/** Reglas en inglés, para prompts en inglés (si los hubiera). */
export const OBSIDIAN_MARKDOWN_RULES_EN = [
  'Wikilinks resolve by filename, NOT by the aliases property; never write a bare [[0007]], write [[0007-full-filename-slug|0007]] or [[Real Filename]].',
  'Inside Markdown tables, escape the alias pipe as [[Note\\|Alias]] so it is not parsed as a table cell delimiter.',
  'Tags must contain at least one non-numeric character; #1984 is invalid, #1984book is valid.',
].join('\n');

/** Callouts de Obsidian para material de estudio generado (solo texto de prompt). */
export const OBSIDIAN_CALLOUTS_ES = [
  'Callouts de Obsidian donde encajen semánticamente: > [!question] para preguntas de quiz, > [!warning] para errores comunes o trampas, > [!example] para ejemplos resueltos, > [!tip] para pistas, > [!important] para datos clave.',
].join('\n');

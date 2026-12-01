# Reglas de borde de Markdown Obsidian (de la skill oficial obsidian-markdown)

- **Wikilinks por nombre de archivo, NO por aliases.** Obsidian resuelve
  `[[...]]` por el nombre del archivo, nunca por la propiedad `aliases`.
  Un `[[0007]]` escueto queda sin resolver: escribe
  `[[0007-nombre-completo-del-archivo|0007]]` o `[[Nombre real del archivo]]`.
  (Orientación previa en esta skill: «el alias numérico funciona» — no,
  los aliases no resuelven; ver [note-analysis/wikilink](../SKILL.md)).
- **Tablas:** dentro de tablas Markdown, escapa la barra del alias como
  `[[Nota\|Alias]]` para que no se interprete como separador de celda.
  Deja una línea en blanco antes de la tabla o se renderiza como texto.
- **Tags:** deben contener al menos un carácter no numérico. `#1984` es
  inválido, `#1984book` es válido. Caracteres permitidos: letras
  (cualquier idioma), números, `_`, `-`, `/` (anidado). Un espacio termina
  el tag.
- **Frontmatter:** las claves personalizadas como `note_number` se
  renderizan en Obsidian como propiedades YAML planas, no como campos
  estructurados de UI. Verificado frente a `PROPERTIES.md` de la skill
  oficial y `src/schemas/note.schema.ts` — sin cambios de esquema.

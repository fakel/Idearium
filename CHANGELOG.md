# Changelog

Todos los cambios relevantes de Idearium se documentan aquí.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado semántico.

## [Unreleased]

## [0.4.1] - 2026-12-23

### Cambiado

- `meta/muse-ember-1.1` es el modelo de chat recomendado por defecto. Exige siempre un reasoning effort (`none` devuelve HTTP 400: su razonamiento es obligatorio), así que el default de `OPENROUTER_REASONING_EFFORT` pasa de `none` a `low`.

### Dependencias

- Actualización JS: majors `unpdf` 3.1.0 y `@lancedb/lancedb` 0.42.1 (verificados con smoke real: extracción de PDF y upsert/search/delete sobre el índice existente), más patch/minor del resto (typescript 7.1.2, grammy 1.48.0, vitest 5.1.2/vite 8.4.5 — cierra la vulnerabilidad crítica de vite). `npm audit` y `pip-audit` (stt/) en 0. Actualización Python (`stt/`): `uv.lock` con 25 paquetes dentro de constraints (fastapi, ctranslate2, onnxruntime, huggingface-hub…), verificada transcribiendo voz real en GPU. Checklist pre-release permanente: `scripts/release-check.sh`.

## [0.4.0] - 2026-12-23

### Añadido

- Comando `/update`: reescribe una nota existente con el LLM y pide confirmación antes de guardar.
- Quizzes, palacios de memoria y tarjetas se dimensionan según el número de ideas de la nota.
- Nuevas plantillas para chats externos: `templates/note-format-chat.md` y `templates/study-guide-source-notebooklm.md`.
- Nuevo `npm run cli -- normalize [--dry-run]` para renumerar las notas que ya existían; `/reindex` también renumera antes de indexar.
- El watcher asigna numeración automática a las notas nuevas creadas a mano en Obsidian: renombra a `NNNN-slug-DDMMAA.md`, añade `note_number` y `aliases` al frontmatter y conserva el contenido. No toca `Palacios/` ni los estudios generados; una nota manual dentro de `Estudios/` sí se renumera.

### Corregido

- El LLM cita las notas fuente por su nombre de archivo exacto, no por el alias placeholder.
- Cada parte del palacio de memoria se limita a su propio grupo de ideas en `/memorize`.
- El watcher ahora vigila la carpeta del vault en lugar de un glob: Chokidar 6 ya no resuelve `**/*.md`, por lo que las notas manuales nuevas no se detectaban.

- El instalador configura `NODE_OPTIONS=--no-network-family-autoselection` en systemd: Node 24 podía quedarse sin arrancar el bot tras un reinicio porque la selección automática de IPv4/IPv6 no lograba conectar con Telegram.

## [0.3.0] - 2026-11-08

### Añadido

- Repaso espaciado: `/tarjeta <nota>` genera tarjetas con vista previa y edición, `/tarjetas` las lista y administra, `/repasar` abre una sesión con calificaciones SM-2 simplificado (Otra vez/Difícil/Bien/Fácil), deshacer y resumen, y avisos programados con zona horaria, gracia y límite diario. Estado persistente en `FLASHCARD_FILE`.
- Tarjetas desde un fallo de `/quiz`: al terminar, las preguntas falladas se ofrecen en una vista previa (guardar, editar o cancelar) con su nota fuente, sin volver a llamar al LLM.
- Versión en inglés del README (`README.en.md`), enlazada desde el README en español.
- Recomendación de **Ignis** para acceder al vault desde el navegador cuando Idearium se hospeda en un servidor remoto, con ejemplo mínimo de Compose y aviso de autenticación/TLS.
- Prompt de configuración asistida por un agente en ambos READMEs, para que el agente prepare requisitos, `.env`, pruebas y arranque sin modificar el código.

## [0.2.0] - 2026-11-06

### Añadido

- Semilla del curso **Idearium: cómo se construyó**: 22 notas en `seed/aprendizaje/idearium/` que se copian a `Aprendizaje/Idearium/` solo cuando el vault no contiene ninguna nota Markdown. Se puede desactivar con `SEED_ON_EMPTY=false` y cambiar de carpeta con `SEED_DIR`.
- Seguimiento de coste y tokens de OpenRouter: cada captura guardada y cada `/query` muestran una nota con el coste de la petición y el total acumulado; `/usage` muestra el acumulado desde la primera llamada, con desglose por chat, OCR, embeddings y transcripción. Los totales se guardan en `USAGE_FILE` (`./data/usage.json` por defecto).

### Cambiado

- Licencia del proyecto a **Business Source License 1.1**: uso no comercial permitido; uso comercial requiere licencia separada. Todas las versiones del proyecto quedan bajo esta licencia y cada una pasa a GPL-3.0-or-later cuatro años después de su publicación.

### Corregido

- Al borrar una nota con `/notas rm`, se limpian sus palacios: si era la única nota fuente, el palacio se elimina; si quedan otras, se actualiza `source_notes`, se quita el enlace obsoleto y se informa cuál palacio se conservó.

## [0.1.1] - 2026-11-06

### Añadido

- Menú fijo de Telegram (`/menu` y teclado persistente) con botones para consultar, listar notas, ver palacios, memorizar, empezar un quiz, reindexar y abrir la ayuda; los botones de consulta/memorizar/quiz piden el texto en el siguiente mensaje. Menú nativo de comandos con descripciones.
- OCR de fotos con `message:photo`, `google/gemma-4-31b-it` por defecto y `qwen/qwen3-vl-30b-a3b-instruct` como alternativa automática o manual, prompt Markdown que conserva tablas, confirmación del texto detectado antes de resumir, `image_file` en el frontmatter e `IMAGES_DIR`.

### Corregido

- Las 22 notas del curso se migraron de `00`–`21` a prefijos `NNNN`: `0000`–`0021`, con títulos, aliases y wikilinks actualizados.
- La numeración global cuenta los prefijos `NNNN` del curso: con las notas `0000`–`0021`, la siguiente captura recibe `0022` en lugar de reiniciar en `0001`.
- El bot solo responde en chats privados; en grupos y canales se niega para no exponer notas, consultas ni palacios.
- `/memorize`, `/palacio rm`, `/notas rm`, `/cluster`, `/reindex` y `/remoto` respetan un quiz o una captura pendiente en lugar de mezclar estados.
- Las rutas absolutas fuera del vault se rechazan al leer y escribir notas y palacios.
- El índice guarda el modelo y la dimensión de embeddings y fuerza la reindexación cuando cambian.
- La reserva del nombre de nota usa `O_EXCL`, evitando que dos procesos pisen el mismo archivo.
- El estado del indexador se serializa y usa temporales únicos; una reindexación concurrente ya no pierde notas.
- Los chunks nuevos se insertan antes de borrar los antiguos, para no perder una nota si falla la escritura.
- Los estudios de `/cluster` no se sobrescriben si se repiten el mismo día.
- El TTL de la captura se renueva al elegir carpeta.
- El callback de selección de palacio limpia el flujo pendiente y respeta quiz/capturas.
- Las respuestas de embeddings se ordenan por `index`; los vectores no se asignan al texto equivocado.
- La allowlist de Telegram valida IDs numéricos al arrancar.
- El instalador y `doctor` exigen Node.js 24, igual que `unpdf`.
- El STT envía el audio como `Blob` sin duplicarlo en memoria y reintenta 429/408.
- `package.json` apunta `main` al entry compilado.

### Seguridad

- Overrides de `@huggingface/transformers` a `4.3.2` y `sharp` a `0.35.5` para cerrar las alertas de Dependabot sobre libvips, libheif y librsvg que llegaban vía `@lancedb/lancedb`. `npm audit` queda en 0 vulnerabilidades.

## [0.1.0] - 2026-11-06

### Añadido

- Imagen Docker solo OpenRouter (sin Ollama, Whisper, CUDA ni GPU): chat, embeddings y STT remotos, con vault y datos en volúmenes.
- Script `scripts/local.sh` y comandos `npm run local:*` para arrancar/parar bot, STT y Ollama en local.
- Notas nuevas con nombre `NNNN-titulo-DDMMAA.md`, `note_number` y alias `NNNN` para referencias directas por número; `/quiz 7` y `/memorize 7` aceptan ese número.
- Comando `/notas [texto]` y `npm run cli -- notes [texto]` para listar notas con su número, con filtro opcional.
- Comando `/notas rm <número|título|ruta>` para borrar una nota, su índice y su entrada de estado.
- `/notas <número>` y `/notas #<número>` muestran el contenido completo de una nota, sin frontmatter.

### Cambiado

- Palacios de memoria más breves (4–7 escenas, máximo 1800 caracteres); `/palacio` muestra solo la historia, no la sección completa ni el texto de la nota.
- `/palacio` sin argumentos muestra una lista numerada y `/palacio <número>` lee el palacio correspondiente.
- El mensaje de `/memorize` indica el número asignado al palacio creado; si la búsqueda devuelve varias notas, el bot muestra una lista de opciones.
- Todos los palacios se guardan en `Palacios/`; la nota original solo conserva un enlace al palacio, sin la historia completa.
- `/palacio rm <número|nota|tema>` borra el palacio y sus enlaces.
- `/query` filtra los chunks por cercanía al mejor resultado y limita los fragmentos por nota, en lugar de usar siempre todo el `topK`.
- `/query` lista solo las fuentes citadas en la respuesta, no todos los resultados recuperados.

### Corregido

- RAG podía mostrar notas del curso sin relación con la consulta cuando el mejor resultado tenía una distancia mucho menor que el resto.

## [0.0.1] - 2026-11-05

Primera versión funcional: captura por Telegram/CLI, notas en Obsidian, índice vectorial, RAG, palacios de memoria, quizzes y soporte de documentos.

### Añadido

- **Captura de texto y voz**
  - Bot de Telegram con polling, allowlist de usuarios y comandos.
  - Notas de voz descargadas en streaming y transcritas con faster-whisper (GPU CUDA o CPU).
  - STT local compatible con la API de OpenAI (`/v1/audio/transcriptions`) o STT remoto con `WHISPER_API_KEY`.
  - CLI para `text`, `audio`, `query` y `reindex`, con flag `--remote`.

- **Estructuración con LLM y validación**
  - Esquema Zod para título, resumen, categoría, tags, ideas clave y acciones.
  - Router local/remoto con `LLM_PREFERENCE` (`local_only`, `local_first`, `remote_first`, `remote_only`) y escalado por fallo de validación, flag explícito o captura larga.
  - Reintento local con el error de Zod como feedback antes de escalar.
  - Proveedores Ollama y OpenRouter; OpenRouter cubre chat, embeddings y STT con una sola clave.

- **Notas en Obsidian**
  - Frontmatter YAML, cuerpo Markdown y escritura atómica (tmp + rename).
  - Resolución de colisiones de nombres (`-2`, `-3`, …).
  - Clasificación interactiva por carpeta y categoría con botones inline y texto libre; recomendaciones basadas en las carpetas/categorías existentes del vault.
  - Selección de carpeta con validación anti-path-traversal.

- **Documentos**
  - Recepción de `.md`, `.txt`, `.pdf`, `.doc` y `.docx` desde Telegram.
  - Extracción con `unpdf`, `mammoth` y `word-extractor`; Markdown sin frontmatter.
  - Original guardado en `DOCUMENT_DIR`, ruta registrada como `document_file` en la nota.
  - Límite de 20 MB de Telegram y recorte configurable con `DOCUMENT_MAX_CHARS`.

- **Índice vectorial y búsqueda**
  - LanceDB con tabla `notes`, chunking por headings con solape y embeddings `bge-m3` (1024 dims).
  - Embeddings locales con Ollama o remotos con OpenRouter.
  - Hashes por archivo en `data/index-state.json` para evitar reindexados innecesarios.
  - Watcher con chokidar y debounce para ediciones manuales del vault.
  - `/query` y CLI `query` con top-k configurable, contexto numerado y respuestas que citan `[[wikilinks]]`; fallback explícito si no hay resultados.
  - `/reindex` y `cli reindex` con limpieza de notas huérfanas.

- **Conocimiento y estudio**
  - `/cluster <tema>`: agrupa notas relacionadas en un estudio Markdown dentro de `Estudios/`.
  - `/memorize <ruta|tema>`: genera un palacio de la memoria con ruta física, imágenes y repaso.
  - Palacios: se crean en `Palacios/` con `type: palacio` y `source_notes`; `/memorize` trabaja con una sola nota y, si hay ambigüedad, muestra una lista para elegir.
  - `/palacio [ruta|tema]`: lista todos los palacios (incluidos los combinados) o muestra uno completo.
  - `/quiz <tema>` y `/quiz notas A, B y C`: quiz interactivo con puntaje, feedback y fuentes por nota; `/quiz stop` para terminar.

- **Operación**
  - `scripts/doctor.sh`: comprueba Node, dependencias, Ollama/modelos, STT, vault, Telegram, OpenRouter y LanceDB.
  - `scripts/smoke.sh`: prueba de extremo a extremo con vault e índice temporales.
  - `scripts/install-server.sh`: instalación en Ubuntu/Debian con usuario de servicio, systemd, detección de GPU y modo 100 % remoto si no hay GPU.
  - Servidor STT en Python 3.12 con `uv`, fallback automático a CPU y variables `WHISPER_DEVICE` / `WHISPER_COMPUTE_TYPE`.
  - Documentación completa en `README.md` y `.env.example`.

### Cambiado

- El proyecto pasa de la planificación inicial a una implementación funcional en TypeScript ESM (Node.js ≥ 20).
- El proveedor remoto se simplifica a **OpenRouter** (se retiró el soporte específico de DeepSeek; DeepSeek puede usarse como modelo servido por OpenRouter).
- El escalado remoto admite varios proveedores y modelos en orden de preferencia.
- La versión del paquete pasa a `0.0.1` como primera release consolidada.

### Corregido

- Compatibilidad de faster-whisper con `av` moderno: se fija `av>=11,<16` para evitar el error `open() got an unexpected keyword argument 'metadata_errors'`.
- Re-ejecución del instalador con `sudo` conservando flags.
- Permisos y propietario del `.env`, vault y directorios de datos para el usuario del servicio.
- Uso de `uv run --no-sync` en systemd para no reinstalar dependencias CUDA en modo CPU.
- Respuestas largas de Telegram divididas en mensajes de hasta 4000 caracteres.
- Normalización y deduplicación de tags antes de validar el esquema.

### Limitaciones conocidas

- Los PDF escaneados sin capa de texto no se leen todavía; requieren OCR (F5 del plan).
- El modo webhook de Telegram está planificado pero no implementado; se usa polling (F6).
- Las notas se borran con `/notas rm`; si se eliminan desde Obsidian, el watcher o `/reindex` limpia el índice.
- No hay pruebas automáticas de llamadas reales a OpenRouter por falta de clave en el entorno de desarrollo.

[0.3.0]: https://github.com/fakel/Idearium/releases/tag/v0.3.0
[0.2.0]: https://github.com/fakel/Idearium/releases/tag/v0.2.0
[0.1.1]: https://github.com/fakel/Idearium/releases/tag/v0.1.1
[0.1.0]: https://github.com/fakel/Idearium/releases/tag/v0.1.0
[0.0.1]: https://github.com/fakel/Idearium/releases/tag/v0.0.1

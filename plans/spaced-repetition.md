# Spaced repetition / flashcards para Idearium

## Contexto

Hoy `/quiz` genera un quiz temporal a partir de una o varias notas. No hay tarjetas persistentes, no se puede repasar una tarjeta concreta, no hay calendario de repaso y el bot no inicia conversaciones por sí solo.

Objetivo: una **caja de estudio personal** en Telegram. El usuario genera tarjetas desde una nota, las revisa/edita, el sistema las programa según lo fácil que le resultó recordarlas y le avisa cuando toca repasarlas. Debe sobrevivir reinicios y no convertirse en una fuente de notificaciones molestas.

## Decisiones tomadas

1. **Solo desde notas**, una nota exacta por comando (`/tarjeta 0007` o título).
2. Vista previa con opción de **editar o descartar** antes de guardar.
3. **5 tarjetas por defecto** por nota (`SR_CARDS_PER_NOTE`).
4. **Avisos a horas fijas**, un solo resumen con botón para empezar (por defecto `08:30` y `20:30`, `America/Lima`).
5. **JSON en `data/flashcards.json`**, fuera del vault.
6. **Cuatro botones** de calificación.
7. **Caja única con etiquetas** de la nota; sin mazos separados.

Defaults que se pueden ajustar: `SR_MAX_REVIEWS_PER_DAY=40`, `SR_MAX_DUE_PER_SESSION=20`, `SR_LEECH_THRESHOLD=6`.

## Propuesta

### Algoritmo

SM-2 simplificado con cuatro calificaciones. Cada tarjeta guarda `ease` (1.3–3.0), `intervalMinutes`, `repetitions`, `lapses` y `dueAt`.

| Calificación | Intervalo | Ease | Repeticiones |
| --- | --- | --- | --- |
| `again` (Otra vez) | 10 min | −0.2 | vuelve a 0; `lapses++` |
| `hard` (Difícil) | 1 día la primera vez, 2 días la segunda, luego `intervalo * 1.2` | −0.15 | +1 |
| `good` (Bien) | 1 día la primera vez, 3 días la segunda, luego `intervalo * ease` | sin cambio | +1 |
| `easy` (Fácil) | 3 días la primera vez, 6 días la segunda, luego `intervalo * ease * 1.3` | +0.1 | +1 |

Límites: intervalo entre 10 minutos y 365 días; ease entre 1.3 y 3.0. `again` no se repite en la misma sesión: vuelve a los 10 minutos y aparecerá en el siguiente repaso.

### Modelo y persistencia

```text
data/flashcards.json
  version: 1
  cards: [{
    id, chatId, question, answer, tags[], sourceNote, sourceTitle,
    createdAt, updatedAt, dueAt, intervalMinutes,
    ease, repetitions, lapses, suspended, leech,
    lastReview?: { at, grade, previous: { dueAt, intervalMinutes, ease, repetitions, lapses } }
  }]
  daily: { "YYYY-MM-DD": { reviews, grades: { again, hard, good, easy } } }
  notifications: { "<chatId>": { date, slots: ["08:30"] } }
```

- IDs cortos de 8 caracteres, únicos dentro del chat.
- Una caja por chat; si hay varios IDs autorizados, cada uno ve solo sus tarjetas.
- Escritura atómica con tmp único + rename y cola interna, como `UsageTracker`.
- Si el JSON está corrupto: se renombra a `flashcards.corrupt-<fecha>.json`, se avisa en el log y se arranca vacío; no se borra en silencio.
- Deduplicación por pregunta+respuesta normalizadas dentro del chat.
- Límites: 5000 tarjetas/chat, pregunta ≤ 500 caracteres, respuesta ≤ 2000, etiquetas ≤ 8.

### Comandos y UX

- `/tarjeta <número|título>`: resuelve **una** nota exacta con `NoteSelectorService.resolveExplicit` + `load`; si no hay coincidencia, pide número/título y sugiere `/notas`. Genera 5 propuestas, las muestra numeradas y ofrece `✅ Guardar todas`, `✏️ Editar 1…5`, `❌ Cancelar`.
- Editar una propuesta: se elige el número, el bot pide la nueva pregunta y luego la respuesta; al terminar vuelve a la vista previa. Todo con TTL de 15 minutos.
- `/tarjetas [texto|#etiqueta]`: lista ID, pregunta recortada y próxima fecha; `/tarjetas <id>` muestra pregunta, respuesta, fuente, ease, intervalo, fallos y estado.
- `/tarjeta rm <id>`, `/tarjeta suspender <id>`, `/tarjeta reanudar <id>`, `/tarjeta editar <id>`.
- `/tarjeta stats`: total, vencidas, próxima fecha, repasos de hoy, precisión de los últimos 30 días, racha, leeches y desglose por etiqueta.
- `/repasar [etiqueta]`: inicia una sesión con las vencidas. Muestra pregunta → botón **Mostrar respuesta** → botones de calificación. Al calificar pasa a la siguiente; al final muestra resumen. `/repasar stop` corta la sesión.
- Deshacer: botón `↩️ Deshacer` en el mensaje de feedback, solo para la última calificación; restaura los campos previos y ajusta las estadísticas del día.
- Menú: botones `🃏 Tarjetas` (lista) y `🎯 Repasar`; comandos nativos en `telegramCommands`.
- Guardas: no iniciar repaso durante un quiz/captura; no iniciar quiz/captura durante un repaso; `/cancelar` limpia preview/edición y sesión de repaso.

### Generación desde una nota

- Prompt JSON: `{"cards":[{"question":"...","answer":"...","tags":["..."]}]}`.
- Exactamente `SR_CARDS_PER_NOTE` tarjetas atómicas, una idea por tarjeta; no incluir la respuesta en la pregunta; no inventar; mantener el idioma de la nota.
- Etiquetas: las de la nota + categoría + título; se normalizan y deduplican.
- Validación de longitudes, campos vacíos, duplicados y fuente; si faltan tarjetas, un reintento con feedback, luego se muestran las válidas.
- El coste del LLM ya se registra como `chat` en `UsageTracker`.

### Avisos automáticos

- `ReviewSchedulerService` con `setInterval` cada 30 s y `now()` inyectable.
- Zona horaria con `Intl.DateTimeFormat`; fecha local `YYYY-MM-DD`.
- Para cada slot configurado: si `now >= slot` y está dentro de `SR_NOTIFY_GRACE_MINUTES=60`, no se envió ese slot hoy y hay vencidas, envía **un solo mensaje** con el conteo y el botón `Empezar repaso` (`fc:start`).
- Si el bot arranca después de la hora, recupera el slot si está dentro de la gracia; si no, espera al siguiente.
- No envía nada si no hay vencidas, si `SR_ENABLED=false` o si se alcanzó `SR_MAX_REVIEWS_PER_DAY`.
- Estado de avisos persistido en `notifications`; los repasos del día se cuentan en `daily`.
- El scheduler se arranca después de `bot.init()` y se detiene en el shutdown, junto al watcher.

### Características para que sea efectivo

Imprescindibles:

- Revelar la respuesta antes de calificar.
- Cuatro calificaciones, no un binario bien/mal.
- Cola de vencidas ordenada por `dueAt`, no repaso aleatorio.
- Persistencia, zona horaria y recuperación tras reinicio.
- Límite diario y ventana de avisos; un solo recordatorio con contador.
- Editar, borrar, suspender y deshacer.
- Estadísticas: vencidas, precisión, racha y leeches.
- Deduplicación y límites de longitud.
- Tests con reloj falso.

Deseables después de v1:

- Generar tarjetas desde un fallo de `/quiz`.
- Mazos explícitos, búsqueda y export/import Markdown.
- Gráfico de retención y estimación de carga diaria.
- Tarjetas con imagen/audio.
- FSRS cuando haya historial suficiente.

## Archivos a tocar

- `src/config/env.ts`: `FLASHCARD_FILE`, `SR_ENABLED`, `SR_TIMEZONE`, `SR_NOTIFY_TIMES`, `SR_NOTIFY_GRACE_MINUTES`, `SR_CARDS_PER_NOTE`, `SR_MAX_REVIEWS_PER_DAY`, `SR_MAX_DUE_PER_SESSION`, `SR_LEECH_THRESHOLD`.
- `src/lib/sm2.ts` (nuevo): cálculo puro de la próxima fecha/intervalo/ease.
- `src/lib/local-time.ts` (nuevo): fecha/hora local y slots, con tests de zona horaria.
- `src/services/flashcard.service.ts` (nuevo): persistencia, CRUD, due, calificación, undo, stats.
- `src/services/flashcard-generator.service.ts` (nuevo): prompt, parsing, validación y dedupe de tarjetas generadas.
- `src/services/review.service.ts` (nuevo): sesión de repaso por chat, cola, mostrar respuesta, calificar y deshacer.
- `src/services/review-scheduler.service.ts` (nuevo): temporizador, slots, aviso único y recuperación.
- `src/services/pending-card.service.ts` (nuevo): vista previa, edición y TTL.
- `src/bootstrap.ts`: crear servicios y exponerlos en `Runtime`.
- `src/index.ts`: arrancar/parar scheduler; cerrar en errores y shutdown.
- `src/bot/index.ts`: comandos, menú, callbacks `fc:*`/`fcb:*`, ayuda, guardas y `telegramCommands`.
- `tests/sm2.test.ts`, `tests/local-time.test.ts`, `tests/flashcard.test.ts`, `tests/flashcard-generator.test.ts`, `tests/review.test.ts`, `tests/review-scheduler.test.ts`, `tests/flashcard-bot.test.ts`.
- `README.md`, `README.en.md`, `CHANGELOG.md`, `.env.example`, `.env.docker.example`, `DOCKER.md`, `scripts/install-server.sh`.

## Reutilización

- `src/services/usage.service.ts`: patrón de JSON atómico, carga tolerante y cola de guardado.
- `src/services/note-selector.service.ts`: `resolveExplicit` y `load` para la nota de origen.
- `src/services/quiz.service.ts` y `QuizLlm`: interfaz mínima para `completeJson`.
- `src/services/menu-flow.service.ts`, `PendingOcrStore` y `PendingCaptureStore`: estados con TTL y guardas.
- `src/bot/index.ts`: `replyLong`, `replyKeyboard`, `mainMenuKeyboard`, `telegramCommands`, `rejectIfQuizActive` y `rejectIfCapturePending`.
- `src/lib/note-list.ts`: formato de listas y truncado.
- `src/index.ts`: ciclo de vida ordenado de bot/watcher/runtime.

## Pasos

- [x] 1. Añadir variables de entorno y validadores de `SR_*` con defaults.
- [x] 2. Implementar `sm2.ts` y `local-time.ts` con tests de fechas fijas.
- [x] 3. Implementar `FlashcardService` (JSON atómico, CRUD, dedupe, due, rate, undo, stats).
- [x] 4. Implementar `FlashcardGeneratorService` (prompt, JSON, validación, reintento).
- [x] 5. Implementar `PendingCardStore` para preview y edición con TTL.
- [x] 6. Implementar `/tarjeta <nota>` con preview, edición, guardar/cancelar.
- [x] 7. Implementar `/tarjetas`, detalle, stats, rm, suspender, reanudar y editar.
- [x] 8. Implementar `ReviewService` y `/repasar` (pregunta → revelar → calificar → siguiente; resumen y undo).
- [x] 9. Implementar `ReviewSchedulerService` con slots, gracia, límite diario y persistencia.
- [x] 10. Integrar menú, callbacks, guardas, ayuda y comandos nativos.
- [x] 11. Añadir tests de algoritmo, persistencia, generación, sesión, scheduler y callbacks.
- [x] 12. Documentar comandos, variables, límites y privacidad en ambos READMEs, CHANGELOG y Docker/instalador.
- [x] 13. Verificación completa: build, tests, doctor, smoke y prueba manual con reloj/fechas controladas.

## Verificación

- `npm run build` y `npm test`.
- SM-2: primera respuesta, `again`, `hard/good/easy`, ease mínimo/máximo, intervalo máximo, leech.
- Persistencia: guardar, recargar, borrar, suspender, JSON corrupto, escritura concurrente.
- Generación: 5 tarjetas, campos inválidos, duplicados, reintento y edición de una propuesta.
- Review: mostrar respuesta, calificar, siguiente, fin de sesión, `again` no reaparece, undo.
- Scheduler: antes/después del slot, gracia, dos slots el mismo día, reinicio, sin vencidas, límite diario, zona horaria.
- Manual en Telegram: crear tarjeta, editarla, repasar, reiniciar el bot y comprobar que `dueAt` se conserva.
- `npm run doctor` y `npm run smoke` sin regresiones.

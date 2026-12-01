# Tarjetas v2: propuestas pendientes

## Contexto

La v1 de repaso espaciado ya está implementada y commiteada (`78a6b4f`). El plan
original dejó cinco mejoras deseables. Antes de implementar hay que elegir cuáles
entran en el siguiente diseño y en qué orden.

## Candidatas del plan original

| # | Propuesta | Valor | Coste | Riesgo | Recomendación |
| --- | --- | --- | --- | --- | --- |
| 1 | Crear tarjeta desde un fallo de `/quiz` | Alto: cierra el ciclo error → repaso | Medio | Bajo | Primera |
| 2 | Exportar/importar tarjetas en Markdown | Medio: respaldo y portabilidad | Medio | Medio | Diseñar después |
| 3 | Panel de retención y carga diaria | Medio: planificar estudio | Bajo-medio | Bajo | Se puede hacer con la v1 |
| 4 | Mazos explícitos | Medio: organización | Alto: modelo, migración, UX | Medio | Deferir |
| 5 | Tarjetas con imagen/audio | Medio | Alto: archivos, envío, privacidad | Alto | Deferir |
| 6 | FSRS con historial | Alto a largo plazo | Alto: log de repasos y migración | Alto | Deferir hasta tener historial |

## Detalle

### 1. Tarjeta desde un fallo de quiz

- `QuizService.answer` hoy devuelve feedback, pero no la pregunta fallada.
- Se puede añadir `failed?: { question, answer, source }` a `QuizFeedback`.
- El bot mostraría `🃏 Crear tarjeta` solo cuando `correct === false`.
- La tarjeta nace del par pregunta/respuesta del quiz, sin otra llamada al LLM.
- Hay que decidir si se guarda directo o pasa por la vista previa existente.
- Encaja con `FlashcardService.addMany`, dedupe y `sourceNote`/`sourceTitle`.

### 2. Exportar/importar Markdown

- Formato propuesto: un `.md` con frontmatter y bloques `## Pregunta` / `## Respuesta`.
- Exportar es sencillo; importar requiere parser, validación, dedupe y decisiones
  sobre IDs y fuentes.
- No reemplaza el JSON: sería respaldo/portabilidad, no la fuente de verdad.
- Alternativa más simple: exportar solo, sin importar.

### 3. Retención y carga

- `stats` ya calcula precisión de 30 días, racha, leeches y `nextDueAt`.
- Añadir forecast de vencidas para los próximos 7 días es barato y útil.
- Un “gráfico” en Telegram sería texto/ASCII; no aporta tanto como el forecast.
- Retención por intervalo requiere guardar más historial que `lastReview`.

### 4. Mazos explícitos

- Hoy la caja es única y las etiquetas ya permiten filtrar.
- Mazos añaden `deckId`, migración, selección al crear, filtros y UI.
- No hay demanda clara todavía; las etiquetas cubren el 80 %.

### 5. Imagen/audio

- Requiere almacenar archivos, referenciarlos en JSON, enviarlos al repasar y
  decidir qué pasa al borrar la tarjeta.
- La generación desde una nota no produce media; habría que añadirlo a mano.
- Mejor esperar a que exista una necesidad concreta.

### 6. FSRS

- Necesita un log de cada repaso (fecha, grado, intervalo previo), no solo el último.
- Cambiar el algoritmo sin historial suficiente daría estimaciones peores que SM-2.
- Antes conviene añadir `reviewLog` y acumular datos.

## Alcance elegido

El usuario eligió **solo la propuesta 1: tarjeta desde un fallo de `/quiz`**.
Las demás quedan fuera de esta iteración.

### Flujo

Al terminar un quiz, el bot muestra el resumen habitual. Si hubo fallos, enseguida
abre la vista previa existente con una tarjeta por pregunta fallada. El usuario
puede editar, guardar todas o cancelar. No se vuelve a llamar al LLM: la tarjeta usa
la pregunta y la respuesta originales del quiz.

### Modelo

`QuizService` guarda en la sesión las preguntas falladas con su nota fuente
(título, ruta relativa, etiquetas y categoría). Al cerrar, `QuizFeedback` devuelve
`failed: QuizFailedQuestion[]`; el bot las convierte en `GeneratedCard` y las mete
en `PendingCardStore`. Un quiz puede abarcar varias notas, así que cada tarjeta
lleva su propia fuente; la vista previa y el guardado dejan de asumir una sola
fuente para todo el lote.

### Archivos

- `src/services/quiz.service.ts`: tipos `QuizFailedQuestion`, `QuizSession.failed`,
  mapa de metadatos por título, acumulación de fallos y `failed` al terminar.
- `src/services/flashcard-generator.service.ts`: `GeneratedCard` admite
  `sourceNote?` y `sourceTitle?` opcionales.
- `src/services/pending-card.service.ts`: conserva la fuente por tarjeta al copiar
  el lote.
- `src/bot/index.ts`: tras el resumen, crea el lote y llama `sendCardPreview` si
  `failed.length > 0`; encabezado y guardado usan la fuente por tarjeta.
- `tests/quiz.test.ts`, `tests/pending-card.test.ts`: fallos con metadatos, lote
  multi-fuente, quiz sin fallos y dedupe.

### Comportamiento de los datos

- `sourceNote` se toma de `NoteContext.relativePath`; nunca se resuelve una ruta
  nueva ni se acepta una ruta externa.
- Etiquetas de la tarjeta: `quiz` + categoría + etiquetas de la nota, sin duplicados
  y con el límite actual de 8.
- Si una nota ya no existe, la tarjeta conserva `sourceTitle` y `sourceNote` del
  momento del quiz; no se borra ni se re-resuelve.
- El lote de preview vive 15 minutos; si caduca, no se guarda nada.

## Pasos

1. Ampliar los tipos y la sesión de `QuizService`; devolver los fallos al terminar.
2. Permitir fuente por tarjeta en `GeneratedCard` y `PendingCardStore`.
3. Integrar la preview automática al final del quiz y adaptar el guardado.
4. Añadir tests de fallos, multi-fuente, sin fallos y dedupe.
5. Pasar `npm run build`, la suite completa y una prueba manual de un quiz con un
   fallo; actualizar CHANGELOG si corresponde.

## Verificación

```bash
npm run build
npm test
npm run smoke
```

Esperado: el quiz termina, aparece la preview de las falladas, se pueden editar y
guardar, y `/tarjetas` muestra las tarjetas con la nota correcta.

## Fuera de alcance

Exportar/importar Markdown, forecast de carga, mazos, tarjetas con imagen/audio y
FSRS. El análisis de esas propuestas queda arriba como referencia.


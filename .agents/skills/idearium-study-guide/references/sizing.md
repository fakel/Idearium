# Dimensionado por ideas clave (`src/lib/note-analysis.ts`)

Cuenta las ideas clave en la fuente antes de escribir — una idea = un
concepto atómico, dato o paso que el lector debe recordar. Todo el
material (guía, quiz, palacio, flashcards) se dimensiona desde este
número vía `planForIdeaCount`.

| Ideas | Tier | Guía | Quiz | Palacio | Flashcards |
|------:|------|-----:|-----:|---------:|-----------:|
| 0 (sin ideas detectables) | normal (legacy fallback) | ~600 palabras | 3 | 4 | 5 |
| 1–3 | micro | ~300 palabras | 1 por idea | 1 por idea | 1 por idea |
| 4–7 | normal | ~600 palabras | 1 por idea | 4–6 | 5 |
| 8–14 | extensa | ~1.000 palabras | 8–10 | 8 | 7 |
| 15+ | muyExtensa | ~1.400 palabras, **dividir en un archivo por cada ~10 ideas** (`-parte-1`, `-parte-2`, …) | 12 | 10 | 10 |

Indica el número de ideas y el tier al inicio de tu respuesta para que
el usuario pueda comprobar el dimensionado.

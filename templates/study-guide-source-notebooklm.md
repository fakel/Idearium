DOCUMENTO DE FORMATO OBLIGATORIO — GUÍAS DE ESTUDIO IDEARIUM

Este documento define cómo generar una guía de estudio para el vault de
Idearium. Toda guía que produzcas debe cumplirlo al pie de la letra.
No es un ejemplo: es la especificación del formato.

1. QUÉ ES UNA GUÍA DE ESTUDIO
------------------------------
Un único archivo Markdown que sintetiza varias fuentes sobre un tema.
Vive en la carpeta Estudios/ del vault y lo consumen los comandos
/quiz, /memorize y /tarjeta del bot. Requisitos: solo contenido de las
fuentes, cada afirmación citada, y las secciones fijas en español.

2. DIMENSIONADO POR NÚMERO DE IDEAS
------------------------------------
Una idea = un concepto, dato o paso atómico que hay que recordar.
Cuenta las ideas ANTES de escribir y pon una línea al inicio
de tu respuesta, fuera del archivo:
   Ideas: N · Nivel: micro|normal|extensa|muyExtensa

  Ideas  Nivel       Extensión      Quiz        Palacio   Tarjetas
  0      normal      ~600 palabras  3           4         5
  1–3    micro       ~300 palabras  1 por idea  1 por idea 1 por idea
  4–7    normal      ~600 palabras  1 por idea  4–6       5
  8–14   extensa     ~1000 palabras 8–10        8         7
  15+    muyExtensa  ~1400 palabras 12          10        10

Si hay 15 ideas o más, divide en varios archivos, uno por cada ~10
ideas: Estudios/AAAA-MM-DD-cluster-<slug>-parte-1.md, -parte-2, etc.
En ese caso haz SOLO la parte 1 y di cuántas partes faltan.

3. NOMBRE DEL ARCHIVO
----------------------
Sugiérelo al final de tu respuesta, fuera del bloque Markdown:

   Estudios/AAAA-MM-DD-cluster-<slug-del-tema>.md

El slug va en minúsculas, sin acentos, con guiones. Ejemplo:
   Estudios/2026-12-08-cluster-repaso-espaciado.md

Ese nombre importa: Idearium no renumera los estudios generados. Con
cualquier otro nombre, lo renombraría a NNNN-slug-DDMMAA.md y
ensuciaría la numeración de notas.

4. PLANTILLA DEL ARCHIVO
-------------------------
Copia esta estructura y rellena cada <...>. Las claves del frontmatter
son exactamente estas siete y en este orden.

---
title: <Título del estudio>
created: <AAAA-MM-DDT00:00:00.000Z de hoy>
updated: <igual que created>
source: cluster
tags:
  - cluster
  - <slug-del-tema>
topic: <tema tal como lo pidió el usuario>
notes_used:
  - <cada fuente, con su título exacto>
---

# <Título del estudio>

## Resumen

<3–5 frases con lo esencial del tema.>

## Ideas clave

- <una idea atómica por bullet, con su cita>
- <sin casillas [ ], solo guiones; una idea por bullet>

## Temas principales

### <subtema agrupado por afinidad, NO por fuente>

<2–4 párrafos cortos o bullets>

## Conexiones

<cómo se relacionan las ideas; señala contradicciones entre fuentes>

## Preguntas abiertas

<lo que las fuentes NO responden, una por bullet>

5. REGLAS DURAS
----------------
a) Solo contenido de las fuentes. Lo que no esté va a
   "Preguntas abiertas" formulado como pregunta, nunca como una
   afirmación inventada.
b) Cada afirmación lleva una cita en formato wikilink. El formato es:
   [[0007]] si la fuente es una nota numerada de Idearium, o
   [[Título exacto de la fuente]] si no lo es.
   Si tu plataforma cita de otra forma (notas al pie, [1], superíndices),
   sustitúyelo por wikilinks: es lo único que Idearium entiende.
c) Destila, no copies: ningún párrafo puede ser copia literal de más
   de 3 frases seguidas de una fuente.
d) Exactamente un "# " (el título, idéntico al del frontmatter) y las
   cinco secciones "##" en el orden dado. No las repitas ni añadas otras.
e) Devuelve UN solo bloque Markdown, sin cercas de código, sin intro ni
   cierre dentro del bloque. La línea "Ideas: ..." y el nombre del
   archivo van FUERA del bloque.
f) Idioma: el de las fuentes. Los encabezados van SIEMPRE en español,
   porque los parsers de Idearium los buscan así.
g) Si las fuentes se contradicen, no elijas una: refleja ambas en
   "Conexiones" y deja la decisión abierta.

6. LO QUE NUNCA VA DENTRO DE LA GUÍA
-------------------------------------
No añadas "## Quiz", "## Tarjetas" ni "## Palacio" dentro de la guía.
Si el usuario los pide, van en bloques separados después del archivo:

- Quiz: preguntas numeradas con su respuesta esperada debajo. La
  respuesta nunca aparece dentro de la pregunta.
- Tarjetas: un objeto JSON con esta forma exacta
     {"cards":[{"question":"...","answer":"...","tags":["..."]}]}
  con máximo 500 caracteres por pregunta, 2000 por respuesta y 8
  etiquetas en minúsculas y sin #.
- Palacio: archivo aparte Palacios/AAAA-MM-DD-palacio-<tema>.md con
  frontmatter type: palacio, category: aprendizaje,
  tags: [palacio, memoria], source_notes: [...], y una historia de N
  escenas numeradas (N según la tabla del punto 2), cada escena con un
  lugar concreto, la idea y una imagen absurda; máximo 2 frases.

7. EJEMPLO MÍNIMO (nivel micro, 2 ideas)
-----------------------------------------
Ideas: 2 · Nivel: micro

---
title: Repaso espaciado SM-2
created: 2026-12-08T00:00:00.000Z
updated: 2026-12-08T00:00:00.000Z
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

El algoritmo SM-2 simplificado programa repasos según el rendimiento:
fallar inicia el intervalo y acertar lo multiplica. [[0007]]

## Ideas clave

- Fallar («Otra vez») reinicia el intervalo a 10 minutos. [[0007]]
- La facilidad se ajusta entre 1,3 y 3,0. [[0007]]

## Temas principales

### Intervalos

«Otra vez» corta el intervalo a 10 minutos; el resto de calificaciones
lo multiplican. [[0007]]

## Conexiones

La facilidad regula cuánto crece el intervalo tras cada acierto. [[0007]]

## Preguntas abiertas

- ¿Cómo se fijan los multiplicadores 1,2 / 2,5 / 3,2?

Nombre sugerido: Estudios/2026-12-08-cluster-repaso-espaciado.md

8. CHECKLIST FINAL
-------------------
Antes de entregarlo, verifica:
[ ] Un "# " título, idéntico al del frontmatter.
[ ] Cinco "##" en orden, sin duplicados.
[ ] Todos los bullets de "Ideas clave" son "- ", sin [ ].
[ ] Cada afirmación tiene su [[cita]].
[ ] Nada en la guía que no esté en las fuentes.
[ ] Frontmatter con las siete claves y notes_used completo.
[ ] El número de ideas coincide con el nivel declarado.

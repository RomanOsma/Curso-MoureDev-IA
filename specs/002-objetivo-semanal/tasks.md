# Tasks 002 — Objetivo semanal de estudio

Spec: `specs/002-objetivo-semanal/spec.md` (borrador tras la corrección post-grill-me; pendiente de re-aprobación) · Plan: `specs/002-objetivo-semanal/plan.md`

Orden: tests-primero por bloque (parseo → progreso → persistencia → interfaz → validación). T1 queda **reabierta** y ampliada: debe escribirse antes de T2 con todos los bordes nuevos.

- [x] **T1. Tests en rojo del parseo de entrada y de `isValidWeeklyGoal` (reabierta y ampliada).** RF-3, RF-4, RF-5, RF-14
  - Hecho cuando: existen tests para `parseWeeklyGoalInput` y `isValidWeeklyGoal` con los bordes completos: válidos con recorte/ceros (`' 300 '`, `'0300'`), frontera del entero seguro (`'9007199254740991'` válido; `'9007199254740993'`, 1 seguido de 21 ceros y 10²⁰⁸ como dígitos, inválidos), quitar (`''`, espacios, `'0'`, `'000'`, `'-0'`, `' -0 '`), error (`'-00'`, `'-0.0'`, `'0.0'`, `'300.0'`, `'300,5'`, `'1e2'`, `'+300'`, `'+0'`, `'0x10'`, `'300abc'`, tabulador interno, texto, no finitos, no-strings booleanos/objeto/array/números) e `isValidWeeklyGoal` directo (solo entero positivo seguro; `false` para null, 0, -5, 300.5, `'300'`, true, NaN, Infinity, `{}`); `node --test` falla solo por esas funciones/exports aún inexistentes.

- [x] **T2. Implementar `parseWeeklyGoalInput` e `isValidWeeklyGoal` (con guarda de entero seguro).** RF-3, RF-4, RF-5, RF-14
  - Hecho cuando: los tests de T1 pasan en verde y ninguna otra prueba se rompe (`node --test` completo).

- [x] **T3. Tests en rojo del cálculo del progreso y regresión de fechas locales.** RF-6, RF-7, RF-8, RF-9, RF-11, RF-12, RF-13
  - Hecho cuando: existen tests para `calculateWeeklyGoalProgress` (sin objetivo válido → `null`; acumulado lunes→hoy sin futuras —incluida la de mañana dentro de la misma semana— y sumando el mismo día; restantes; porcentaje exacto con `23/40` → 58 y `199/200` → percent 100 con `completed: false` y `barRatio: 0.995`; `1/1000` → 0 % con `barRatio: 0.001`; cumplido con acumulado real) más la regresión `addDays` sobre 2026-03-29 y 2026-10-25 (la sesión de las 00:30 ya está cubierta por el test existente de `formatLocalDate`); `node --test` falla solo por la función de progreso aún inexistente.

- [x] **T4. Implementar `calculateWeeklyGoalProgress` con porcentaje entero exacto.** RF-7, RF-8, RF-9, RF-11, RF-12, RF-13
  - Hecho cuando: los tests de T3 pasan en verde (`node --test` completo); reutiliza `minutesThisWeek` verificado por inspección (`grep` de la llamada en `app.js`, además del verde) y el porcentaje no usa la fórmula flotante `Math.round(ratio*100)` (ausencia verificable por `grep`), sino la comparación `resto*2 >= objetivo`.

- [x] **T5. Tests en rojo de persistencia del objetivo con almacenamiento falso.** RF-2, RF-14, RF-15, RF-16
  - Hecho cuando: existen tests de round-trip con la clave propia, clave ausente/lectura que lanza, corrupto tratado como sin objetivo según el valor ya interpretado (`'300.0'`/`'1e2'` crudos cargan como 300; `'1e999'`, cadena vacía cruda, `'300.5'`, texto, booleanos, objetos y JSON roto → `null`), caso corrupto→quitar, contrato de `saveWeeklyGoal` con inválido no nulo (no escribe y devuelve `false`) y con falso mínimo sin `removeItem` (devuelve `false` sin lanzar), escritura rechazada, y sesiones previas intactas; el rojo incluye las funciones `loadWeeklyGoal`/`saveWeeklyGoal` y sus exports aún inexistentes (las de parseo de T2 ya existen y no deben contar como causa del rojo).

- [x] **T6. Implementar `loadWeeklyGoal`/`saveWeeklyGoal` y las constantes de clave y máximo, con exportaciones.** RF-2, RF-3, RF-4, RF-14, RF-15, RF-16
  - Hecho cuando: los tests de T5 pasan en verde (`node --test` completo), guardar `null` borra la clave propia, un inválido no nulo no escribe nada, y la clave de sesiones (`diario-estudio-sesiones`) no cambia de valor en ningún test.

- [x] **T7. Añadir la sección «Objetivo semanal» al HTML (presencia en el DOM).** RF-1, RF-2, RF-5, RF-6, RF-7, RF-9
  - Hecho cuando: el DOM contiene la sección con `aria-labelledby` a su encabezado y todos los elementos/textos/IDs del plan §4.1 (campo, botón «Guardar objetivo», error RF-5 con `role="alert"`, invitación RF-6, elemento de texto de progreso —que T9 rellenará con el formato «Esta semana: …»—, barra con `role="progressbar"`, «¡Objetivo cumplido!» con `role="status"`), y `week-minutes-value` sigue siendo el único total semanal suelto. La visibilidad y el relleno cableados llegan en T9.

- [x] **T8. Definir los estilos nuevos (sin la comprobación plena a 375 px).** RF-6, RF-7, RF-8, RF-9
  - Hecho cuando: están definidos en `styles.css` la fila `.goal-controls` con `min-width: 0`, breakpoint ≤520 px y alturas táctiles ≥44 px, `#weekly-goal-input` con fuente de 16 px, foco visible `--biro` 3 px con offset para inputs y botón, `overflow-wrap` en el texto de progreso y colores de invitación/cumplido con contraste ≥4,5:1 declarados; la comprobación plena a 375 px se remite a T9/T10.

- [x] **T9. Cablear `initUI()`: estado, guardado con botón e Intro, render accesible y no interferencia con el error.** RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-9, RF-10, RF-14, RF-15, RF-16
  - Hecho cuando: al cargar el campo muestra el objetivo guardado o queda vacío; botón e Intro comparten la acción de guardar sin recargar ni mover el foco; el error conserva el texto, no altera el objetivo previo, lleva `aria-invalid` y se anuncia sin robar el foco, y `render()` no toca su elemento (guardar una sesión con error presente lo mantiene, comprobado manualmente); guardado válido/quitar aplica a la vista aunque no persista; la barra fija `aria-valuenow` exacto y `aria-valuetext` con contexto, y «¡Objetivo cumplido!» solo con `completed`; sin listeners de `blur`/`input` ni temporizadores. Añadir los nuevos `id` a la lista de cableado en `AGENTS.md`.

- [x] **T10. Validación final RF por RF (incluido el procedimiento DevTools de RF-15/RF-16).** RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-7, RF-8, RF-9, RF-10, RF-11, RF-12, RF-13, RF-14, RF-15, RF-16
  - Hecho cuando: `node --test` está en verde completo; `grep` en `app.js` sin patrones prohibidos (`toISOString()`, `new Date(` con literal `"AAAA-MM-DD"`, `86400000`) y con la llamada a `minutesThisWeek` presente; la demo manual del plan §6.5 se ha recorrido (árbol de accesibilidad, error+invitación coexistiendo a 375 px, guardar sesión con error presente, proporción exacta de la barra medida en DevTools, sesiones visibles con objetivo corrupto, procedimiento `Storage.prototype` que lanza para RF-15/RF-16 con restauración posterior, contraste ≥4,5:1 medido, consola sin errores); actualizar `MEMORY.md` con el estado de la tarea.

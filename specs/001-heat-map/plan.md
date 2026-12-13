# Plan 001 — Mapa de calor

## Archivos y responsabilidades

| Archivo | Responsabilidad | RF |
| --- | --- | --- |
| `app.js` | Funciones puras `buildHeatmap(sessions, today, weeks)` y `heatLevel(minutes)` + pintado del mapa en `render()` | RF-1…RF-6 |
| `index.html` | Sección «Mapa de calor» con el contenedor `#heatmap` y la leyenda | RF-1, RF-5 |
| `styles.css` | Clases `heatmap`, `heat-week`, `heat-day level-0…4`, `future`; scroll horizontal en móvil | RF-1, RF-4 |
| `tests/app.test.js` | Tests de `heatLevel` y `buildHeatmap` | RF-2, RF-3, RF-4, RF-6 |

## Funciones puras necesarias (con "hoy" como parámetro)

- `heatLevel(minutes)` → entero 0–4. Pseudocódigo: `≤0→0 · ≤30→1 · ≤60→2 · ≤90→3 · resto→4`.
- `buildHeatmap(sessions, today, weeks = 12)` → `{ weeks: [{ days: [{date, minutes, level, future} ×7] }], start, end }`.
  - `lastMonday = startOfWeekMonday(today)`; `firstMonday = addDays(lastMonday, -(weeks-1)*7)`.
  - Acumular minutos por fecha con un objeto (así RF-3 sale gratis); ignorar sesiones inválidas con `normalizeSessions`.
  - Cada celda futura (`date > today`) → `minutes: 0, level: 0, future: true` (RF-4).
- Reutilizar `startOfWeekMonday`, `addDays`, `normalizeSessions` ya existentes en `app.js` (skill `local-dates`).

## Cómo se pinta en la interfaz

`render()` ya se ejecuta al cargar y tras guardar una sesión: construye columnas `.heat-week` (divs flex en columna, 7 celdas lunes→domingo) dentro de `#heatmap`, con `title="AAAA-MM-DD — N min"` por celda (RF-5). La leyenda «Menos/Más» es HTML estático.

## Decisiones justificadas

- **12 semanas fijas.** Alternativa: selector de rango (4/12/26). Descartado: alcance cerrado en la spec; 12 semanas caben en móvil con scroll horizontal.
- **Niveles por minutos absolutos (30/60/90).** Alternativa: normalizar por el día máximo del periodo. Descartado: un día de 120 min debe verse siempre «al máximo», no depender de los demás días.
- **Tooltip con `title` nativo.** Alternativa: tooltip propio en JS. Descartado: suficiente para HU-2 y cero complejidad.

## Estrategia de tests (`node --test`)

1. `heatLevel`: fronteras 0, 1, 30, 31, 60, 61, 90, 91.
2. `buildHeatmap`: estructura 12×7; suma de varias sesiones el mismo día (RF-3); celdas futuras con level 0 (RF-4, caso "hoy es lunes"); sin sesiones → todo nivel 0 sin lanzar (RF-6).
3. Interfaz (RF-1/RF-5): verificación manual / Chrome DevTools, incluida vista móvil 375 px.

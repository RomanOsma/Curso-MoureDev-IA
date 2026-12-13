# Tasks 001 — Mapa de calor

- [x] **T1. Lógica pura del mapa: `heatLevel` y `buildHeatmap` con tests primero.** RF-2, RF-3, RF-4, RF-6
  - Hecho cuando: `node --test` en verde con tests de fronteras de nivel, suma del mismo día y celdas futuras.
- [x] **T2. Pintar el mapa en la interfaz al cargar y al guardar sesiones, con tooltip de fecha/minutos.** RF-1, RF-5
  - Hecho cuando: al registrar una sesión aparece su celda iluminada y el `title` muestra «AAAA-MM-DD — N min».
- [x] **T3. Estilos del mapa (columnas semana, niveles 0–4, futuras atenuadas) y revisión móvil.** RF-1, RF-4
  - Hecho cuando: en 375 px el mapa no rompe el diseño (scroll horizontal del contenedor) y la leyenda Menos/Más es visible.
- [ ] **T4. Validación RF por RF.** RF-1…RF-6
  - Hecho cuando: `/sdd-validate 001-heat-map` (o @reviewer) confirma cada RF con su test o verificación en Chrome DevTools.

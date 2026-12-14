# MEMORY.md — Diario de Estudio

Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual

- v1 funcionando: registrar sesiones (fecha, tema, minutos), racha actual, mejor racha, total de minutos de la semana, días estudiados este mes, objetivo semanal con progreso (spec 002, implementada y validada), mapa de calor (spec 001) y lista de sesiones.
- Datos en localStorage, clave `diario-estudio-sesiones`.
- Tests de lógica pura con `node --test` en `tests/`.
- Harness completo del curso: AGENTS.md, esta memoria, `docs/constitution.md`, skills `sdd` y `local-dates`, comandos `/sdd-*` y `/feature`, agentes coordinator/planner/implementer/reviewer, y MCPs declarados en `opencode.json` (`mcp.servers` V2): Chrome DevTools local, y remotos Context7, GitHub, Figma y Supabase (Context7 ya conecta; GitHub va por PAT vía `{env:GITHUB_PERSONAL_ACCESS_TOKEN}` porque su auth no soporta DCR; Figma/Supabase pendientes de OAuth vía `/mcps` si OpenCode los pide). Starter pack de terceros vía skills.sh instalado en `.agents/skills/` (con `skills-lock.json`): `frontend-design` (Anthropic), `find-skills` y `web-design-guidelines` (Vercel), `grill-me` (Matt Pocock) y `systematic-debugging` (obra).

## Decisiones (y por qué)

- Sin backend ni dependencias: cualquiera debe poder abrirlo con doble clic (file://), sin servidor ni módulos ES.
- Fecha editable en el formulario: permite registrar días pasados y ver la racha crecer.
- Lógica en funciones puras que reciben "hoy" (`calculateStreak(sessions, today)`, etc.): testeable con `node --test` sin instalar nada.
- `app.js` es un script clásico que además exporta con `module.exports` si existe: así el mismo archivo sirve en el navegador y en Node.
- Fechas siempre locales (`formatLocalDate`/`parseLocalDate` con getters locales y `setDate`): nunca `toISOString()` ni `new Date("AAAA-MM-DD")` (UTC desplaza el día).
- Primera versión de este repo de reproducción se hizo con React/Vite; se descartó al contrastarla con los apuntes oficiales (Días 1–3), que mandan HTML/CSS/JS puro.
- Sección `## Memoria` en `AGENTS.md` (Apuntes Día 1, p. 17): leer este archivo al empezar y actualizarlo al terminar cada tarea, porque la memoria entre sesiones no existe si no se escribe. Si una decisión se vuelve regla permanente, proponer moverla a `AGENTS.md`.
- Mejor racha calculada siempre desde las sesiones (`calculateBestStreak`): días únicos ≤ hoy (futuras fuera), sin campo persistido nuevo, porque la fuente de verdad sigue siendo el array de sesiones y así no hay nada que migrar.
- Diseño con la skill `frontend-design`: concepto «cuaderno de registro» (hoja fría con margen, tinta azul de bolígrafo, serif del sistema para titulares y números, subrayado de rotulador solo en la racha como único gesto llamativo), sin fuentes web ni dependencias para que siga funcionando en `file://`.
- Objetivo semanal (spec 002) con clave propia `diario-estudio-objetivo-semanal` separada de las sesiones: válido solo el entero positivo seguro, progreso derivado con redondeo exacto, porque que el objetivo se corrompa o no persista nunca debe tocar el historial guardado.
- Verificación estándar tras cada cambio (Apuntes Día 2): `node --test` en verde y, para la interfaz, MCP de Chrome DevTools —abrir `index.html`, probar la funcionalidad, revisar la consola y comprobar la vista móvil a 375 px.
- Días estudiados este mes derivados siempre de las sesiones (`studyDaysThisMonth`): corte por prefijo local `AAAA-MM` sobre los días únicos ≤ hoy, sin campo nuevo, por la misma razón (una sola fuente de verdad).
- Correcciones QA de la spec 001 aplicadas alineando la spec con el comportamiento validado (ventana de 12 semanas completas, futuras a nivel 0 con tooltip 0, decimales por intervalos, NFR móvil medible) y pulidos de accesibilidad de las revisiones (skip link, resumen accesible del mapa, foco al primer campo inválido, etiqueta singular de la racha, limpieza del progreso oculto).
- Constitución aprobada tal cual (propuesta desde AGENTS.md/MEMORY.md/código, sin cambios en el archivo): los 6 principios de `docs/constitution.md` rigen spec, plan y tareas.

## Aprendizajes y errores a evitar

- La racha se calcula sobre días únicos (varias sesiones el mismo día = 1 día) y las fechas futuras no suman; el conteo del mes filtra por prefijo local `AAAA-MM` tras `uniqueStudyDays`, así las futuras del mismo mes quedan fuera.
- Si hoy no hay sesión pero ayer sí, la racha sigue viva hasta que termina el día; esa misma seguidilla también puede ser la mejor racha.
- Validación T4 de la spec 001 aprobada: mapa de calor verificado con `node --test` y Chrome DevTools (12×7 lunes→domingo, niveles, tooltip, futuras a nivel 0, móvil 375 px sin desborde ni errores de consola).
- En Windows, los `.md` creados con `Set-Content -Encoding UTF8` (PowerShell 5.1) llevan BOM UTF-8 y el frontmatter `---` dejaba de reconocerse (los comandos `/feature`, `/sdd-*` no aparecían): guardar siempre UTF-8 **sin BOM**.

## Próximos pasos

- (vacío por ahora)

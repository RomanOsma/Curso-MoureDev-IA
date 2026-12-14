# AGENTS.md — Diario de Estudio

Web estática para registrar sesiones de estudio y ver la racha 🔥. Proyecto didáctico: código que debe entender quien empieza a programar.

## Antes de tocar código

- Lee `docs/constitution.md` (6 principios) y la spec activa en `specs/NNN-*/` (y `MEMORY.md`, ver sección Memoria).
- Estado SDD: `001-heat-map` (T1–T4 ✅) y `002-objetivo-semanal` están implementadas y validadas. No las reimplementes.

## Comandos (verificados en este repo)

- Todos los tests: `node --test`
- Un archivo: `node --test tests/app.test.js`
- Un test: `node --test --test-name-pattern="racha: hoy" tests/app.test.js`
- Abrir la app: doble clic en `index.html`. No hay `package.json`, lint, typecheck, CI ni build: no inventes comandos npm.

## Cableado no obvio

- `app.js` es un único script clásico al final de `index.html` (sin `type="module"`, para que funcione en `file://`) que además hace `module.exports` si existe `module`: el mismo archivo sirve en navegador y en `node --test`. No lo pases a módulos ES.
- La lógica (fechas, racha, estadísticas, mapa) son funciones puras que reciben `today` como texto `"AAAA-MM-DD"`, sin DOM ni `localStorage`; la UI está aislada en `initUI()`. Si añades lógica, sigue ese patrón y añade su test.
- Los `id` de `index.html` y los `getElementById` de `initUI()` deben coincidir (`session-form`, `date-input`, `topic-input`, `minutes-input`, `form-error`, `sessions-list`, `empty-state`, `streak-value`, `best-streak-value`, `week-minutes-value`, `month-days-value`, `heatmap`, `weekly-goal-input`, `save-weekly-goal`, `weekly-goal-error`, `weekly-goal-hint`, `weekly-goal-progress`, `weekly-goal-progress-text`, `weekly-goal-bar`, `weekly-goal-bar-fill`, `weekly-goal-completed`). Renombrar uno rompe la UI en silencio.

## Trampas

- **Fechas siempre locales.** Nunca `toISOString()` ni `new Date("AAAA-MM-DD")` (UTC desplaza el día) ni milisegundos para sumar días. Reutiliza `formatLocalDate`/`parseLocalDate`/`addDays` de `app.js` (skill `local-dates`).
- **Racha:** días únicos con sesión (varias el mismo día = 1), terminan hoy; si hoy no hay pero ayer sí, sigue viva; las futuras no suman. La mejor racha (`calculateBestStreak`) es la seguidilla más larga de esos días (la que termina ayer también cuenta), calculada siempre: no se guarda ningún campo nuevo.
- **Datos:** `localStorage`, clave `diario-estudio-sesiones`, array de `{date:"AAAA-MM-DD", topic, minutes}`. `normalizeSessions` descarta lo inválido; cambiar la forma sin compatibilidad borra el historial del usuario. Para empezar de cero: DevTools → Application → Local Storage → borrar esa clave.
- Interfaz y documentación en español; identificadores de código en inglés.

## Memoria

- Al empezar, lee `MEMORY.md` para conocer el estado del proyecto y las decisiones tomadas.
- Al terminar una tarea, actualízalo: estado actual, decisiones importantes (con su porqué) y errores a evitar.
- Mantenlo breve (máximo ~50 líneas): resume o elimina lo que ya no aporte.
- Si algo se convierte en una regla permanente, propón moverlo a `AGENTS.md` en lugar de dejarlo en la memoria.
- No guardes nunca datos sensibles (claves, tokens, datos personales).

## SDD y harness (rutas exactas del curso)

- Una tarea cada vez, tests primero y en rojo, luego código, `node --test` en verde, marcar la tarea y parar (`/sdd-implement`). Spec/plan/tasks y clarificación van con el agente `plan`; implementación y validación con `build` (comandos `/sdd-*` en `.opencode/commands/`).
- Skills: `.agents/skills/sdd` (flujo y plantillas) y `.agents/skills/local-dates` (fechas); cárgalas cuando la tarea encaje con su `description`.
- Agentes en `.opencode/agents/` (plural): `coordinator` (primary) delega en los subagentes `planner`, `implementer` y `reviewer`; pásales el contexto completo en cada llamada, no ven esta conversación.
- MCPs en `opencode.json` (`mcp.servers`, formato V2): Chrome DevTools local activo y remotos `context7`, `github`, `figma` y `supabase`. GitHub no soporta OAuth por DCR de OpenCode: usa PAT vía cabecera `Authorization: Bearer {env:GITHUB_PERSONAL_ACCESS_TOKEN}`; el resto se firma con `/mcps` si piden OAuth. Sin claves API en el archivo: siempre variables de entorno (`{env:...}`).
- `docs/apuntes-oficiales/*.pdf` está en `.gitignore` (solo existe en esta máquina); no lo des por presente en un clon.

## Límites y verificación

- ✅ Siempre: reglas de fechas/racha, textos en español, móvil 375 px sin romper (el mapa hace scroll horizontal), actualizar `MEMORY.md` al terminar cada tarea.
- ⚠️ Pregunta antes: crear archivos nuevos o cambiar el formato de los datos guardados.
- 🚫 Nunca: dependencias, frameworks, build ni secretos en archivos versionados.
- Tests automáticos de lógica: `node --test` en verde antes de dar un cambio por terminado.
- Interfaz: después de cada cambio, verifica con el MCP de Chrome DevTools: abre `index.html`, prueba la funcionalidad, revisa la consola y comprueba la vista móvil (375 px).

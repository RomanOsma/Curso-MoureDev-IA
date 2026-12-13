# El nuevo programador — reproducción local del curso

Reproducción en local del curso **«El nuevo programador: Aprende a programar con IA desde cero en 2026»** de MoureDev ([video](https://www.youtube.com/watch?v=wbQWrrW_RI0), 2:37:29), siguiendo los **Apuntes oficiales Días 1–3** de The Big School.

> ⚠️ Nota de fidelidad: una primera versión de este repo se montó con React/Vite. Al contrastarla con los apuntes oficiales se descartó: el curso construye el Diario de Estudio en **HTML/CSS/JS puro, sin frameworks ni build**, y todo el harness (AGENTS.md, skills, comandos SDD, agentes, MCP) sigue los nombres y estructura de los PDFs. Los PDFs descargados viven en `docs/apuntes-oficiales/` (en `.gitignore`, solo locales).

## La app: Diario de Estudio

Web para registrar sesiones de estudio (fecha, tema, minutos) y ver la racha 🔥, la mejor racha, los minutos de la semana, los días de este mes y un mapa de calor tipo GitHub (spec 001). Los datos se guardan en `localStorage` (clave `diario-estudio-sesiones`).

**Para abrirla:** doble clic en `index.html`. Sin servidor, sin instalación.

**Tests (lógica pura):**

```powershell
node --test
```

## Mapa del curso → este repo

| Capa | Minuto | Dónde está aquí |
| --- | --- | --- |
| 1 · Fundamentos de IA | 13:33 | `docs/capa-1-fundamentos-ia.md` |
| 2 · Harness engineering | 23:03 | `AGENTS.md` (plantilla oficial, 30–40 líneas), `MEMORY.md`, `docs/capa-2-harness-engineering.md`. App en `index.html` + `styles.css` + `app.js` |
| 3 · Harness avanzado | 1:07:02 | Comandos en `.opencode/commands/` (`/feature`, `/sdd-*`), skills en `.agents/skills/` (`sdd`, `local-dates`), MCPs en `opencode.json` (Chrome DevTools + Context7). Ver `docs/capa-3-harness-avanzado.md` |
| 4 · SDD | 1:43:26 | `docs/constitution.md` (6 principios oficiales) + `specs/001-heat-map/` (`spec.md`, `plan.md`, `tasks.md`). Ver `docs/capa-4-sdd.md` |
| 5 · Multiagentes | 2:11:55 | `.opencode/agents/`: `coordinator` (primary) + `planner`, `implementer`, `reviewer` (subagentes). Ver `docs/capa-5-multiagentes.md` |

## Estructura

```text
el-nuevo-programador/
├── index.html            # estructura (script clásico, sin type="module")
├── styles.css            # estilos, responsive
├── app.js                # lógica pura (fechas, racha, mapa) + UI + persistencia
├── tests/app.test.js     # node --test (22 tests de lógica)
├── AGENTS.md, MEMORY.md  # reglas y memoria del proyecto
├── docs/
│   ├── constitution.md
│   ├── capa-1..5-*.md    # apuntes de cada capa, alineados con los PDFs oficiales
│   └── apuntes-oficiales/*.pdf   # PDFs Día 1–3 (locales, ignorados por git)
├── specs/001-heat-map/   # spec.md, plan.md, tasks.md (SDD)
├── .agents/skills/       # sdd/, local-dates/
├── .opencode/
│   ├── commands/         # feature.md, sdd-*.md
│   └── agents/           # coordinator.md, planner.md, implementer.md, reviewer.md
└── opencode.json         # MCP: chrome-devtools (+ context7 desactivado, ver abajo)
```

## Cómo seguir el curso aquí dentro

1. Abre esta carpeta en OpenCode (la app de escritorio detecta `AGENTS.md`, `.opencode/` y `.agents/`).
2. Verifica la app: abre `index.html`, registra una sesión de hoy y comprueba la racha 🔥. Tests: `node --test`.
3. Practica los comandos: `/feature <idea pequeña>` (modo plan) y el flujo SDD `/sdd-spec 002-…`, `/sdd-clarify`, `/sdd-plan`, `/sdd-tasks`, `/sdd-implement`, `/sdd-validate`, `/sdd-status`.
4. Prueba el equipo multiagente: selecciona el agente `coordinator` y pídele una feature completa (ejemplo del Día 3: «objetivo semanal de estudio»).
5. MCP Chrome DevTools: está declarado y activo en `opencode.json` (usa `npx` la primera vez que OpenCode lo arranque; con `/mcps` puedes verlo/activarlo).

### Context7 (MCP opcional)

Context7 trae documentación actualizada de librerías. En `opencode.json` está **desactivado** con el marcador `<TU APIKEY DE CONTEXT7>` (como en el ejemplo oficial). Para usarlo: pon tu clave real en `headers.CONTEXT7_API_KEY`, cambia `"enabled"` a `true` y reinicia OpenCode.

## Verificación del montaje

- `node --check app.js` ✅ · `node --test` → **22 tests, 0 fallos** ✅
- `git` inicializado en la carpeta (útil para el `reviewer` multiagente, que usa `git diff`).

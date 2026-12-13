# Capa 4 · Spec-Driven Development (SDD) (min 1:43:26) — según Apuntes Día 2

Desarrollar definiendo primero qué debe hacer el sistema (requisitos, límites y criterios de aceptación) y usando esa especificación para guiar y comprobar la implementación.

## Taxonomía SDD (min 1:46:05)

- **Spec-first**: la spec es el punto de partida; generado el código, se edita directamente y la spec muere.
- **Spec-anchored**: la spec se mantiene viva y guía la evolución. Recomendada para empezar — es la de este repo.
- **Spec-as-source**: solo se edita la spec; el código se genera desde ella y no se toca a mano.

## EARS (Easy Approach to Requirements Syntax)

Plantillas fijas para requisitos no ambiguos y verificables (casi tests directos):
`CUANDO <evento>, EL SISTEMA <respuesta>` · `SI <condición>, ENTONCES EL SISTEMA <respuesta>` · `MIENTRAS <estado>, EL SISTEMA <respuesta>` · `EL SISTEMA <comportamiento permanente>`.

## Estructura SDD (en este repo)

```text
├── AGENTS.md, MEMORY.md
├── docs/
│   └── constitution.md
├── specs/
│   └── 001-heat-map/
│       ├── spec.md
│       ├── plan.md
│       └── tasks.md
├── tests/          (node --test, sin instalar nada)
└── index.html, styles.css, app.js
```

## SDD paso a paso (min 1:48:23)

| Paso | Artefacto | En este repo |
| --- | --- | --- |
| 1. Constitución (una sola vez) | `docs/constitution.md` | ✅ Los 6 principios oficiales del Día 2 |
| 2. Especificación | `specs/NNN-*/spec.md` | ✅ `001-heat-map`: HU, RF en EARS, casos límite, fuera de alcance |
| 3. Clarificación | revisión QA de la spec | ✅ Comando `/sdd-clarify` (detecta, no resuelve) |
| 4. Planificación | `plan.md` | ✅ Archivos, funciones puras con «hoy», decisiones vs. alternativas, tests |
| 5. Tareas | `tasks.md` | ✅ T1–T3 hechas, T4 validación pendiente de ejecutar contigo |
| 6. Implementación | código, tests primero | ✅ Mapa de calor en `app.js` + `tests/app.test.js` |
| 7. Validación | RF por RF | ⏳ Con `/sdd-validate 001-heat-map` |
| Loop al paso 2 | mantenimiento | `/sdd-change` |

## Automatización (Día 2, p. 15)

Skill `sdd` (`.agents/skills/sdd/SKILL.md`) + comandos `/sdd-constitution`, `/sdd-spec`, `/sdd-clarify`, `/sdd-plan`, `/sdd-tasks`, `/sdd-implement`, `/sdd-validate`, `/sdd-change`, `/sdd-status` (`.opencode/commands/`).

Reglas de oro de la skill: nunca pasar de fase sin aprobación explícita · la spec manda · un cambio se hace primero en la spec · al terminar cada fase, actualizar `MEMORY.md` · una tarea por implementación, con `node --test` en verde.

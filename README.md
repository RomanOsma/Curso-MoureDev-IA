# Curso-MoureDev-IA — «El nuevo programador», completado ✅

Reproducción local y **completada** del curso **«El nuevo programador: Aprende a programar con IA desde cero en 2026»** de MoureDev ([video](https://www.youtube.com/watch?v=wbQWrrW_RI0), 2:37:29).

Aquí dentro está todo el proceso hecho en local: la aplicación **Diario de Estudio** construida con un agente de IA, el arnés de trabajo (`AGENTS.md`, memoria, skills, comandos y MCP), el flujo **SDD** con dos especificaciones implementadas y validadas, y el equipo **multiagente** que planifica, programa y revisa.

> 📘 **Empieza por la guía:** [`docs/guia-reproduccion-curso.pdf`](docs/guia-reproduccion-curso.pdf) (41 páginas) reproduce el curso entero paso a paso para alguien que parte de cero: instalación gratis con OpenCode, construcción de la app, harness, SDD, multiagentes, errores típicos y checklist final — con el **código completo en anexos**. Fuente editable: [`docs/guia-reproduccion-curso.html`](docs/guia-reproduccion-curso.html).

> ⚠️ **Sobre los PDF oficiales del curso:** los apuntes de los Días 1–3 son material de su autor (The Big School) y **no están en este repositorio por derechos de autor**. Existen solo en local (`docs/apuntes-oficiales/`, ignorados por git) y no se distribuyen aquí. La guía PDF enlazada arriba es un documento independiente: usa el código y los apuntes propios de este proyecto, sin reproducir el texto de los PDF oficiales.

> Nota de fidelidad: una primera versión de este repo se montó con React/Vite. Al contrastarla con los apuntes oficiales se descartó: el curso construye el Diario de Estudio en **HTML/CSS/JS puro, sin frameworks ni build**, y todo el harness sigue los nombres y la estructura del curso.

## La app: Diario de Estudio (estado final)

Web para registrar sesiones de estudio (fecha, tema, minutos) y ver de un vistazo tu constancia:

- 🔥 Racha actual y **mejor racha** de días seguidos.
- Minutos de la semana en curso y días estudiados este mes.
- **Mapa de calor** de las últimas 12 semanas (spec 001): cuanto más intenso el color, más minutos ese día.
- **Objetivo semanal** con progreso (spec 002): «Esta semana: 120 de 300 min · faltan 180 min · 40 %», con mensaje de cumplimiento al alcanzarlo. El objetivo se guarda en su propia clave, separada de las sesiones: que el objetivo se corrompa nunca puede tocar tu historial.
- Los datos se guardan en el navegador (`localStorage`, clave de sesiones `diario-estudio-sesiones` y clave propia para el objetivo). Nada sale de tu máquina.

![Diario de Estudio con datos de ejemplo](docs/captura-diario.png)

*La aplicación con datos de ejemplo (captura generada en local solo para esta portada; en tu navegador, tus datos son solo tuyos y viven en `localStorage`).*

**Para abrirla:** doble clic en `index.html`. Sin servidor, sin instalación, sin módulos ES: funciona en `file://`.

**Tests (lógica pura, sin instalar nada):**

```powershell
node --test
```

## Mapa del curso → este repo

| Capa | Minuto | Dónde está aquí |
| --- | --- | --- |
| 1 · Fundamentos de IA | 13:33 | `docs/capa-1-fundamentos-ia.md` |
| 2 · Harness engineering | 23:03 | `AGENTS.md`, `MEMORY.md`, `docs/capa-2-harness-engineering.md`. App en `index.html` + `styles.css` + `app.js` |
| 3 · Harness avanzado | 1:07:02 | Comandos en `.opencode/commands/` (`/feature`, `/sdd-*`), skills en `.agents/skills/` (`sdd`, `local-dates`), MCPs en `opencode.json`. Ver `docs/capa-3-harness-avanzado.md` |
| 4 · SDD | 1:43:26 | `docs/constitution.md` (6 principios) + `specs/001-heat-map/` y `specs/002-objetivo-semanal/` (spec, plan, tasks). Ver `docs/capa-4-sdd.md` |
| 5 · Multiagentes | 2:11:55 | `.opencode/agents/`: `coordinator` (primary) + `planner`, `implementer`, `reviewer` (subagentes). Ver `docs/capa-5-multiagentes.md` |

## El harness de este proyecto

- **Reglas:** `AGENTS.md` dice cómo trabajar aquí (leer la constitución, la spec activa y `MEMORY.md`; fechas siempre locales; límites ✅/⚠️/🚫; verificación con tests + navegador).
- **Memoria:** `MEMORY.md` guarda estado, decisiones y porqués, errores a evitar y próximos pasos. Se lee al empezar y se actualiza al terminar cada tarea.
- **Multiagente:** `coordinator` habla contigo y reparte el trabajo entre `planner` (spec/plan/tareas), `implementer` (una tarea cada vez, tests primero) y `reviewer` (revisa sin tocar código). Ojo: los subagentes no ven tu conversación; hay que pasarles el contexto completo en cada llamada.
- **Comandos propios:** `/feature <idea>` para planificar rápido, y la familia `/sdd-*` (spec, clarify, plan, tasks, implement, validate, status, change, constitution) para el flujo guiado paso a paso.
- **Skills:** `sdd` (el flujo completo con plantillas) y `local-dates` (fechas en hora local, nada de UTC), más el starter pack de terceros vía skills.sh, con su procedencia en `skills-lock.json`.
- **MCP en `opencode.json`:** modelo gratuito por defecto (`opencode/big-pickle`) y servidores `chrome-devtools` (local, para probar la web y la vista móvil), `context7`, `github`, `figma` y `supabase` (remotos). GitHub usa tu token por variable de entorno (`{env:GITHUB_PERSONAL_ACCESS_TOKEN}`), nunca escrita en el archivo; Figma y Supabase se conectan la primera vez con `/mcps`.

## Estructura

```text
Curso-MoureDev-IA/
├── index.html            # estructura (script clásico, sin type="module")
├── styles.css            # estilos, responsive
├── app.js                # lógica pura (fechas, racha, mapa, objetivo) + UI + persistencia
├── tests/app.test.js     # node --test (41 tests de lógica, todos en verde)
├── AGENTS.md, MEMORY.md  # reglas y memoria del proyecto
├── docs/
│   ├── guia-reproduccion-curso.pdf   # GUÍA del curso completo (empieza aquí)
│   ├── guia-reproduccion-curso.html  # fuente editable de la guía
│   ├── captura-diario.png            # captura de la app para esta portada
│   ├── constitution.md               # los 6 principios
│   └── capa-1..5-*.md                # apuntes propios de cada capa
│   # (los PDF oficiales Día 1–3 NO están en el repo: solo locales, por derechos de autor)
├── specs/
│   ├── 001-heat-map/          # mapa de calor (spec, plan, tasks) — implementada
│   └── 002-objetivo-semanal/  # objetivo semanal (spec, plan, tasks) — implementada
├── .agents/skills/       # sdd/, local-dates/ y starter pack de terceros
├── .opencode/
│   ├── commands/         # feature.md, sdd-*.md
│   └── agents/           # coordinator.md, planner.md, implementer.md, reviewer.md
├── opencode.json         # modelo gratis por defecto + MCP del proyecto
├── .gitattributes        # saltos de línea LF siempre (al clonar)
├── .editorconfig         # UTF-8 sin BOM en cualquier editor
└── LICENSE               # MIT para el código y los textos propios
```

## Cómo reproducir el curso en local

1. **Lee la guía:** [`docs/guia-reproduccion-curso.pdf`](docs/guia-reproduccion-curso.pdf) (Capítulo 0: instalación de Node, Git, VS Code y OpenCode gratis con el truco del permiso de npm y la terminal nueva).
2. Sigue los capítulos en orden: fundamentos → crear la app con un prompt estructurado (Rol/Contexto/Tarea/Restricciones) → arnés (`AGENTS.md` + `MEMORY.md`) → comandos, skills y MCP → SDD con las specs 001 y 002 → multiagentes.
3. **Verifica la app:** abre `index.html`, registra sesiones de hoy/ayer/anteayer y comprueba que la racha muestra 3 🔥. Tests: `node --test`.
4. Practica el flujo: `/feature <idea pequeña>` (modo plan), `/sdd-spec` → `/sdd-clarify` → `/sdd-plan` → `/sdd-tasks` → `/sdd-implement` → `/sdd-validate`, y el equipo multiagente con `coordinator` («quiero añadir un objetivo semanal… sigue el flujo SDD completo»).

## Verificación del montaje

- `node --check app.js` ✅ · `node --test` → **41 tests, 0 fallos** ✅
- Specs 001 y 002 implementadas y validadas (tests en verde + revisión con Chrome DevTools, incluida la vista móvil 375 px).
- `git` inicializado en la carpeta (útil para el `reviewer` multiagente, que usa `git diff`).

## Notas

- Licencia **MIT** para el código y los textos propios de este repositorio (ver [`LICENSE`](LICENSE)). Las skills de terceros conservan sus licencias (procedencia y commit exacto en `skills-lock.json`).
- Los apuntes oficiales del curso (Días 1–3, The Big School) **no** se incluyen por derechos de autor; esta portada y la guía enlazada se han escrito sin reproducirlos.

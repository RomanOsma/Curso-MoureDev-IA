# Capa 3 · Harness engineering avanzado (min 1:07:02) — según Apuntes Día 2

## Comandos personalizados (min 1:07:51)

Un *custom command* es un prompt reutilizable que ejecutas con `/<nombre>`; nunca se ejecuta por iniciativa del agente. Se crea como un Markdown en `.opencode/commands/` con `description`, `agent` (plan/build…), `$ARGUMENTS` y `$1`, `$2` para parámetros posicionales. Tras crearlos, reinicia OpenCode.

En este repo (`.opencode/commands/`):

| Comando | Fase SDD | Agente |
| --- | --- | --- |
| `/feature <idea>` | Planifica una funcionalidad sin tocar código (prompt del Día 2) | plan |
| `/sdd-constitution` | Constitución | plan |
| `/sdd-spec <NNN-nombre> <idea>` | Especificación (entrevista de máx. 5 preguntas) | plan |
| `/sdd-clarify <spec>` | Clarificación estilo QA | plan |
| `/sdd-plan <spec>` | Planificación | plan |
| `/sdd-tasks <spec>` | Tareas | plan |
| `/sdd-implement <spec> <Tn>` | Implementación de UNA tarea, tests primero | build |
| `/sdd-validate <spec>` | Validación RF por RF | build |
| `/sdd-change <spec> <requisito>` | Mantenimiento (primero la spec) | plan |
| `/sdd-status <spec>` | Estado: fase actual y siguiente paso | plan |

## Agent Skills (min 1:16:57)

Una *skill* es un conjunto de instrucciones reutilizables que el agente carga cuando las necesita (puede hacerlo por iniciativa propia, a diferencia de los comandos). Se crea en `.opencode/skills/<nombre>/SKILL.md` (o `.agents/skills/…` como aquí) con frontmatter `name` + `description`, y se listan con `/skills`.

Skills de este repo (`.agents/skills/`):
- **`sdd`**: flujo Constitución → Spec → Clarificación → Plan → Tareas → Implementación → Validación → Cambio, con plantilla de spec, EARS y formato de tareas.
- **`local-dates`**: reglas de fechas locales del Diario (nada de `toISOString()` ni `new Date("AAAA-MM-DD")`) y checklist de revisión.

Skills de terceros vía skills.sh (apuntes): `npx skills add vercel-labs/agent-skills`, y por skill, p. ej. `npx skills add https://github.com/anthropics/skills --skill frontend-design`. Starter pack citado: find-skills, grill-me, frontend-design, web-design-guidelines, systematic-debugging. **No instaladas aquí**: requieren red y quedan fuera del espíritu «sin dependencias» del proyecto; se documentan para cuando quieras probarlas.

## MCP — Model Context Protocol (min 1:33:06)

Protocolo abierto para conectar al agente con herramientas y datos externos (servidores MCP), reutilizable entre IDEs. Se configuran en `opencode.json` y se listan con `/mcps`.

MCPs esenciales del Día 2: Chrome DevTools (Google), Context7 (Upstash), GitHub, Figma, Supabase.

En este repo (`opencode.json`), siguiendo el ejemplo oficial:
- **`chrome-devtools`** (local): `npx -y chrome-devtools-mcp@latest --no-usage-statistics`. Permite abrir la web, probarla, leer la consola y hacer capturas (también móvil 375 px). Es la verificación de interfaz que recomienda el Día 2.
- **`context7`** (remoto, `https://mcp.context7.com/mcp`): documentación actualizada de librerías. En el ejemplo oficial lleva tu API key en `headers.CONTEXT7_API_KEY`; aquí queda **`enabled: false` con marcador `<TU APIKEY DE CONTEXT7>`** para que no intente autenticar con una clave falsa. Pon tu clave real, cambia `enabled` a `true` y reinicia OpenCode para usarlo.

> Prompt de prueba oficial con Chrome DevTools (Día 2): «Usa Chrome DevTools para probar el Diario de Estudio: abre index.html en Chrome, registra sesiones hoy/ayer/anteayer, comprueba que la racha muestra 3 y la mejor racha es correcta, revisa la consola y haz una captura móvil a 375 px».

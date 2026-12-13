# Capa 2 · Harness engineering (min 23:03) — según Apuntes Día 1

El «harness» (arnés) es el sistema que rodea al modelo y le permite actuar como agente: gestiona contexto, herramientas y ejecución. Los «guardarraíles» son las reglas y controles (permisos, aprobaciones, comprobaciones) que limitan sus acciones y validan resultados.

## Agentes (min 23:26)

Un agente encadena decisiones y acciones sobre un objetivo: planifica, consulta información, usa herramientas, modifica archivos, ejecuta código y comprueba resultados, bajo tu supervisión.

| Chat | Agente |
| --- | --- |
| Pregunta → respuesta, sin acceso al sistema, un turno, copy-paste | Bucle autónomo, lee/escribe archivos, ejecuta y verifica, itera |

## OpenCode: instalación, comandos y configuración (min 25:10)

- Agente de código abierto (terminal, escritorio o IDE), agnóstico al modelo. Web: https://opencode.ai — Descarga: https://opencode.ai/es/download
- Se inicia con `opencode` (o `opencode web` para la interfaz local).
- Comandos clave: `/help`, `/connect` (proveedores), `/models`, `/init` (genera `AGENTS.md` analizando el proyecto), `/agents` o `TAB`/`Shift+TAB` (Build ↔ Plan), `/status`, `/new`, `/session`, `/compact`, `/undo`, `/redo`, `/diff`, `Ctrl+P`, `Ctrl+T`, `@` (referencia archivos/skills), `!` (modo shell).
- En este repo, la configuración vive en `opencode.json` y en `.opencode/`.

## La app de ejemplo: Diario de Estudio (min 37:28)

Creada en el curso con un prompt con estructura Rol / Contexto / Tarea / Restricciones / Formato (ver Apuntes Día 1, p. 14, donde está el prompt completo):
- Formulario: fecha (hoy por defecto, editable), tema (obligatorio), minutos (> 0, obligatorio).
- Racha actual en grande con 🔥; lista de sesiones de la más reciente a la más antigua.
- localStorage para que no se pierdan al recargar.
- Restricciones originales: HTML/CSS/JS sin frameworks ni librerías, solo `index.html`, `styles.css` y `app.js`, funcionando con doble clic, textos en español.
- Evolución posterior en los apuntes: mejor racha (plan del Día 1), total de minutos de la semana (ejemplo `/feature` del Día 2) y mapa de calor (spec 001 del Día 2). Todo ello está implementado aquí.

## Ingeniería de contexto (min 45:20)

Seleccionar, organizar y actualizar la información que ve el agente (instrucciones, conversación, archivos, documentación, resultados) para que reciba lo relevante en cada momento. Si el agente «alucina», casi siempre falta contexto.

## AGENTS.md, reglas y memoria (min 48:38)

- `AGENTS.md`: instrucciones por proyecto (stack, comandos, convenciones, trampas, forma de trabajar, límites ✅/⚠️/🚫, verificación). Recomendación del curso: 30–40 líneas. El de este repo sigue la plantilla oficial del Día 1.
- `MEMORY.md`: memoria entre sesiones (estado, decisiones y porqués, errores a evitar, próximos pasos; máx. ~50 líneas). Se lee al empezar y se actualiza al terminar cada tarea.

## Modos Build y Plan (min 1:00:30)

- **Plan**: analizar, aclarar requisitos y proponer pasos antes de ejecutar. Para tareas grandes, refactors y supervisión de estrategia. No usar para correcciones obvias ni prototipado rápido.
- **Build**: implementar lo aprobado.

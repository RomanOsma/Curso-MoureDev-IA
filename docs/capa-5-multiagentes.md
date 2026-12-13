# Capa 5 · Multiagentes y subagentes (min 2:11:55) — según Apuntes Día 3

## Agentes y subagentes personalizados (min 2:12:24)

- **Agente personalizado** (*custom agent*): asistente para una función específica, con instrucciones, permisos y opcionalmente modelo. Archivo `.opencode/agents/mi_agente.md` con `mode: primary`; se invoca con `@`.
- **Subagente**: especializado en una tarea; el agente principal delega en él, trabaja en sesión separada y devuelve el resultado. `mode: subagent`; también con `@nombre`.

### Agentes por defecto en OpenCode

- Principales: `build` (escribe código, todas las herramientas) y `plan` (analiza y planifica).
- Subagentes: `general` (investiga y tareas en varios pasos) y `explore` (explora código/webs, solo lectura).
- `/agents` lista los agentes principales. Ejemplo de uso: `@explore ¿dónde y cómo se calcula la racha en este proyecto?`

## Sistemas multiagentes (min 2:16:49)

Conjunto de agentes que se coordinan para resolver una tarea/proyecto, cada uno con una especialidad (planificar, implementar, revisar), compartiendo resultados en paralelo o por turnos, coordinados por un agente principal, un flujo o una persona.

```text
coordinador → planificador → implementador → revisor
```

### El flujo de este repo (`.opencode/agents/`)

| Agente | Modo | Rol y permisos clave |
| --- | --- | --- |
| `coordinator` | primary | Dirige el flujo SDD, habla con el usuario y transmite contexto. Sin edit/shell/web: solo puede llamar a los otros tres. |
| `planner` | subagent | Spec/plan/tareas. Solo puede editar dentro de `specs/**`. |
| `implementer` | subagent | UNA tarea por llamada, tests primero, `node --test` en verde, marca la tarea y para. |
| `reviewer` | subagent | Revisa specs como QA y valida RF por RF. Nunca edita; shell solo para `node --test` y `git diff/status`. Veredicto: `APROBADO` / `CAMBIOS NECESARIOS`. |

Flujo del coordinador: Spec (planner, preguntas de una en una) → Clarificación (reviewer) → **PARA hasta aprobación** → Plan y tareas → **PARA hasta aprobación** → Implementación tarea a tarea → Validación (reviewer) → correcciones (máx. 2 vueltas) → cierre. Clave: los subagentes no ven la conversación del coordinador, así que hay que pasarles todo el contexto en cada llamada.

Ejemplo oficial (Día 3): con `coordinator` seleccionado — «Quiero añadir un objetivo semanal de estudio… Sigue el flujo SDD completo». Y lanzamientos en paralelo de tres `@reviewer` con focos distintos (constitución/fechas, interfaz/móvil, tests) juntando resultados en un informe.

## El siguiente nivel (min 2:34:48)

- **Loop engineering**: ciclos en los que un agente ejecuta, comprueba y corrige hasta cumplir un objetivo o alcanzar un límite.
- **Graph engineering**: agentes y tareas como un grafo de conexiones, dependencias y decisiones.
- **AgentOps**: supervisión con registros, métricas y seguimiento de acciones.
- **Software factory**: coordinar agentes, herramientas y validaciones para convertir especificaciones en software de forma repetible; las personas definen objetivos, restricciones y criterios de aceptación.

> Clave del curso: la habilidad que gana valor es fundamentos, requisitos, diseño, supervisión y evaluación; la que pierde es la sintaxis pura. «La IA ejecuta, pero el responsable del proyecto eres tú.»

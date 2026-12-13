# Capa 1 · Fundamentos de IA (min 13:33)

Apuntes de la primera capa del curso «El nuevo programador» (MoureDev).

## Fundamentos de los LLM (min 14:38)

- Un LLM (Large Language Model) predice texto probable token a token a partir de su entrenamiento.
- La «ventana de contexto» es toda la información que ve en una petición: tu prompt + el contexto del proyecto. De ahí que dirigir bien el contexto sea media ingeniería (ver Capa 2).
- El modelo no «sabe» tu repo: por eso existen `AGENTS.md`, las specs y las skills.

## Tipos de modelos y su utilización (min 16:18)

- **Razonamiento** (p. ej. modelos «thinking»): lentos y caros, buenos para planificar y depurar.
- **Rápidos / de código**: equilibrio velocidad-calidad para el día a día de editar código.
- **Pequeños/locales**: privados y gratuitos, menos capaces.
- Regla práctica: modelo potente para especificar y revisar; modelo rápido para implementar tareas mecánicas.

## Herramientas (min 18:49)

- Chat: para pensar y preguntar.
- IDE/agente en el repo (OpenCode, Cursor, Claude Code…): lee y edita tus archivos; es donde ocurre el desarrollo real del curso.
- En este repo trabajamos con **OpenCode** (ver Capa 2, min 25:10 para instalación y configuración).

## Prompt engineering (min 20:40)

- Da contexto (archivos, objetivo, restricciones), pide formato concreto y verifica el resultado.
- «Escribe código» sin más contexto produce código genérico; con `AGENTS.md` + spec produce código de tu proyecto.

## Vibe coding vs. ingeniería de software (min 21:56)

- **Vibe coding**: decir «hazme una app» y aceptar lo que salga. Rápido para prototipos, frágil al crecer.
- **Ingeniería**: especificas, planificas, implementas por tareas y validas. Es lo que hacen las Capas 2–5.
- El «nuevo programador» no programa menos: programa dirigiendo agentes con criterio.

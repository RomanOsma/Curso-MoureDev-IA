# Spec 001 — Mapa de calor de estudio

Estado: implementada

## Contexto y objetivo

El Diario de Estudio registra sesiones por día, pero la lista no permite ver la constancia de un vistazo. Un mapa de calor tipo GitHub muestra los días estudiados de las últimas semanas, donde cuantos más minutos estudiados, más intenso es el color del día.

## Usuarios

- El estudiante que usa el Diario de Estudio cada día.

## Historias de usuario

- HU-1. Como estudiante, quiero ver un calendario de las últimas semanas con la intensidad de cada día según los minutos estudiados para valorar mi constancia de un vistazo.
- HU-2. Como estudiante, quiero saber, al pasar el cursor sobre un día, la fecha y los minutos de ese día para interpretar el color.

## Definiciones

- **Día estudiado**: día con al menos una sesión registrada.
- **Semana**: columna del mapa, de lunes a domingo (hora local).
- **Nivel de intensidad** (0–4) según minutos totales del día: 0 = sin minutos (≤ 0), 1 = 1–30, 2 = 31–60, 3 = 61–90, 4 = más de 90.

## Requisitos funcionales

- RF-1: CUANDO la página cargue o se guarde una sesión, EL SISTEMA mostrará un mapa de calor de las últimas 12 semanas (incluida la actual), organizado en columnas semana (lunes–domingo).
- RF-2: CUANDO un día tenga minutos > 0 y ≤ 30, EL SISTEMA lo pintará con intensidad 1; y así sucesivamente según la definición de niveles 0–4.
- RF-3: SI un día tiene varias sesiones, ENTONCES EL SISTEMA sumará sus minutos antes de calcular la intensidad.
- RF-4: SI un día es futuro (posterior a hoy), ENTONCES EL SISTEMA no lo contará como estudiado (se muestra vacío/atenuado).
- RF-5: CUANDO el usuario pase el cursor sobre una celda, EL SISTEMA mostrará la fecha (AAAA-MM-DD) y los minutos totales de ese día.
- RF-6: MIENTRAS no haya sesiones, EL SISTEMA mostrará el mapa vacío (nivel 0) sin errores.

## Requisitos no funcionales

- Las fechas se calculan siempre en hora local (ver skill `local-dates` y constitución).
- El mapa debe verse bien en móvil (puede desplazar en horizontal si hace falta).
- Sin dependencias nuevas: HTML, CSS y JS puros.

## Casos límite

- Hoy es lunes: la semana actual solo tiene 1 celda pasada y 6 futuras.
- Sesiones con fecha futura guardadas (p. ej. desde otro dispositivo): no suman intensidad.
- Datos corruptos en localStorage: se ignoran las sesiones inválidas y el mapa sigue funcionando (RF-6).

## Fuera de alcance

- Cambiar el número de semanas visible o añadir filtros por tema/asignatura.
- Editar o borrar sesiones desde el mapa.
- Vista mensual navegable (flechas atrás/adelante).

## Criterios de finalización

- Todos los RF con test en verde (`node --test`) o verificación manual con Chrome DevTools (RF-1/RF-5, vista móvil incluida).
- Demo manual: registrar sesiones hoy/ayer/anteayer y comprobar niveles y tooltip.

## Dudas abiertas

- (ninguna)

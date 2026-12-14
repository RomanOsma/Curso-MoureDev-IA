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
- **Semana**: columna del mapa, de lunes (primera fila) a domingo (última fila), en hora local. La ventana son las 12 semanas completas que terminan en la semana en curso (84 celdas): empieza el lunes de hace 11 semanas.
- **Nivel de intensidad** (0–4) según minutos totales del día: 0 = sin minutos (≤ 0), 1 = >0–30, 2 = >30–60, 3 = >60–90, 4 = >90 (los totales decimales caen en el intervalo que contengan).

## Requisitos funcionales

- RF-1: CUANDO la página cargue o se guarde una sesión, EL SISTEMA mostrará un mapa de calor de las últimas 12 semanas completas (84 celdas, incluida la semana en curso), organizado en columnas semana (lunes–domingo).
- RF-2: CUANDO un día tenga minutos > 0 y ≤ 30, EL SISTEMA lo pintará con intensidad 1; y así sucesivamente según la definición de niveles 0–4.
- RF-3: SI un día tiene varias sesiones, ENTONCES EL SISTEMA sumará sus minutos antes de calcular la intensidad.
- RF-4: SI un día es futuro (posterior a hoy), ENTONCES EL SISTEMA no lo contará como estudiado (prevalece sobre RF-2: su celda se muestra con nivel 0 y atenuada, y su tooltip muestra «0 min»).
- RF-5: CUANDO el usuario pase el cursor sobre una celda, EL SISTEMA mostrará la fecha (AAAA-MM-DD) y los minutos totales de ese día con el formato «AAAA-MM-DD — N min» (en celdas futuras, «0 min» por RF-4). Además, el contenedor del mapa expondrá un resumen accesible con el número total de días estudiados del periodo.
- RF-6: MIENTRAS no haya sesiones, EL SISTEMA mostrará el mapa vacío (nivel 0) sin excepción ni errores en consola.

## Requisitos no funcionales

- Las fechas se calculan siempre en hora local (ver skill `local-dates` y constitución).
- En un viewport de 375 px no hay desbordamiento horizontal de la página atribuible al mapa; el desplazamiento horizontal interno del contenedor del mapa está permitido.
- Sin dependencias nuevas: HTML, CSS y JS puros.

## Casos límite

- Hoy es lunes: la semana actual solo tiene 1 celda pasada y 6 futuras.
- Sesiones con fecha futura guardadas (p. ej. desde otro dispositivo): no suman intensidad, incluida una futura de mañana dentro de la misma semana.
- Datos corruptos en localStorage: se ignoran las sesiones inválidas al calcular y el mapa sigue funcionando; el mapa nunca escribe el almacenamiento, así que no altera los datos guardados aunque no pueda interpretarlos.
- Solo sesiones corruptas (sin ninguna válida): el mapa se muestra como en RF-6 (todo nivel 0).
- Totales decimales en las fronteras (30,5; 60,5; 90,5 minutos) y totales muy grandes: caen en el intervalo de nivel que contengan (RF-2) y se muestran tal cual en el tooltip.
- Sesión registrada a las 00:30 o semana a caballo del cambio de hora: la fecha de la celda es la fecha local del día, sin desplazamientos por UTC.
- Cambio de día o de sesiones en otra pestaña con la página abierta: el mapa no se actualiza en vivo; se refresca al cargar o al guardar una sesión (RF-1).

## Fuera de alcance

- Cambiar el número de semanas visible o añadir filtros por tema/asignatura.
- Editar o borrar sesiones desde el mapa.
- Vista mensual navegable (flechas atrás/adelante).
- Actualización en vivo al cambiar de día o desde otra pestaña sin recargar ni guardar una sesión.
- Tooltip táctil por celda: en pantallas sin cursor, el detalle por día es el resumen accesible del contenedor, no el título al pasar el cursor.

## Criterios de finalización

- RF-2, RF-3, RF-4 y RF-6 verificados con tests en verde (`node --test`); RF-1 y RF-5 verificados además manualmente con Chrome DevTools, incluida la vista móvil a 375 px.
- Demo manual: sin sesiones el mapa sale vacío (nivel 0); registrar sesiones hoy/ayer/anteayer con minutos que cubran los niveles 1, 2 y 4 (el nivel 3 y las fronteras exactas quedan cubiertos por los tests de `heatLevel`) y comprobar celdas, tooltip con formato «AAAA-MM-DD — N min» y las celdas futuras a nivel 0.

## Dudas abiertas

- (ninguna)

# Spec 002 — Objetivo semanal de estudio

Estado: implementada

## Contexto y objetivo

El Diario de Estudio ya muestra el total de minutos estudiados en la semana en curso, pero ese total no tiene una referencia contra la que valorar el esfuerzo. Esta funcionalidad permite fijar un objetivo de minutos para cada semana y ver el progreso hacia él, para motivar al estudiante a cumplirlo.

## Usuarios

- El estudiante que usa el Diario de Estudio cada día.

## Historias de usuario

- HU-1. Como estudiante, quiero fijar cuántos minutos enteros quiero estudiar cada semana para tener una meta clara.
- HU-2. Como estudiante, quiero ver cuánto llevo de mi objetivo semanal, cuánto me falta y qué porcentaje he completado para saber si voy bien encaminado.
- HU-3. Como estudiante, quiero poder cambiar o quitar mi objetivo en cualquier momento para adaptarlo a mi semana.
- HU-4. Como estudiante, quiero saber cuándo he cumplido el objetivo semanal para sentirme motivado a mantenerlo.

## Definiciones

- **Objetivo semanal válido**: cantidad entera y positiva de minutos de estudio, sin superar el máximo admitido de 9007199254740991. «Se acepta tal cual» solo dentro de ese rango. Es un único objetivo fijo, válido para todas las semanas y persistente entre visitas mientras pueda conservarse (RF-15 y RF-16).
- **Semana en curso**: de lunes a hoy inclusive, en hora local. El objetivo se define para la semana completa (lunes a domingo), pero el progreso solo cuenta hasta hoy.
- **Acumulado semanal**: suma de los minutos de las sesiones registradas desde el lunes hasta hoy, inclusive. Las sesiones con fecha futura no suman y las de semanas anteriores tampoco.
- **Porcentaje mostrado**: número entero entre 0 % y 100 % obtenido por redondeo al más próximo con mitades hacia arriba, calculado con aritmética entera exacta sobre acumulado y objetivo (sin aproximaciones), de modo que los bordes exactos —p. ej. el 99,5 %— se redondean de forma estable.
- **Proporción de la barra**: acumulado/objetivo sin redondear, topado entre 0 y 1. Puede diferir visualmente del porcentaje entero mostrado y se anuncia con su valor exacto entre 0 y 100 (RF-8).
- **Minutos restantes**: máximo(objetivo − acumulado, 0), expresado en minutos enteros.
- **Sin objetivo**: estado en el que no hay un objetivo válido aplicable, bien porque nunca se fijó uno válido, bien porque se eliminó guardando el campo vacío o 0, bien porque el objetivo guardado es inválido o corrupto y se trata como sin objetivo (RF-14), o bien porque al cargar no se pudo disponer del objetivo guardado (RF-15).
- **Objetivo guardado corrupto**: cualquier valor ya interpretado que no sea un entero positivo dentro del rango admitido: cero, negativos, texto, decimales no enteros, booleanos, objetos, valores nulos, números no finitos o por encima del máximo admitido. Lo que manda es el valor ya interpretado: una representación guardada como «300.0» o «1e2» que se interprete como el número entero 300 es ese número entero y no se distingue de «300».

## Requisitos funcionales

### Entrada y guardado del objetivo

- RF-1: EL SISTEMA fijará, cambiará o quitará el objetivo únicamente cuando el estudiante active la acción explícita de guardar del control del objetivo, ya sea con el botón de guardar o pulsando Intro dentro del campo del objetivo (la misma acción, sin recargar la página). Escribir en el campo o salir de él sin activar esa acción no cambiará el objetivo ni el progreso mostrado, y ninguna de las dos formas de guardar moverá el foco de donde esté.
- RF-2: AL CARGAR la página, EL SISTEMA mostrará en el campo del objetivo el objetivo válido guardado, o el campo vacío si no hay objetivo válido aplicable (incluido el caso de objetivo corrupto, RF-14).
- RF-3: SI al guardar, tras recortar los espacios de los extremos, el texto es una secuencia de dígitos cuyo valor es un entero positivo que no supera 9007199254740991, ENTONCES EL SISTEMA aceptará ese valor tal cual, lo aplicará inmediatamente a la semana en curso, intentará conservarlo entre visitas y semanas, y mostrará en el campo dicho valor sin espacios ni ceros a la izquierda innecesarios.
- RF-4: SI al guardar el texto queda vacío tras recortar los espacios, o es 0, o es exactamente «-0» tras el recorte, ENTONCES EL SISTEMA quitará el objetivo, dejará el campo vacío y mostrará el estado sin objetivo (RF-6).
- RF-5: SI al guardar el texto no cumple RF-3 ni RF-4 —valores negativos distintos de «-0» (incluido «-0.0» y «-00»), decimales como «300.0» o «300,5», notación exponencial como «1e2», signo «+», valores por encima de 9007199254740991, texto no numérico, infinitos, espacios internos u otros textos no admitidos—, ENTONCES EL SISTEMA mostrará junto al control del objetivo el mensaje «Introduce un objetivo válido: un número entero de minutos mayor que 0, o deja el campo vacío o escribe 0 para quitarlo», asociado al campo del objetivo y anunciado como alerta sin robarle el foco mientras dure el error, conservará en el campo exactamente el texto introducido, y no cambiará el objetivo almacenado: seguirá vigente el objetivo válido previo, o el estado sin objetivo si no lo había. El mensaje permanecerá visible hasta el siguiente guardado válido o hasta quitar el objetivo, y no desaparecerá solo por editar el texto sin guardar.

### Presentación del progreso

- RF-6: MIENTRAS no haya objetivo, EL SISTEMA mostrará el acumulado semanal con el mismo formato que el total semanal ya existente, junto al control del objetivo la invitación «Fija un objetivo semanal para ver tu progreso», asociada al campo del objetivo mientras sea visible, sin porcentaje, sin barra de progreso y sin mensaje de cumplimiento.
- RF-7: CUANDO haya un objetivo fijado, EL SISTEMA mostrará, con el prefijo de contexto «Esta semana:», el acumulado real sobre el objetivo, los minutos restantes, el porcentaje mostrado y una barra de progreso (p. ej. «Esta semana: 120 de 300 min · faltan 180 min · 40 %»; si se supera, p. ej. «Esta semana: 350 de 300 min · faltan 0 min · 100 %», con el acumulado nunca topado).
- RF-8: EL SISTEMA calculará el porcentaje mostrado por redondeo exacto al entero más próximo (las mitades suben) y lo topará a 0–100 %; la barra se llenará en la proporción exacta topada, no en el porcentaje entero mostrado, y se anunciará con esa proporción exacta entre 0 y 100 junto al contexto completo (p. ej. «1 de 1000 min, 0 %»). Por tanto, un 99,5 % exacto puede mostrar «100 %» sin que el objetivo esté cumplido ni la barra llena, y con un objetivo enorme el porcentaje mostrado puede ser 0 % con la barra en su proporción exacta (apenas visible), nunca tratada como cero a efectos de cálculo.
- RF-9: SI el acumulado semanal alcanza o supera el objetivo, ENTONCES EL SISTEMA mostrará el mensaje «¡Objetivo cumplido!» anunciado como estado, el porcentaje mostrado en 100 %, los minutos restantes en 0 y la barra llena, mostrando siempre el acumulado real aunque supere al objetivo. El 100 % mostrado por redondeo sin cumplir el objetivo (RF-8) no muestra este mensaje.

### Cálculo y actualización

- RF-10: EL SISTEMA recalculará el acumulado y el progreso al cargar la página, al guardar una sesión y al fijar, cambiar o quitar el objetivo mediante la acción de guardar (RF-1). Fuera de esos momentos no habrá actualización automática: el paso de un día a otro (p. ej. de domingo a lunes) con la página abierta, o un cambio del objetivo hecho en otra pestaña, se reflejarán la próxima vez que la página cargue o que se recalcule por una de esas acciones.
- RF-11: EL SISTEMA mantendrá el mismo objetivo al empezar una semana nueva y, cuando se produzca uno de los recálculos de RF-10 en esa semana nueva, calculará el acumulado solo con las sesiones de la nueva semana en curso.
- RF-12: SI una sesión tiene fecha futura, ENTONCES EL SISTEMA no la contará en el acumulado semanal ni en el progreso.
- RF-13: SI en un mismo día hay varias sesiones, ENTONCES EL SISTEMA sumará los minutos de todas ellas al acumulado semanal.

### Datos guardados y disponibilidad

- RF-14: SI el objetivo guardado es corrupto según la definición, ENTONCES EL SISTEMA lo tratará como «sin objetivo» (RF-2 y RF-6: campo vacío, total semanal e invitación), sin mostrar ningún aviso visible por este motivo y sin errores de consola por este motivo; no ocultará ni alterará las sesiones válidas guardadas, que seguirán siendo visibles, y el valor corrupto quedará sobrescrito en el siguiente guardado válido o quitado mediante RF-3 o RF-4. La corrupción que afecte solo a las sesiones conserva el comportamiento ya existente (se ignoran las sesiones inválidas y se muestran las válidas), que queda fuera del alcance de esta funcionalidad salvo en que el objetivo corrupto no debe impedir ver las sesiones válidas ni fijar o quitar el objetivo.
- RF-15: SI al cargar la página el objetivo guardado no está disponible, ENTONCES EL SISTEMA mostrará el estado sin objetivo (RF-6) en esa vista, sin romperse.
- RF-16: SI al guardar el objetivo no se puede conservar (el almacenamiento no está disponible o rechaza la escritura), ENTONCES EL SISTEMA aplicará el cambio a la vista actual —incluidos el campo y, si hay objetivo, el progreso calculado con él; si se quita, el estado sin objetivo—, sin garantizar su conservación entre visitas (una carga posterior puede volver al último objetivo conservado o al estado sin objetivo), y sin romperse ni perder las sesiones mostradas en pantalla.

## Requisitos no funcionales

- Las fechas se calculan siempre en hora local; la semana en curso empieza el lunes (ver skill `local-dates` y constitución).
- Los datos del usuario son sagrados: fijar, cambiar o quitar el objetivo nunca debe perder ni alterar las sesiones ya registradas. Que el objetivo no pueda persistir (RF-16) o esté corrupto (RF-14) no debe borrar las sesiones; los usuarios sin objetivo guardado preexistente conservan el comportamiento ya existente de sesiones y total semanal, salvo la presentación sin objetivo definida en RF-6.
- Cuando hay objetivo, la interfaz y los mensajes se muestran en español y el progreso debe entenderse también por su texto (minutos acumulados y objetivo, restantes y porcentaje entero), no solo por la barra.
- Los textos funcionales nuevos (invitación y mensaje de cumplimiento) deben alcanzar un contraste de al menos 4,5:1 sobre su fondo.
- A 375 px de ancho, el control del objetivo, su acción de guardar, la invitación o el error (cuando correspondan) y los textos de progreso deben ser visibles y utilizables sin zoom (el campo del objetivo no debe provocar ampliación al recibir el foco), sin desbordamiento horizontal de la página atribuible a los elementos nuevos y sin que los números enormes del texto de progreso se desborden; el desplazamiento horizontal interno ya existente del mapa de calor no cuenta como fallo.
- Sin dependencias nuevas ni pasos de construcción: la aplicación sigue funcionando abriendo la página directamente.

## Casos límite

- Hoy es lunes: el acumulado solo cuenta las sesiones de ese lunes; el resto de la semana (futuro) no suma.
- Sin sesiones esta semana: el acumulado es 0, los minutos restantes coinciden con el objetivo y el porcentaje mostrado es 0 %.
- Porcentaje positivo menor del 0,5 %: el porcentaje mostrado es 0 % y la barra conserva la proporción exacta (RF-8).
- Porcentajes exactamente en una mitad: sube al entero siguiente (0,5 % → 1 %; 57,5 % → 58 %; 99,5 % → 100 % mostrado sin cumplir el objetivo: sin mensaje de cumplimiento y con la barra al 99,5 %).
- Hoy sin sesión pero con sesión ayer: si ayer es de esta semana (lunes en adelante), sus minutos cuentan en el acumulado.
- Sesión a las 00:30 hora local: cuenta en el día local en que se registró, no en el día UTC anterior.
- Cambio de hora (último domingo de marzo/octubre): sumar días y hallar el lunes de la semana en hora local no salta ni repite días.
- El objetivo se baja a mitad de semana por debajo del acumulado: el objetivo se muestra cumplido al momento (RF-9).
- El objetivo se sube a mitad de semana: el progreso y los minutos restantes se recalculan con el nuevo objetivo (RF-3).
- Entrada inválida habiendo un objetivo válido previo: error visible, texto conservado en el campo y objetivo previo intacto (RF-5).
- Entrada inválida sin objetivo previo: error visible y el estado sigue siendo «sin objetivo», con su invitación (RF-5 y RF-6); ambos —error e invitación— pueden verse a la vez junto al campo.
- Se guarda el campo vacío, con solo espacios, con 0 o con «-0» (tras el recorte, p. ej. « -0 »): se elimina el objetivo y se vuelve al estado sin objetivo (RF-4 y RF-6). «-00» no quita el objetivo: es error (RF-5).
- Se introducen «300.0», «300,5», «1e2», «+300», «+0», «0.0», «0x10», «300abc», texto no numérico o un valor no finito: error según RF-5, sin cambiar el objetivo almacenado.
- Frontera del máximo admitido: 9007199254740991 se acepta tal cual; 9007199254740993, 1 seguido de 21 ceros y valores mayores son error (RF-5). Dentro del rango, el acumulado y los restantes se muestran en minutos enteros sin convertir el objetivo a otra unidad.
- Sesiones futuras guardadas —también la de mañana, dentro de la misma semana—: no suman al acumulado (RF-12).
- Objetivo guardado corrupto: se trata como sin objetivo, sin aviso visible ni errores de consola por este motivo, y las sesiones válidas siguen visibles; quitarlo o guardar uno válido lo sustituye (RF-14).
- Almacenamiento que rechaza la escritura del objetivo: el cambio se ve en la vista actual pero puede no conservarse entre visitas, sin perder las sesiones en pantalla (RF-16).
- Cambio de semana con la página abierta de domingo a lunes, o cambio del objetivo en otra pestaña: sin actualización en vivo; se refleja al cargar o al recalcular por una acción de RF-10.

## Fuera de alcance

- Objetivos diarios, mensuales o anuales, y objetivos por tema o asignatura.
- Objetivos distintos para una semana concreta e historial de objetivos o de cumplimiento de semanas pasadas.
- Objetivos en decimales o en una unidad distinta de los minutos enteros.
- Recordatorios, notificaciones o recompensas al cumplir el objetivo.
- Sincronización en vivo entre pestañas y actualización automática al cambiar el día o la semana sin recargar ni recalcular.
- Cambiar el comportamiento ya existente ante sesiones guardadas corruptas, más allá de la no interferencia definida en RF-14.

## Criterios de finalización

- Todos los RF verificados: los de cálculo y validación con tests en verde (`node --test`) y los de interfaz con verificación manual en el navegador, incluida la vista móvil a 375 px según el requisito observable correspondiente, la consola sin errores y el árbol de accesibilidad (asociación del error y de la invitación al campo, anuncio del error y del cumplimiento, valor exacto de la barra).
- Demo manual: sin objetivo se ve el total semanal con la misma presentación habitual y la invitación definida; el campo aparece vacío. Se fija un objetivo (p. ej. 300 min) con el botón y con Intro dentro del campo y se comprueba «Esta semana: …», restantes, porcentaje entero y barra; al alcanzar el objetivo aparece «¡Objetivo cumplido!» y al superarlo se muestra el acumulado real con el porcentaje en 100 %. Cambiar el objetivo recalcula al momento; quitarlo con el campo vacío o 0 vuelve al total sin objetivo. Una entrada decimal, negativa o no numérica muestra el error definido, conserva el texto y no altera el objetivo previo (o el estado sin objetivo), y el error sigue visible tras guardar una sesión. Una sesión futura —también la de mañana— no suma. Con un objetivo enorme el porcentaje mostrado puede ser 0 % conservando la proporción exacta en la barra, medible en el navegador.

## Dudas abiertas

- (ninguna)

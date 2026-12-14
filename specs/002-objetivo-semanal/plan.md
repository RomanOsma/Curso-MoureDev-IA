# Plan 002 — Objetivo semanal de estudio

Spec: `specs/002-objetivo-semanal/spec.md` (implementada; validación T10 aprobada). Sin dependencias ni build; script clásico para `file://`. Nada de lo que sigue altera las sesiones existentes.

## 1. Archivos y responsabilidades

| Archivo | Cambios | RF |
|---|---|---|
| `app.js` | Constante de clave del objetivo y del mensaje de error exacto; funciones puras `parseWeeklyGoalInput`, `isValidWeeklyGoal`, `calculateWeeklyGoalProgress`; persistencia `loadWeeklyGoal`/`saveWeeklyGoal` con parámetro `storage` (mismo patrón que `loadSessions`/`saveSessions`); exportaciones en `api`; cableado en `initUI()` (lectura inicial, guardado explícito con botón e Intro, render del progreso y de los atributos de accesibilidad). | RF-1–RF-16 |
| `index.html` | Nueva sección «Objetivo semanal» con el control del objetivo (campo, botón «Guardar objetivo», error, invitación, texto de progreso, barra y mensaje de cumplimiento), con encabezado identificable y `aria-labelledby` como las demás secciones. El `week-minutes-value` existente se conserva como único total semanal suelto. | RF-1, RF-2, RF-5–RF-9 |
| `styles.css` | Fila de controles del objetivo (con `min-width: 0`, breakpoint y tamaños táctiles), barra de progreso y su relleno, mensaje de cumplimiento, foco visible azul bolígrafo y prevención de zoom/desbordamiento; reutiliza `.card`, `.error` y colores ya presentes. | RF-6–RF-9 |
| `tests/app.test.js` | Tests primero (en rojo) con `node:test` y almacenamiento falso, siguiendo el patrón existente, incluidos los bordes de la corrección post-grill-me. | RF-3–RF-5, RF-7–RF-9, RF-11–RF-16 |
| `AGENTS.md` (documentación) | Añadir los nuevos `id` a la lista de cableado de `initUI()` para que la lista siga siendo veraz. Sin cambios de comportamiento. | — |

No se crea ningún archivo nuevo. La única constante nueva de persistencia vive en `app.js` junto a `STORAGE_KEY`:

- `WEEKLY_GOAL_STORAGE_KEY = 'diario-estudio-objetivo-semanal'` (clave propia, separada de la de sesiones).
- `WEEKLY_GOAL_ERROR_MESSAGE` con el texto exacto de RF-5, definido en el código de la feature y usado por la interfaz, para que el texto tenga una única fuente.
- `MAX_SAFE_WEEKLY_GOAL_MINUTES = 9007199254740991` como frontera única del rango admitido (decisión de la corrección: por encima es error, RF-3/RF-5).

## 2. Funciones puras y de persistencia (app.js)

### 2.1 `parseWeeklyGoalInput(text)` — RF-3, RF-4, RF-5

Pura y sin fecha (no la necesita). Devuelve un objeto con `status`:

- `{ status: 'set', goalMinutes: <entero> }` — guardar ese objetivo.
- `{ status: 'clear' }` — quitar el objetivo.
- `{ status: 'error' }` — entrada no admitida; la interfaz muestra `WEEKLY_GOAL_ERROR_MESSAGE`.

Algoritmo:

```
SI text no es string -> error        // booleanos, objetos, arrays, null… también aquí
t = text recortado (espacios y tabuladores en los extremos)
SI t == '' O t == '-0' O (t son solo dígitos Y valor(t) == 0) -> clear
SI t son solo dígitos (0-9, sin signos):
    n = Number(t)
    SI n es entero seguro positivo (Number.isSafeInteger(n) && n > 0) -> set(n)
    SINO -> error   // 9007199254740993 (redondea a ...992, inseguro), 10^21, 10^308
                    // como dígitos desbordan el rango seguro -> RF-5
SINO -> error    // negativos salvo '-0' exacto (incl. '-00', '-0.0'), decimales
                 // (300.0, 300,5, 0.0), exponentes (1e2), '+300' y '+0', '0x10',
                 // '300abc', texto, 'Infinity', espacios/tabuladores internos…
```

Notas:

- La comprobación «solo dígitos» es previa a `Number()`: `Number` aceptaría `300.0`, `1e2`, `+300` o `0x10`, que RF-5 exige rechazar.
- «-0» se compara como texto exacto **tras el recorte** (`' -0 '` quita; `'-00'` es error): vale cero, nunca negativo (resuelve la contradicción RF-4/RF-5).
- No se usa `Number.isFinite` a secas ni `parseInt`: `parseInt` trunca y acepta prefijos (`300abc`, `300.9`); un finito como 10²¹ se aceptaría, contra la frontera de seguridad decidida. La guarda es `Number.isSafeInteger`.
- El negativo «-0.0» y el cero decimal «0.0» son error por no ser «-0» exacto ni dígitos: la precedencia es léxica, verificable en tests.

### 2.2 `isValidWeeklyGoal(value)` — RF-3, RF-14

Pura. `true` solo si `Number.isSafeInteger(value) && value > 0` (`isSafeInteger` ya excluye no-números, no finitos y no enteros). Es la única definición de «objetivo válido guardado»; la reutilizan la carga y el cálculo. Test directo obligatorio: `true` solo para enteros positivos seguros; `false` para `null`, `0`, `-5`, `300.5`, `'300'`, `true`, `NaN`, `Infinity`, `{}`.

### 2.3 `calculateWeeklyGoalProgress(sessions, goalMinutes, today)` — RF-6–RF-9, RF-11–RF-13

Pura, recibe `today` como texto `"AAAA-MM-DD"` local (sin tocar DOM ni almacenamiento). Precondición: `today` es una fecha válida; la interfaz siempre pasa `todayLocalString(new Date())`, así que el `null` por `today` inválido es **defensivo e inalcanzable desde la UI**. Causas de `null`, separadas:

- **Objetivo inválido** (alcanzable: sin objetivo, o `weeklyGoal` procedente de una carga corrupta ya filtrada a `null`): la interfaz pinta el estado sin objetivo (RF-6).
- **Today inválido** (inalcanzable desde la UI): guarda defensiva sin comportamiento visible nuevo; si ocurriera, se pinta como sin objetivo y la página no se rompe.

```
SI objetivo no válido -> null            // causa visible (RF-6)
SI today no es fecha válida -> null      // defensivo, inalcanzable desde la UI
acumulado  = minutesThisWeek(sessions, today)     // lunes→hoy, reutilizada tal cual:
                                                  // normaliza sesiones, excluye futuras
                                                  // (también la de mañana), suma el mismo día
restantes  = max(objetivo - acumulado, 0)
barRatio   = min(max(acumulado / objetivo, 0), 1)          // proporción exacta topada
// Porcentaje entero por aritmética entera exacta, mitades hacia arriba:
escalado   = acumulado * 100          // con acumulado entero es exacto;
                                      // si hubiera minutos no enteros, este es el
                                      // numerador racional sobre el que se redondea
base       = suelo(escalado / objetivo)
resto      = escalado - base * objetivo
percent    = min(base + (resto * 2 >= objetivo ? 1 : 0), 100)
cumplido   = acumulado >= objetivo
DEVOLVER { goalMinutes: objetivo, accumulatedMinutes: acumulado,
           remainingMinutes: restantes, percent, barRatio, completed: cumplido }
```

- **Prohibido** calcular el porcentaje como `round(acumulado/objetivo*100)` en coma flotante: en bordes exactos de mitad (57,5 %; 99,5 %) la división flotante puede caer del lado incorrecto. La comparación `resto * 2 >= objetivo` es la que decide la mitad hacia arriba sin aproximar el cociente.
- Tests de borde obligatorios: `23/40` → 58 %; `199/200` → `percent: 100` con `completed: false` y `barRatio: 0.995` (el 100 % mostrado por redondeo **no** es cumplimiento, RF-8/RF-9); `1/200` → 1 % con `barRatio: 0.005`; `1/1000` → 0 % con `barRatio: 0.001`.
- `barRatio` sí es un número para el ancho visual y para `aria-valuenow` (×100, decimal admitido); nunca se usa para redondear el porcentaje.
- Devolver `null` sin objetivo (frente a un objeto con ceros) obliga a la interfaz a pintar el estado RF-6 y evita divisiones por cero o porcentajes inventados.
- El acumulado nunca se topa: `350 de 300 min` sale de `accumulatedMinutes` real.

### 2.4 Persistencia separada — RF-2, RF-14, RF-15, RF-16

Mismo patrón que `loadSessions(storage)` / `saveSessions(sessions, storage)`, con `storage` opcional (por defecto, el almacenamiento del navegador si existe):

- `loadWeeklyGoal(storage)` → entero válido o `null`:
  - Sin almacenamiento, `getItem` que lanza, clave ausente, cadena cruda vacía o JSON inparseable → `null`, sin lanzar ni escribir en consola.
  - Con valor crudo: se interpreta (JSON) y **manda el valor ya interpretado**: solo se acepta si `isValidWeeklyGoal(valor)`. Así, lo guardado a mano como `300.0` o `1e2` se interpreta como el entero 300 —indistinguible de `300`— y es válido (resuelve la tensión señalada en la revisión: los «decimales corruptos» son los valores ya interpretados no enteros, p. ej. `300.5`); `1e999` se interpreta como `Infinity` → corrupto → `null`; `'"300"'`, `'true'`, `'{}'`, `'[]'`, `'null'`, `'0'`, `'-5'` → `null`.
  - Éxito → el número entero guardado (se guarda como JSON del número, p. ej. `300`).
- `saveWeeklyGoal(goalMinutes, storage)` → `true` si persistió, `false` si no:
  - Objetivo válido → `setItem(WEEKLY_GOAL_STORAGE_KEY, JSON.stringify(goalMinutes))`.
  - `goalMinutes === null` → `removeItem(WEEKLY_GOAL_STORAGE_KEY)` (quitar = borrar la clave, no guardar un 0 inválido). Si el almacenamiento no tiene `removeItem` (falso mínimo), la llamada falla capturada → `false`.
  - Objetivo inválido no nulo (`0`, negativos, decimales, texto, objetos, > máximo seguro) → **no escribe nada** y devuelve `false` (contrato verificable en tests, aunque la UI nunca lo llama así).
  - Sin almacenamiento o cualquier excepción → `false`. La interfaz aplica igualmente el cambio a la vista actual (RF-16) y no muestra error por ello.

## 3. Pseudocódigo

### 3.1 Cálculo del progreso (ya descrito en 2.3)

```
función calculateWeeklyGoalProgress(sessions, goalMinutes, today):
    si !isValidWeeklyGoal(goalMinutes): devolver null       // visible: sin objetivo
    si !isValidDateString(today): devolver null             // defensivo, inalcanzable
    acumulado = minutesThisWeek(sessions, today)            // lunes→hoy, sin futuras
    escalado = acumulado * 100
    base = suelo(escalado / goalMinutes)
    resto = escalado - base * goalMinutes
    percent = min(base + (resto * 2 >= goalMinutes ? 1 : 0), 100)
    devolver {
        goalMinutes,
        accumulatedMinutes: acumulado,
        remainingMinutes: max(goalMinutes - acumulado, 0),
        percent,                                            // entero mostrado
        barRatio: clamp(acumulado / goalMinutes, 0, 1),     // exacta, para la barra
        completed: acumulado >= goalMinutes                 // NO es percent == 100
    }
```

### 3.2 Guardado del objetivo (flujo de la interfaz)

```
función guardarObjetivo():            // única acción, compartida por botón e Intro
    resultado = parseWeeklyGoalInput(campo.value)          // 2.1
    SI resultado.status == 'error':
        mostrar WEEKLY_GOAL_ERROR_MESSAGE junto al control  // RF-5
        campo.aria-invalid = true; campo.aria-describedby incluye el error
        // NO tocar campo.value (se conserva el texto), NO mover el foco,
        // NO tocar objetivo actual ni persistido, NO recalcular
        FIN
    ocultar y vaciar el error; quitar aria-invalid
    nuevoObjetivo = (status == 'set') ? resultado.goalMinutes : null
    saveWeeklyGoal(nuevoObjetivo)      // devuelve si persistió; su resultado
                                       // NO cambia lo que se pinta (RF-16)
    objetivoActual = nuevoObjetivo     // se aplica a la vista actual siempre
    campo.value = nuevoObjetivo ? String(nuevoObjetivo) : ''   // RF-3/RF-4
    render()                           // recalcula; el foco no se mueve
al pulsar «Guardar objetivo» O pulsar Intro dentro del campo:
    guardarObjetivo()                  // en Intro, prevenir el envío/recarga
nunca al escribir ni al salir del campo (sin listeners de blur/change/input)
```

### 3.3 Render del progreso (dentro del `render()` existente)

```
hoy = todayLocalString(new Date())
weekValue = minutesThisWeek(sessions, hoy) + ' min'          // sin cambios (RF-6)
progreso = calculateWeeklyGoalProgress(sessions, objetivoActual, hoy)
SI progreso == null:                       // estado sin objetivo (RF-6)
    mostrar invitación; ocultar progreso, barra y cumplimiento
    // aria-describedby del campo incluye la invitación mientras sea visible
SINO:
    ocultar invitación
    texto = 'Esta semana: ' + acumulado + ' de ' + objetivo + ' min · faltan '
            + restantes + ' min · ' + percent + ' %'         // RF-7
    relleno de barra al barRatio * 100 %
    aria-valuenow = barRatio * 100 (decimal admitido, 0–100) // RF-8
    aria-valuetext = acumulado + ' de ' + objetivo + ' min, ' + percent + ' %'
    mostrar «¡Objetivo cumplido!» (role="status") solo si completed   // RF-9
// render() NO toca el elemento de error del objetivo: ni su texto, ni su
// visibilidad, ni su asociación. Guardar una sesión (que llama a render())
// nunca limpia un error de objetivo presente (permanencia, RF-5). Solo lo
// toca guardarObjetivo() en error o en guardado válido.
```

El campo del objetivo solo se inicializa al cargar (RF-2) y en el guardado (3.2); `render()` no lo toca, para no borrar lo que el estudiante esté escribiendo ni el texto conservado tras un error (RF-5).

## 4. Interfaz

### 4.1 Estructura (index.html)

Nueva sección `.card` «Objetivo semanal» entre la cabecera y el formulario de sesión, con `aria-labelledby="weekly-goal-title"` y `<h2 id="weekly-goal-title">`, como las demás secciones:

- `<label for="weekly-goal-input">Objetivo semanal (minutos)</label>`
- `<input id="weekly-goal-input" type="text" inputmode="numeric" autocomplete="off" placeholder="300">` — texto, no `number`, para conservar exactamente lo tecleado (`300.0`, `-0.0`, `1e2`…) y juzgarlo en `parseWeeklyGoalInput`; un `number` vaciaría los inválidos y admitiría notaciones que RF-5 rechaza. Su `aria-describedby` incluye la invitación cuando es visible y el error cuando existe (ambos, separados por espacio, si coexisten); lleva `aria-invalid="true"` solo mientras hay error.
- `<button id="save-weekly-goal" type="button" class="primary">Guardar objetivo</button>` — acción explícita de RF-1; comparte handler con Intro en el campo (3.2), sin recargar y sin mover el foco. Sin listener de `blur`/`change`/`input`.
- `<p id="weekly-goal-error" class="error" role="alert" hidden></p>` junto al control (RF-5). `role="alert"` anuncia el error; mostrarlo nunca roba el foco.
- `<p id="weekly-goal-hint" class="goal-hint">Fija un objetivo semanal para ver tu progreso</p>` visible solo sin objetivo (RF-6).
- `<div id="weekly-goal-progress" hidden>` con:
  - `<p id="weekly-goal-progress-text">` — formato de RF-7: `«Esta semana: 120 de 300 min · faltan 180 min · 40 %»`.
  - `<div id="weekly-goal-bar" class="goal-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext=""><div id="weekly-goal-bar-fill" class="goal-bar-fill"></div></div>`
  - `<p id="weekly-goal-completed" class="goal-completed" role="status" hidden>¡Objetivo cumplido!</p>` (RF-9).

El total semanal existente (`week-minutes-value` en «esta semana») no se toca: sigue siendo solo el total, y el acumulado dentro del progreso solo aparece como parte del formato «Esta semana: X de Y min» de RF-7 (distinto del hero), con el mismo valor de `minutesThisWeek` — sin duplicar el elemento ni contradecirse.

### 4.2 Cableado (app.js, `initUI()`)

- Nuevos `getElementById`: `weekly-goal-input`, `save-weekly-goal`, `weekly-goal-error`, `weekly-goal-hint`, `weekly-goal-progress`, `weekly-goal-progress-text`, `weekly-goal-bar`, `weekly-goal-bar-fill`, `weekly-goal-completed` (todos con guarda `if (el)` como el resto).
- Al iniciar: `var weeklyGoal = loadWeeklyGoal();` y, una sola vez, campo = objetivo guardado o vacío (RF-2). Un objetivo corrupto o almacenamiento no disponible llegan como `null` → campo vacío e invitación (RF-14, RF-15).
- Guardado: flujo de 3.2 (botón e Intro comparten `guardarObjetivo()`). El error no se limpia al editar el texto ni al guardar sesiones, y `render()` no toca su elemento (3.3); solo lo limpia el siguiente guardado válido o quitar (RF-5). El fallo de persistencia (`saveWeeklyGoal` → `false`) no muestra aviso y no revierte la vista (RF-16). Ninguna rama mueve el foco (RF-1).
- Recálculo (RF-10): el `render()` existente ya se llama al cargar y tras guardar una sesión; se le suma el progreso del objetivo. Sin temporizadores ni listeners de sincronización: cambio de día/semana u otra pestaña se reflejarán en la próxima carga o recálculo (RF-10, RF-11).
- La variable de estado `weeklyGoal` vive solo en `initUI()`; las funciones puras reciben el valor como parámetro.

### 4.3 Estilos (styles.css)

- Foco visible: `input:focus-visible` y `button:focus-visible` con contorno de 3 px del azul bolígrafo `var(--biro)` y `outline-offset: 2px` (nuevo token en `:root`, p. ej. `--biro: #1447c4`); sustituye el foco actual de 2 px sin offset. El tono rotulador, si lo hubiera, queda solo para la racha.
- `.goal-controls`: fila flexible (label/campo/botón) con `flex-wrap` y huecos; los hijos llevan `min-width: 0` para no desbordar; a 375 px (y en el breakpoint existente ≤520 px) se apila a una columna; campo y botón con altura táctil mínima de 44 px.
- Fuente del campo del objetivo a 16 px (`#weekly-goal-input { font-size: 16px }`) como criterio medible de «sin zoom» al recibir el foco en móvil.
- `#weekly-goal-progress-text` con `overflow-wrap: anywhere` para que un objetivo enorme no desborde (el prefijo «Esta semana:» lo distingue del hero).
- `.goal-bar`: carril (`height: 12px`, fondo suave tipo `.heat-day.level-0`, `border-radius: 999px`, `overflow: hidden`); `.goal-bar-fill`: `height: 100%`, fondo `#2f6bff`, `width` fijado desde JS con la proporción exacta.
- `.goal-hint` e `#weekly-goal-completed` con colores de contraste ≥ 4,5:1 sobre blanco (p. ej. invitación en el tono funcionario actual de subtítulo `#55607a` en vez del `.muted` más claro, y cumplido en verde `#137333` negrita); se verifica numéricamente en §6.4, no a ojo.
- Error reutiliza `.error` existente.

## 5. Decisiones justificadas (con alternativa descartada)

1. **Clave propia para el objetivo** (`diario-estudio-objetivo-semanal`, número JSON) frente a guardarlo dentro del array de sesiones o en un objeto nuevo en la misma clave. *Descartada:* mezclarlo con las sesiones haría que un objetivo corrupto pasara por `normalizeSessions` (que lo descartaría o, peor, obligaría a cambiar el formato sagrado de las sesiones) y acoplaría la persistencia del objetivo a la del historial. Con clave propia, corrupto/no persistible nunca toca las sesiones (RF-14, RF-16) y no hay migración.
2. **Borrar la clave al quitar** (`removeItem`) frente a guardar `0` o `null`. *Descartada:* `0`/`null` serían valores «corruptos» permanentes que la lectura debe re-interpretar para siempre; borrar la clave hace que «sin objetivo» sea simplemente «no hay clave» o «no hay valor válido».
3. **Parseo estricto por dígitos + guarda de entero seguro** frente a `Number(text)`, `parseInt` o solo `isFinite`. *Descartadas:* `Number` acepta `300.0`, `1e2`, `+300`, `0x10` contra RF-3/RF-5; `parseInt` trunca y acepta prefijos (`300abc` → 300); `isFinite` acepta 10²¹, por encima de la frontera decidida. El regex de dígitos decide la forma; `Number` solo convierte y `Number.isSafeInteger` acota el valor.
4. **Campo `type="text"` con `inputmode="numeric"`** frente a `type="number"`. *Descartada:* el navegador sanea los `number` inválidos a cadena vacía (imposible conservar el texto tras error, RF-5) y permite `e`/signos que la spec rechaza; el juicio queda en una única función pura testeable.
5. **Porcentaje por aritmética entera exacta (`resto*2 >= objetivo`), mitades hacia arriba** frente a `round(acumulado/objetivo*100)` en flotante, truncar o mostrar decimales. *Descartada:* la división flotante puede fallar justo en las mitades exactas (57,5 %; 99,5 %) que RF-8 exige estables; truncar nunca subiría en las mitades; los decimales contradicen el formato entero de la spec.
6. **Barra y `aria-valuenow` con la proporción exacta** frente a usar el porcentaje entero mostrado. *Descartada:* RF-8 exige que la barra no pierda la proporción cuando el entero redondea a 0 % (objetivo enorme) ni que se llene antes de cumplir; el entero es solo para el texto y `aria-valuetext` da el contexto completo sin contradicción.
7. **Las funciones devuelven si persistió** (`loadWeeklyGoal` → valor/`null`; `saveWeeklyGoal` → booleano) frente a acceder a `localStorage` directamente en `initUI()`. *Descartada:* repetiría lógica no testeable en la UI, rompería el patrón existente con parámetro `storage` y haría imposible distinguir en tests el corrupto, el ausente y el no disponible (RF-14–RF-16).
8. **`calculateWeeklyGoalProgress` devuelve `null` sin objetivo válido** frente a devolver ceros. *Descartada:* un objeto con ceros invita a pintar «0 de 0 min · 0 %» o a dividir por cero; `null` fuerza la rama sin objetivo de RF-6 en un solo lugar (y el `null` por `today` inválido queda documentado como defensivo e inalcanzable).
9. **Botón con clic e Intro en el campo, misma acción** frente a enviar un formulario, guardar al perder el foco o dar a Intro comportamiento distinto. *Descartadas:* RF-1 prohíbe el efecto al salir del campo; un `submit` recargaría. Un handler compartido con `preventDefault` en Intro es la acción explícita mínima (decisión 5).
10. **Foco azul bolígrafo (`--biro`, 3 px + offset)** frente al foco actual de 2 px o a un amarillo. *Descartada:* el bolígrafo es el color de acción ya presente (botones/barra) y el contorno con offset se ve sobre fondos claros y oscuros; el rotulador queda reservado a la racha.

## 6. Estrategia de tests (`node --test`, tests primero, en rojo)

Solo se añaden tests en `tests/app.test.js`, con el patrón existente (`node:test`, `assert/strict`, almacenamiento falso con `getItem`/`setItem`/`removeItem`). Ningún paquete nuevo.

### 6.1 Parseo de la entrada e `isValidWeeklyGoal` — RF-3, RF-4, RF-5, RF-14

- Válidos: `'300'` → set 300; `' 300 '` → set 300 (recorte); `'0300'` → set 300 (normalización); `'9007199254740991'` → set (frontera exacta del máximo admitido).
- Quitar: `''`, `'   '`, `'0'`, `'000'`, `'-0'`, `' -0 '` (recorte → exactamente `'-0'`) → clear.
- Error: `'-5'`, `'-00'`, `'-0.0'`, `'300.0'`, `'300,5'`, `'0.0'`, `'1e2'`, `'+300'`, `'+0'`, `'0x10'`, `'300abc'`, `'abc'`, `'Infinity'`, `'3 00'`, `'3\t00'` (tabulador interno), `'9007199254740993'` (por encima del máximo seguro), `'1'` seguido de 21 ceros (10²¹), y no-strings: `null`, `undefined`, `true`, `300`, `{}`, `[]`.
- `isValidWeeklyGoal` directo: `true` solo para enteros positivos seguros (p. ej. 1, 300, 9007199254740991); `false` para `null`, `0`, `-5`, `300.5`, `'300'`, `true`, `NaN`, `Infinity`, `{}` y `9007199254740992`.

### 6.2 Cálculo del progreso — RF-6–RF-9, RF-11–RF-13

Con `today` fijo y sesiones construidas con `s()`:

- Sin objetivo válido (`null`, `0`, `-5`, `300.5`, `'300'`) → `null` (RF-6/RF-7). `today` inválido → `null` defensivo (documentado como inalcanzable desde la UI, §2.3).
- Acumulado lunes→hoy reutilizando `minutesThisWeek`: domingo anterior fuera, lunes dentro, hoy dentro, futuro fuera —incluida una sesión de **mañana dentro de la misma semana** además de la futura lejana— (RF-11, RF-12); varias sesiones el mismo día suman (RF-13); hoy lunes solo cuenta el lunes; sin sesiones → acumulado 0, restantes = objetivo, 0 %.
- Porcentaje exacto y bordes: `120/300` → 40 %; `23/40` → 58 %; `199/200` → `percent: 100`, `completed: false`, `barRatio: 0.995`; `1/200` (0,5 %) → 1 % con `barRatio` 0.005; `1/1000` → 0 % con `barRatio` 0.001 (RF-8).
- Cumplido: `300/300` y `350/300` → `completed: true`, `percent: 100`, `barRatio: 1`, `remainingMinutes: 0`, `accumulatedMinutes: 350` real (RF-7, RF-9). El 100 % por redondeo no marca `completed` (RF-8/RF-9).

### 6.3 Persistencia — RF-2, RF-14, RF-15, RF-16

Con almacenamiento falso (y variantes que lanzan):

- Round-trip: guardar 300 → cargar 300; guardar `null` → la clave desaparece y cargar → `null` (RF-3, RF-4). La clave escrita es `WEEKLY_GOAL_STORAGE_KEY` y nunca la de sesiones.
- Ausente/no disponible: sin clave → `null`; `getItem` que lanza → `null` sin lanzar (RF-15).
- Corrupto (manda el valor ya interpretado, §2.4): valores crudos `'0'`, `'-5'`, `'300.5'`, `'"300"'`, `'true'`, `'{}'`, `'[]'`, `'null'`, `'{roto'`, `''` (cadena vacía cruda) y `'1e999'` (→ `Infinity`) → `null` sin lanzar (RF-14). En cambio `'300.0'` y `'1e2'` crudos se interpretan como el entero 300 y cargan como 300 (indistinguibles tras parsear). Tras guardar un válido encima de un corrupto, cargar devuelve el válido; y **corrupto → quitar** (`saveWeeklyGoal(null, fake)`) devuelve `true` y deja cargar en `null` (RF-14).
- Contrato de escritura: `saveWeeklyGoal` con inválido no nulo (`0`, `-5`, `300.5`, `'300'`, `{}`, 9007199254740992) no escribe nada y devuelve `false`; con un falso mínimo **sin `removeItem`**, guardar `null` devuelve `false` sin lanzar (RF-16).
- Escritura rechazada: `setItem`/`removeItem` que lanzan (o sin almacenamiento) → `saveWeeklyGoal` devuelve `false` sin lanzar (RF-16).
- No interferencia: con sesiones previas en el almacenamiento falso, guardar/quitar/corromper el objetivo deja `loadSessions` intacto (RF-14, RF-16).

### 6.4 Fechas locales (trazabilidad con la skill `local-dates`)

- Ya existe el test `formatLocalDate usa la hora local, no UTC` (sesión a las 00:30): cuenta en el día local.
- Añadir regresión: `addDays('2026-03-29', 1) === '2026-03-30'` y `addDays('2026-10-25', 1) === '2026-10-26'` (cambio de hora de marzo/octubre sin salto ni repetición), y que el lunes de la semana de esas fechas se halla con `startOfWeekMonday` en hora local.
- En T10, `grep` sobre `app.js` de patrones prohibidos: `toISOString()`, `new Date(` seguido de un literal `"AAAA-MM-DD"`, y `86400000`.

### 6.5 Verificación manual en el navegador (tarea final, Chrome DevTools o apertura directa)

- RF-1: escribir en el campo y salir de él no cambia el progreso; solo el botón «Guardar objetivo» y pulsar Intro dentro del campo aplican (misma acción, sin recarga), y el foco permanece donde estaba en éxito y en error.
- RF-2: fijar objetivo, recargar → el campo lo muestra; sin objetivo → campo vacío e invitación exacta de RF-6.
- RF-5 + accesibilidad: `300.0` y `-5` muestran el mensaje exacto con el campo en `aria-invalid` y asociado por `aria-describedby`, anunciado por el árbol de accesibilidad como alerta **sin robar el foco**; conservan el texto y el objetivo previo (o el estado sin objetivo); editar sin guardar no lo borra; un guardado válido posterior sí. **Guardar una sesión con el error del objetivo presente: el error sigue visible e intacto** (RF-5).
- RF-6: sin objetivo y con error a la vez, invitación y error coexisten junto al campo, asociados ambos por `aria-describedby`, con ese orden visible a 375 px; sin mensaje de cumplimiento.
- RF-4/RF-9/RF-3: vacío/`0`/`-0` quita y vuelve RF-6; bajar el objetivo por debajo del acumulado muestra «¡Objetivo cumplido!» (role="status" en el árbol; 100 %, barra llena, restantes 0) conservando el acumulado real al superarlo; el 99,5 % (199/200) muestra 100 % **sin** mensaje de cumplimiento.
- Barra exacta: con objetivo enorme (p. ej. 1000 min y 1 min acumulado), medir en DevTools el ancho computado del relleno frente al carril: la proporción es `barRatio` (0,001), no 0 ni el 0 % entero — sin juzgar a ojo. En el árbol, `aria-valuenow` es la proporción exacta 0–100 (0.1) y `aria-valuetext` lleva el contexto completo («1 de 1000 min, 0 %»).
- RF-10/RF-11: guardar una sesión recalcula; abrir otra pestaña, cambiar el objetivo allí y volver sin recargar no actualiza en vivo, pero recargar sí muestra el nuevo valor.
- RF-12: una sesión futura —también la de mañana dentro de la misma semana— no mueve el progreso.
- RF-14 en UI: con el objetivo guardado corrupto a mano, las sesiones válidas siguen visibles y la página funciona sin errores de consola ni aviso; fijar/quitar funciona encima.
- RF-15/RF-16 con DevTools: en la consola, sustituir `Storage.prototype.getItem`, `setItem` y `removeItem` para que lancen; recargar → estado sin objetivo sin romperse; fijar y quitar un objetivo → la vista lo aplica; restaurar después (borrar las sustituciones/recargar sin ellas) y comprobar que la persistencia vuelve a funcionar.
- Móvil 375 px: control, botón, invitación/error y textos visibles, utilizables y en orden, sin zoom al enfocar el campo (fuente ≥16 px), sin desbordamiento horizontal de la página por los elementos nuevos (el scroll interno del mapa no cuenta) y sin desbordar el texto de progreso con un objetivo enorme.
- Contraste: invitación y «¡Objetivo cumplido!» ≥ 4,5:1 sobre su fondo (medido, no a ojo).
- Consola sin errores en todo el flujo, incluida la visita con objetivo corrupto.

## 7. Cobertura RF → partes del plan

- RF-1 acción explícita (botón e Intro): §3.2, §4.2, decisión 9.
- RF-2 campo inicial: §2.4, §4.2.
- RF-3 válido acotado: §2.1, §2.2, §2.4, §3.2.
- RF-4 quitar: §2.1, §2.4, §3.2.
- RF-5 error y anuncios: §2.1, §1 (mensaje), §3.2, §4.1–§4.2.
- RF-6 sin objetivo: §3.3, §4.1.
- RF-7 textos con prefijo: §3.3, §4.1.
- RF-8 porcentaje exacto/barra accesible: §2.3, §3.1, decisiones 5–6.
- RF-9 cumplido: §2.3, §3.3, §4.1.
- RF-10 recálculo: §3.3, §4.2.
- RF-11 semana nueva: §2.3 (vía `minutesThisWeek`) + §4.2.
- RF-12 futuras (también mañana): §2.3 (vía `minutesThisWeek`).
- RF-13 mismo día: §2.3 (vía `minutesThisWeek`).
- RF-14 corrupto (manda el valor interpretado): §2.2, §2.4, decisión 1.
- RF-15 no disponible al cargar: §2.4, §6.5.
- RF-16 escritura rechazada: §2.4, §3.2, decisión 7, §6.5.

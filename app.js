/*
 * Diario de Estudio — HTML, CSS y JavaScript puros (sin frameworks ni build).
 * Funciona abriendo index.html con doble clic (file://).
 *
 * La lógica de fechas/cálculos son funciones puras (reciben "hoy" como
 * parámetro, sin DOM ni localStorage) para poder probarlas con node --test.
 * Ver docs/constitution.md y la skill local-dates.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'diario-estudio-sesiones';

  // Objetivo semanal (spec 002): clave propia, separada de la de sesiones,
  // para que un objetivo corrupto o no persistible nunca toque el historial.
  var WEEKLY_GOAL_STORAGE_KEY = 'diario-estudio-objetivo-semanal';
  var WEEKLY_GOAL_ERROR_MESSAGE =
    'Introduce un objetivo válido: un número entero de minutos mayor que 0, o deja el campo vacío o escribe 0 para quitarlo';
  var MAX_SAFE_WEEKLY_GOAL_MINUTES = 9007199254740991;

  /* ---------- Fechas locales (nunca UTC) ---------- */

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  // "AAAA-MM-DD" a partir de la fecha LOCAL del Date dado.
  // Nunca uses toISOString(): devuelve la fecha en UTC y puede cambiar el día.
  function formatLocalDate(date) {
    return (
      date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate())
    );
  }

  function todayLocalString(now) {
    return formatLocalDate(now instanceof Date ? now : new Date());
  }

  // "AAAA-MM-DD" -> Date local. Nunca new Date("AAAA-MM-DD"): se interpreta en UTC.
  function parseLocalDate(text) {
    if (typeof text !== 'string') return null;
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!match) return null;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    var date = new Date(year, month - 1, day);
    // Rechaza fechas imposibles (p. ej. 2026-02-31) que Date "arregla" cambiando el día.
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }
    return date;
  }

  function isValidDateString(text) {
    return parseLocalDate(text) !== null;
  }

  // Suma/resta días con setDate: 24 h no siempre es un día (cambio de hora).
  function addDays(dateString, amount) {
    var date = parseLocalDate(dateString);
    if (!date) return null;
    date.setDate(date.getDate() + amount);
    return formatLocalDate(date);
  }

  function startOfWeekMonday(dateString) {
    var date = parseLocalDate(dateString);
    if (!date) return null;
    var offset = (date.getDay() + 6) % 7; // lunes = 0
    date.setDate(date.getDate() - offset);
    return formatLocalDate(date);
  }

  /* ---------- Sesiones: validación y limpieza ---------- */

  function validateSessionInput(input) {
    var errors = [];
    var date = input && typeof input.date === 'string' ? input.date.trim() : '';
    var topic = input && typeof input.topic === 'string' ? input.topic.trim() : '';
    var minutes = input ? Number(input.minutes) : NaN;

    if (!isValidDateString(date)) errors.push('La fecha no es válida.');
    if (!topic) errors.push('El tema es obligatorio.');
    if (!Number.isFinite(minutes) || minutes <= 0) {
      errors.push('Los minutos deben ser un número mayor que 0.');
    }
    if (errors.length > 0) return { ok: false, errors: errors, session: null };
    return { ok: true, errors: [], session: { date: date, topic: topic, minutes: minutes } };
  }

  // Deja solo sesiones con forma válida {date, topic, minutes}; el resto se descarta.
  function normalizeSessions(raw) {
    if (!Array.isArray(raw)) return [];
    var result = [];
    raw.forEach(function (item) {
      if (!item || typeof item !== 'object') return;
      var checked = validateSessionInput(item);
      if (checked.ok) result.push(checked.session);
    });
    return result;
  }

  /* ---------- Objetivo semanal (spec 002) ---------- */

  // Única definición de objetivo válido: entero positivo seguro (y finito).
  function isValidWeeklyGoal(value) {
    return (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      Number.isSafeInteger(value) &&
      value > 0
    );
  }

  // Juzga el texto del campo: fijar, quitar o error (sin tocar la vista).
  // La forma se decide con regex ANTES de Number(): Number aceptaría
  // '300.0', '1e2', '+300' o '0x10', y parseInt aceptaría prefijos ('300abc').
  function parseWeeklyGoalInput(text) {
    if (typeof text !== 'string') return { status: 'error' };
    var t = text.trim();
    if (t === '' || t === '-0') return { status: 'clear' };
    if (!/^[0-9]+$/.test(t)) return { status: 'error' };
    var n = Number(t);
    if (n === 0) return { status: 'clear' }; // '0', '000': solo ceros
    if (isValidWeeklyGoal(n)) return { status: 'set', goalMinutes: n };
    return { status: 'error' }; // por encima del entero seguro o no finito
  }

  /* ---------- Racha y estadísticas (funciones puras) ---------- */

  function uniqueStudyDays(sessions, today) {
    var days = {};
    normalizeSessions(sessions).forEach(function (s) {
      if (s.date <= today) days[s.date] = true; // las futuras no suman
    });
    return Object.keys(days).sort();
  }

  // Racha actual: días consecutivos con sesión que terminan hoy.
  // Si hoy aún no hay sesión pero ayer sí, la racha sigue viva (cuenta hasta ayer).
  function calculateStreak(sessions, today) {
    if (!isValidDateString(today)) return 0;
    var days = uniqueStudyDays(sessions, today);
    var studied = {};
    days.forEach(function (d) { studied[d] = true; });

    var cursor = today;
    if (!studied[cursor]) cursor = addDays(cursor, -1);
    var streak = 0;
    while (studied[cursor]) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  // Mejor racha: la seguidilla más larga de días consecutivos (hasta hoy).
  function calculateBestStreak(sessions, today) {
    if (!isValidDateString(today)) return 0;
    var days = uniqueStudyDays(sessions, today);
    var best = 0;
    var run = 0;
    var previous = null;
    days.forEach(function (day) {
      run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1;
      if (run > best) best = run;
      previous = day;
    });
    return best;
  }

  function minutesInRange(sessions, from, to) {
    var total = 0;
    normalizeSessions(sessions).forEach(function (s) {
      if (s.date >= from && s.date <= to) total += s.minutes;
    });
    return total;
  }

  function minutesThisWeek(sessions, today) {
    var monday = startOfWeekMonday(today);
    if (!monday) return 0;
    return minutesInRange(sessions, monday, today);
  }

  // Progreso hacia el objetivo semanal (spec 002): null sin objetivo válido
  // (o con today inválido, guarda defensiva). El porcentaje entero se calcula
  // con aritmética exacta sobre el resto, nunca redondeando el cociente
  // flotante: en las mitades exactas (57,5 %, 99,5 %) ese cociente puede caer mal.
  function calculateWeeklyGoalProgress(sessions, goalMinutes, today) {
    if (!isValidWeeklyGoal(goalMinutes) || !isValidDateString(today)) return null;
    var accumulatedMinutes = minutesThisWeek(sessions, today);
    var numerator = accumulatedMinutes * 100;
    var percent = Math.floor(numerator / goalMinutes);
    var remainder = numerator % goalMinutes;
    if (remainder * 2 >= goalMinutes) percent += 1; // mitades hacia arriba
    percent = Math.min(Math.max(percent, 0), 100); // tope DESPUÉS de redondear
    return {
      goalMinutes: goalMinutes,
      accumulatedMinutes: accumulatedMinutes,
      remainingMinutes: Math.max(goalMinutes - accumulatedMinutes, 0),
      percent: percent,
      barRatio: Math.min(Math.max(accumulatedMinutes / goalMinutes, 0), 1),
      completed: accumulatedMinutes >= goalMinutes,
    };
  }

  function studyDaysThisMonth(sessions, today) {
    if (!isValidDateString(today)) return 0;
    var monthPrefix = today.slice(0, 7);
    return uniqueStudyDays(sessions, today).filter(function (d) {
      return d.slice(0, 7) === monthPrefix;
    }).length;
  }

  /* ---------- Mapa de calor (spec 001) ---------- */

  function heatLevel(minutes) {
    if (minutes <= 0) return 0;
    if (minutes <= 30) return 1;
    if (minutes <= 60) return 2;
    if (minutes <= 90) return 3;
    return 4;
  }

  // Semanas (completas, lunes→domingo) hasta la semana actual.
  // Las celdas futuras (después de hoy) van con future=true y level 0.
  function buildHeatmap(sessions, today, weeks) {
    var totalWeeks = typeof weeks === 'number' && weeks > 0 ? Math.floor(weeks) : 12;
    var lastMonday = startOfWeekMonday(today);
    if (!lastMonday) return { weeks: [], start: null, end: today };
    var firstMonday = addDays(lastMonday, -(totalWeeks - 1) * 7);

    var byDay = {};
    normalizeSessions(sessions).forEach(function (s) {
      byDay[s.date] = (byDay[s.date] || 0) + s.minutes;
    });

    var result = [];
    for (var w = 0; w < totalWeeks; w += 1) {
      var days = [];
      for (var d = 0; d < 7; d += 1) {
        var dateText = addDays(firstMonday, w * 7 + d);
        var minutes = byDay[dateText] || 0;
        var future = dateText > today;
        days.push({
          date: dateText,
          minutes: future ? 0 : minutes,
          level: future ? 0 : heatLevel(minutes),
          future: future,
        });
      }
      result.push({ days: days });
    }
    return { weeks: result, start: firstMonday, end: today };
  }

  /* ---------- Persistencia (localStorage) ---------- */

  function defaultStorage() {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (e) {
      return null;
    }
  }

  function loadSessions(storage) {
    var store = storage || defaultStorage();
    if (!store) return [];
    try {
      var raw = store.getItem(STORAGE_KEY);
      if (!raw) return [];
      return normalizeSessions(JSON.parse(raw));
    } catch (e) {
      return [];
    }
  }

  function saveSessions(sessions, storage) {
    var store = storage || defaultStorage();
    if (!store) return false;
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(normalizeSessions(sessions)));
      return true;
    } catch (e) {
      return false;
    }
  }

  // Objetivo guardado -> entero válido o null. Manda el valor ya interpretado
  // (JSON.parse): '300.0'/'1e2' crudos son el entero 300/100 y valen; cualquier
  // otro valor (0, negativos, decimales, texto, objetos, Infinity…) es sin
  // objetivo, sin lanzar ni avisar (RF-14/RF-15).
  function loadWeeklyGoal(storage) {
    var store = storage || defaultStorage();
    if (!store) return null;
    try {
      var raw = store.getItem(WEEKLY_GOAL_STORAGE_KEY);
      if (raw === null || raw === undefined || raw === '') return null;
      var parsed = JSON.parse(raw);
      return isValidWeeklyGoal(parsed) ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  // true si persistió. null borra la clave; un inválido no nulo no escribe
  // nada. Sin almacenamiento o con cualquier fallo -> false, nunca lanza (RF-16).
  function saveWeeklyGoal(goalMinutes, storage) {
    var store = storage || defaultStorage();
    if (!store) return false;
    if (goalMinutes !== null && !isValidWeeklyGoal(goalMinutes)) return false;
    try {
      if (goalMinutes === null) {
        store.removeItem(WEEKLY_GOAL_STORAGE_KEY);
      } else {
        store.setItem(WEEKLY_GOAL_STORAGE_KEY, JSON.stringify(goalMinutes));
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    WEEKLY_GOAL_STORAGE_KEY: WEEKLY_GOAL_STORAGE_KEY,
    WEEKLY_GOAL_ERROR_MESSAGE: WEEKLY_GOAL_ERROR_MESSAGE,
    MAX_SAFE_WEEKLY_GOAL_MINUTES: MAX_SAFE_WEEKLY_GOAL_MINUTES,
    formatLocalDate: formatLocalDate,
    todayLocalString: todayLocalString,
    parseLocalDate: parseLocalDate,
    isValidDateString: isValidDateString,
    addDays: addDays,
    startOfWeekMonday: startOfWeekMonday,
    validateSessionInput: validateSessionInput,
    normalizeSessions: normalizeSessions,
    parseWeeklyGoalInput: parseWeeklyGoalInput,
    isValidWeeklyGoal: isValidWeeklyGoal,
    calculateStreak: calculateStreak,
    calculateBestStreak: calculateBestStreak,
    minutesInRange: minutesInRange,
    minutesThisWeek: minutesThisWeek,
    calculateWeeklyGoalProgress: calculateWeeklyGoalProgress,
    studyDaysThisMonth: studyDaysThisMonth,
    heatLevel: heatLevel,
    buildHeatmap: buildHeatmap,
    loadSessions: loadSessions,
    saveSessions: saveSessions,
    loadWeeklyGoal: loadWeeklyGoal,
    saveWeeklyGoal: saveWeeklyGoal,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.DiaryLogic = api;

  /* ---------- Interfaz (solo en el navegador) ---------- */

  function initUI() {
    var form = document.getElementById('session-form');
    var dateInput = document.getElementById('date-input');
    var topicInput = document.getElementById('topic-input');
    var minutesInput = document.getElementById('minutes-input');
    var errorBox = document.getElementById('form-error');
    var list = document.getElementById('sessions-list');
    var emptyState = document.getElementById('empty-state');
    var streakValue = document.getElementById('streak-value');
    var streakLabel = document.getElementById('streak-label');
    var bestValue = document.getElementById('best-streak-value');
    var weekValue = document.getElementById('week-minutes-value');
    var monthValue = document.getElementById('month-days-value');
    var heatmapEl = document.getElementById('heatmap');
    var goalInput = document.getElementById('weekly-goal-input');
    var saveGoalButton = document.getElementById('save-weekly-goal');
    var goalError = document.getElementById('weekly-goal-error');
    var goalHint = document.getElementById('weekly-goal-hint');
    var goalProgress = document.getElementById('weekly-goal-progress');
    var goalProgressText = document.getElementById('weekly-goal-progress-text');
    var goalBar = document.getElementById('weekly-goal-bar');
    var goalBarFill = document.getElementById('weekly-goal-bar-fill');
    var goalCompleted = document.getElementById('weekly-goal-completed');
    if (!form || !list) return;

    var sessions = loadSessions();
    var weeklyGoal = loadWeeklyGoal(); // una sola vez al iniciar (RF-2)
    if (goalInput) goalInput.value = weeklyGoal ? String(weeklyGoal) : '';

    // aria-describedby: la invitación mientras es visible y el error si existe.
    function syncGoalDescription() {
      if (!goalInput) return;
      var ids = [];
      if (goalHint && !goalHint.hidden) ids.push('weekly-goal-hint');
      if (goalError && !goalError.hidden) ids.push('weekly-goal-error');
      if (ids.length > 0) goalInput.setAttribute('aria-describedby', ids.join(' '));
      else goalInput.removeAttribute('aria-describedby');
    }

    // Única acción de guardado: botón «Guardar objetivo» e Intro en el campo.
    // Nunca al escribir ni al salir del campo, y ninguna rama mueve el foco.
    function attemptSaveGoal() {
      if (!goalInput) return;
      var resultado = parseWeeklyGoalInput(goalInput.value);
      if (resultado.status === 'error') {
        // Error: se conserva el texto y el objetivo previo; no se recalcula.
        if (goalError) {
          goalError.textContent = WEEKLY_GOAL_ERROR_MESSAGE;
          goalError.hidden = false;
        }
        goalInput.setAttribute('aria-invalid', 'true');
        syncGoalDescription();
        return;
      }
      if (goalError) {
        goalError.hidden = true;
        goalError.textContent = '';
      }
      goalInput.removeAttribute('aria-invalid');
      var nuevoObjetivo = resultado.status === 'set' ? resultado.goalMinutes : null;
      saveWeeklyGoal(nuevoObjetivo); // si no persistió, la vista aplica igual (RF-16)
      weeklyGoal = nuevoObjetivo;
      goalInput.value = nuevoObjetivo ? String(nuevoObjetivo) : '';
      syncGoalDescription();
      render();
    }

    function render() {
      var today = todayLocalString(new Date());
      var sorted = sessions
        .map(function (s, i) { return { s: s, i: i }; })
        .sort(function (a, b) {
          if (a.s.date !== b.s.date) return a.s.date < b.s.date ? 1 : -1;
          return b.i - a.i;
        })
        .map(function (x) { return x.s; });

      var currentStreak = calculateStreak(sessions, today);
      if (streakValue) streakValue.textContent = String(currentStreak);
      if (streakLabel) streakLabel.textContent = currentStreak === 1 ? 'día de racha' : 'días de racha';
      if (bestValue) bestValue.textContent = String(calculateBestStreak(sessions, today));
      if (weekValue) weekValue.textContent = minutesThisWeek(sessions, today) + ' min';
      if (monthValue) monthValue.textContent = String(studyDaysThisMonth(sessions, today));

      list.innerHTML = '';
      sorted.forEach(function (s) {
        var li = document.createElement('li');
        li.className = 'session';

        var when = document.createElement('span');
        when.className = 'session-date';
        var parsed = parseLocalDate(s.date);
        when.textContent = parsed
          ? parsed.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
          : s.date;

        var topic = document.createElement('span');
        topic.className = 'session-topic';
        topic.textContent = s.topic;

        var mins = document.createElement('span');
        mins.className = 'session-minutes';
        mins.textContent = s.minutes + ' min';

        li.appendChild(when);
        li.appendChild(topic);
        li.appendChild(mins);
        list.appendChild(li);
      });

      if (emptyState) emptyState.hidden = sorted.length > 0;

      if (heatmapEl) {
        var heat = buildHeatmap(sessions, today, 12);
        var studiedDays = 0;
        heat.weeks.forEach(function (week) {
          week.days.forEach(function (cell) { if (cell.level > 0) studiedDays += 1; });
        });
        heatmapEl.setAttribute(
          'aria-label',
          'Mapa de calor de las últimas 12 semanas: ' + studiedDays + (studiedDays === 1 ? ' día estudiado' : ' días estudiados')
        );
        heatmapEl.innerHTML = '';
        heat.weeks.forEach(function (week) {
          var col = document.createElement('div');
          col.className = 'heat-week';
          week.days.forEach(function (cell) {
            var dayEl = document.createElement('span');
            dayEl.className = 'heat-day level-' + cell.level + (cell.future ? ' future' : '');
            dayEl.title = cell.date + ' — ' + cell.minutes + ' min';
            col.appendChild(dayEl);
          });
          heatmapEl.appendChild(col);
        });
      }

      // Progreso del objetivo semanal. render() no toca el campo del objetivo
      // ni el elemento de error (la permanencia del error es RF-5).
      var progress = calculateWeeklyGoalProgress(sessions, weeklyGoal, today);
      if (goalHint) goalHint.hidden = progress !== null;
      if (goalProgress) goalProgress.hidden = progress === null;
      if (progress === null) {
        if (goalProgressText) goalProgressText.textContent = '';
        if (goalCompleted) goalCompleted.hidden = true;
      } else {
        if (goalProgressText) {
          goalProgressText.textContent =
            'Esta semana: ' + progress.accumulatedMinutes + ' de ' + progress.goalMinutes +
            ' min · faltan ' + progress.remainingMinutes + ' min · ' + progress.percent + ' %';
        }
        if (goalBarFill) goalBarFill.style.width = progress.barRatio * 100 + '%';
        if (goalBar) {
          goalBar.setAttribute('aria-valuenow', String(progress.barRatio * 100));
          goalBar.setAttribute(
            'aria-valuetext',
            progress.accumulatedMinutes + ' de ' + progress.goalMinutes +
              ' min, ' + progress.percent + ' %'
          );
        }
        if (goalCompleted) goalCompleted.hidden = !progress.completed;
      }
      syncGoalDescription();
    }

    dateInput.value = todayLocalString(new Date());

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var checked = validateSessionInput({
        date: dateInput.value,
        topic: topicInput.value,
        minutes: minutesInput.value,
      });
      if (!checked.ok) {
        errorBox.textContent = checked.errors.join(' ');
        errorBox.hidden = false;
        var firstInvalid = !isValidDateString(dateInput.value.trim())
          ? dateInput
          : (!topicInput.value.trim() ? topicInput : minutesInput);
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      errorBox.hidden = true;
      errorBox.textContent = '';
      sessions.push(checked.session);
      saveSessions(sessions);
      topicInput.value = '';
      minutesInput.value = '';
      dateInput.value = todayLocalString(new Date());
      topicInput.focus();
      render();
    });

    // Guardar el objetivo: solo clic en el botón e Intro dentro del campo.
    if (saveGoalButton) saveGoalButton.addEventListener('click', attemptSaveGoal);
    if (goalInput) {
      goalInput.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
          event.preventDefault(); // sin recarga ni envío de formulario
          attemptSaveGoal();
        }
      });
    }

    render();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initUI);
    } else {
      initUI();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

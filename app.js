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

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    formatLocalDate: formatLocalDate,
    todayLocalString: todayLocalString,
    parseLocalDate: parseLocalDate,
    isValidDateString: isValidDateString,
    addDays: addDays,
    startOfWeekMonday: startOfWeekMonday,
    validateSessionInput: validateSessionInput,
    normalizeSessions: normalizeSessions,
    calculateStreak: calculateStreak,
    calculateBestStreak: calculateBestStreak,
    minutesInRange: minutesInRange,
    minutesThisWeek: minutesThisWeek,
    studyDaysThisMonth: studyDaysThisMonth,
    heatLevel: heatLevel,
    buildHeatmap: buildHeatmap,
    loadSessions: loadSessions,
    saveSessions: saveSessions,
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
    var bestValue = document.getElementById('best-streak-value');
    var weekValue = document.getElementById('week-minutes-value');
    var monthValue = document.getElementById('month-days-value');
    var heatmapEl = document.getElementById('heatmap');
    if (!form || !list) return;

    var sessions = loadSessions();

    function render() {
      var today = todayLocalString(new Date());
      var sorted = sessions
        .map(function (s, i) { return { s: s, i: i }; })
        .sort(function (a, b) {
          if (a.s.date !== b.s.date) return a.s.date < b.s.date ? 1 : -1;
          return b.i - a.i;
        })
        .map(function (x) { return x.s; });

      if (streakValue) streakValue.textContent = String(calculateStreak(sessions, today));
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

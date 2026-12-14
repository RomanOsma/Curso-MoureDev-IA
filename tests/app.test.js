const { test } = require('node:test');
const assert = require('node:assert/strict');
const Diary = require('../app.js');

const TODAY = '2026-12-13'; // domingo (hora local, texto plano AAAA-MM-DD)
const s = (date, minutes = 30, topic = 'Tema') => ({ date, topic, minutes });

/* ---------- Fechas locales ---------- */

test('formatLocalDate usa la hora local, no UTC', () => {
  const d = new Date(2026, 0, 5, 0, 30); // 00:30 local: en UTC aún sería el día anterior en España
  assert.equal(Diary.formatLocalDate(d), '2026-01-05');
});

test('parseLocalDate: new Date(año, mes-1, día), nunca UTC', () => {
  const d = Diary.parseLocalDate('2026-12-13');
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 13);
  assert.equal(Diary.formatLocalDate(d), '2026-12-13');
});

test('parseLocalDate rechaza fechas imposibles o mal formadas', () => {
  assert.equal(Diary.parseLocalDate('2026-02-31'), null);
  assert.equal(Diary.parseLocalDate('13/12/2026'), null);
  assert.equal(Diary.parseLocalDate(''), null);
  assert.equal(Diary.parseLocalDate(null), null);
});

test('addDays cruza fin de mes/año con setDate', () => {
  assert.equal(Diary.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(Diary.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(Diary.addDays('nope', 1), null);
});

test('startOfWeekMonday: el lunes es el primer día', () => {
  assert.equal(Diary.startOfWeekMonday('2026-12-13'), '2026-12-07'); // domingo -> lunes anterior
  assert.equal(Diary.startOfWeekMonday('2026-12-07'), '2026-12-07'); // lunes -> él mismo
});

test('addDays/startOfWeekMonday en el cambio de hora de 2026 (regresión local-dates)', () => {
  assert.equal(Diary.addDays('2026-03-28', 1), '2026-03-29'); // último domingo de marzo
  assert.equal(Diary.addDays('2026-03-29', 1), '2026-03-30');
  assert.equal(Diary.addDays('2026-10-25', 1), '2026-10-26'); // último domingo de octubre
  assert.equal(Diary.startOfWeekMonday('2026-03-29'), '2026-03-23');
  assert.equal(Diary.startOfWeekMonday('2026-10-25'), '2026-10-19');
});

/* ---------- Validación / normalización ---------- */

test('validateSessionInput: tema obligatorio y minutos > 0', () => {
  assert.equal(Diary.validateSessionInput({ date: TODAY, topic: '  ', minutes: 30 }).ok, false);
  assert.equal(Diary.validateSessionInput({ date: TODAY, topic: 'X', minutes: 0 }).ok, false);
  assert.equal(Diary.validateSessionInput({ date: TODAY, topic: 'X', minutes: 'abc' }).ok, false);
  assert.equal(Diary.validateSessionInput({ date: '2026-13-01', topic: 'X', minutes: 10 }).ok, false);
  const good = Diary.validateSessionInput({ date: TODAY, topic: '  Fracciones ', minutes: '45' });
  assert.equal(good.ok, true);
  assert.deepEqual(good.session, { date: TODAY, topic: 'Fracciones', minutes: 45 });
});

test('normalizeSessions descarta elementos inválidos sin lanzar', () => {
  const clean = Diary.normalizeSessions([s(TODAY), { date: 'bad' }, null, 42, s('2026-12-12', 10)]);
  assert.equal(clean.length, 2);
  assert.deepEqual(Diary.normalizeSessions('nope'), []);
});

/* ---------- Racha actual ---------- */

test('racha: hoy+ayer+anteayer = 3', () => {
  const sessions = [s('2026-12-11'), s('2026-12-12'), s(TODAY)];
  assert.equal(Diary.calculateStreak(sessions, TODAY), 3);
});

test('racha: si hoy no hay sesión pero ayer sí, sigue viva', () => {
  const sessions = [s('2026-12-11'), s('2026-12-12')];
  assert.equal(Diary.calculateStreak(sessions, TODAY), 2);
});

test('racha: un hueco la corta', () => {
  const sessions = [s('2026-12-10'), s(TODAY)]; // falta el 12... y el 11,12 -> solo hoy
  const sessions2 = [s('2026-12-10'), s('2026-12-11'), s(TODAY)]; // falta el 12
  assert.equal(Diary.calculateStreak(sessions, TODAY), 1);
  assert.equal(Diary.calculateStreak(sessions2, TODAY), 1);
});

test('racha: varias sesiones el mismo día cuentan como un día', () => {
  const sessions = [s(TODAY, 10), s(TODAY, 20), s(TODAY, 15)];
  assert.equal(Diary.calculateStreak(sessions, TODAY), 1);
});

test('racha: las fechas futuras no suman ni rompen', () => {
  const sessions = [s('2026-12-12'), s('2026-12-25')];
  assert.equal(Diary.calculateStreak(sessions, TODAY), 1);
});

test('racha: sin sesiones = 0', () => {
  assert.equal(Diary.calculateStreak([], TODAY), 0);
});

/* ---------- Mejor racha, semana y mes ---------- */

test('mejor racha: la seguidilla más larga (ignorando futuras)', () => {
  const sessions = [
    s('2026-12-01'), s('2026-12-02'), s('2026-12-03'), s('2026-12-04'), // 4
    s('2026-12-11'), s(TODAY), // 11 y 13 no son consecutivos: rachas de 1
    s('2026-12-20'), s('2026-12-21'), s('2026-12-22'), s('2026-12-23'), s('2026-12-24'), // futuras: no cuentan
  ];
  assert.equal(Diary.calculateBestStreak(sessions, TODAY), 4);
});

test('mejor racha: sin sesiones = 0 y varias el mismo día cuentan 1', () => {
  assert.equal(Diary.calculateBestStreak([], TODAY), 0);
  assert.equal(Diary.calculateBestStreak([s(TODAY, 10), s(TODAY, 20), s(TODAY, 15)], TODAY), 1);
  assert.equal(Diary.calculateBestStreak([s(TODAY)], 'no-es-fecha'), 0);
});

test('minutosThisWeek: suma lunes..hoy, ignora antes/futuro', () => {
  const sessions = [
    s('2026-12-06', 99), // domingo ANTERIOR a esta semana
    s('2026-12-07', 20), // lunes
    s(TODAY, 40),
    s('2026-12-20', 99), // futuro
  ];
  assert.equal(Diary.minutesThisWeek(sessions, TODAY), 60);
});

test('studyDaysThisMonth: días únicos del mes hasta hoy', () => {
  const sessions = [s('2026-11-30'), s('2026-12-01'), s('2026-12-01', 5), s(TODAY), s('2026-12-31')];
  assert.equal(Diary.studyDaysThisMonth(sessions, TODAY), 2);
});

test('studyDaysThisMonth: día 1 sin sesiones propias, vacío y today inválido = 0', () => {
  assert.equal(Diary.studyDaysThisMonth([s('2026-11-30')], '2026-12-01'), 0);
  assert.equal(Diary.studyDaysThisMonth([], TODAY), 0);
  assert.equal(Diary.studyDaysThisMonth([s(TODAY)], 'no-es-fecha'), 0);
});

/* ---------- Mapa de calor (spec 001) ---------- */

test('heatLevel: fronteras 0 / 30 / 60 / 90', () => {
  assert.equal(Diary.heatLevel(0), 0);
  assert.equal(Diary.heatLevel(1), 1);
  assert.equal(Diary.heatLevel(30), 1);
  assert.equal(Diary.heatLevel(31), 2);
  assert.equal(Diary.heatLevel(60), 2);
  assert.equal(Diary.heatLevel(61), 3);
  assert.equal(Diary.heatLevel(90), 3);
  assert.equal(Diary.heatLevel(91), 4);
  assert.equal(Diary.heatLevel(240), 4);
  assert.equal(Diary.heatLevel(-5), 0);
  assert.equal(Diary.heatLevel(0.5), 1);
  assert.equal(Diary.heatLevel(30.5), 2);
  assert.equal(Diary.heatLevel(60.5), 3);
  assert.equal(Diary.heatLevel(90.5), 4);
});

test('buildHeatmap: 12 semanas x 7 días, suma el mismo día (RF-3)', () => {
  const sessions = [s(TODAY, 20), s(TODAY, 25)]; // 45 min hoy -> nivel 2
  const heat = Diary.buildHeatmap(sessions, TODAY, 12);
  assert.equal(heat.weeks.length, 12);
  const all = heat.weeks.flatMap((w) => w.days);
  assert.equal(all.length, 84);
  const todayCell = all.find((c) => c.date === TODAY);
  assert.equal(todayCell.minutes, 45);
  assert.equal(todayCell.level, 2);
  assert.equal(todayCell.future, false);
});

test('buildHeatmap: las celdas futuras van a nivel 0 (RF-4)', () => {
  // Hoy es lunes: el resto de la semana actual son celdas futuras.
  const heat = Diary.buildHeatmap([s('2026-12-20', 120)], '2026-12-07', 2);
  const future = heat.weeks.flatMap((w) => w.days).filter((c) => c.future);
  assert.ok(future.length > 0);
  assert.ok(future.every((c) => c.level === 0 && c.minutes === 0));
});

test('buildHeatmap: hoy lunes solo tiene 1 celda pasada en su semana', () => {
  const monday = '2026-12-07';
  const heat = Diary.buildHeatmap([], monday, 1);
  const days = heat.weeks[0].days;
  assert.equal(days[0].date, monday);
  assert.equal(days[0].future, false);
  assert.equal(days[1].future, true);
});

test('buildHeatmap: sin sesiones no lanza y todo es nivel 0 (RF-6)', () => {
  const heat = Diary.buildHeatmap([], TODAY);
  assert.ok(heat.weeks.flatMap((w) => w.days).every((c) => c.level === 0));
  assert.equal(heat.start, '2026-09-21'); // lunes de hace 11 semanas (domingo 13 dic)
});

/* ---------- Persistencia ---------- */

test('save/loadSessions con storage falso usan la clave oficial', () => {
  const data = {};
  const fake = {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v; },
  };
  assert.equal(Diary.STORAGE_KEY, 'diario-estudio-sesiones');
  assert.equal(Diary.saveSessions([s(TODAY, 15)], fake), true);
  assert.deepEqual(Diary.loadSessions(fake), [s(TODAY, 15)]);
  assert.deepEqual(Diary.loadSessions({ getItem: () => '{roto', setItem: () => {} }), []);
});

/* ---------- Objetivo semanal: parseo de entrada (spec 002) ---------- */

test('parseWeeklyGoalInput: válidos fijan el objetivo (RF-3)', () => {
  assert.deepEqual(Diary.parseWeeklyGoalInput('300'), { status: 'set', goalMinutes: 300 });
  assert.deepEqual(Diary.parseWeeklyGoalInput(' 300 '), { status: 'set', goalMinutes: 300 });
  assert.deepEqual(Diary.parseWeeklyGoalInput('0300'), { status: 'set', goalMinutes: 300 });
  assert.deepEqual(Diary.parseWeeklyGoalInput('1000000000'), { status: 'set', goalMinutes: 1000000000 });
  assert.deepEqual(Diary.parseWeeklyGoalInput('9007199254740991'), { status: 'set', goalMinutes: 9007199254740991 });
});

test('parseWeeklyGoalInput: vacío, 0 o -0 quitan el objetivo (RF-4)', () => {
  assert.deepEqual(Diary.parseWeeklyGoalInput(''), { status: 'clear' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('   '), { status: 'clear' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('0'), { status: 'clear' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('000'), { status: 'clear' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('-0'), { status: 'clear' });
  assert.deepEqual(Diary.parseWeeklyGoalInput(' -0 '), { status: 'clear' });
});

test('parseWeeklyGoalInput: entradas no admitidas dan error (RF-5)', () => {
  assert.deepEqual(Diary.parseWeeklyGoalInput('-5'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('-00'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('-0.0'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('300.0'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('300,5'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('0.0'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('1e2'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('+300'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('+0'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('0x10'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('300abc'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('abc'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('Infinity'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('3 00'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('3\t00'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('9007199254740993'), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('1' + '0'.repeat(21)), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('1' + '0'.repeat(308)), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput('9'.repeat(400)), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput(null), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput(undefined), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput(300), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput(true), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput(false), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput({}), { status: 'error' });
  assert.deepEqual(Diary.parseWeeklyGoalInput([]), { status: 'error' });
});

test('isValidWeeklyGoal: solo enteros positivos seguros (RF-3, RF-14)', () => {
  assert.equal(Diary.isValidWeeklyGoal(1), true);
  assert.equal(Diary.isValidWeeklyGoal(300), true);
  assert.equal(Diary.isValidWeeklyGoal(9007199254740991), true);
  assert.equal(Diary.isValidWeeklyGoal(null), false);
  assert.equal(Diary.isValidWeeklyGoal(0), false);
  assert.equal(Diary.isValidWeeklyGoal(-5), false);
  assert.equal(Diary.isValidWeeklyGoal(300.5), false);
  assert.equal(Diary.isValidWeeklyGoal('300'), false);
  assert.equal(Diary.isValidWeeklyGoal(true), false);
  assert.equal(Diary.isValidWeeklyGoal(NaN), false);
  assert.equal(Diary.isValidWeeklyGoal(Infinity), false);
  assert.equal(Diary.isValidWeeklyGoal({}), false);
  assert.equal(Diary.isValidWeeklyGoal([]), false);
  assert.equal(Diary.isValidWeeklyGoal(9007199254740992), false);
});

/* ---------- Objetivo semanal: cálculo del progreso (spec 002) ---------- */

test('calculateWeeklyGoalProgress: sin objetivo válido o today inválido -> null (RF-6)', () => {
  const sessions = [s(TODAY, 30)];
  [null, 0, -5, 300.5, '300', true, NaN, Infinity, {}].forEach((goal) => {
    assert.equal(Diary.calculateWeeklyGoalProgress(sessions, goal, TODAY), null);
  });
  assert.equal(Diary.calculateWeeklyGoalProgress(sessions, 300, 'no-es-fecha'), null);
});

test('calculateWeeklyGoalProgress: acumulado lunes->hoy, futuras fuera (RF-11, RF-12)', () => {
  const wednesday = '2026-12-09'; // miércoles de la misma semana
  const sessions = [
    s('2026-12-06', 99), // domingo de la semana ANTERIOR: fuera
    s('2026-12-07', 20), // lunes: dentro
    s(wednesday, 30), // hoy: dentro
    s('2026-12-10', 99), // mañana, dentro de la misma semana: fuera
    s('2026-12-13', 50), // domingo de la misma semana (futuro): fuera
    s('2026-12-20', 99), // futuro lejano: fuera
  ];
  assert.deepEqual(Diary.calculateWeeklyGoalProgress(sessions, 100, wednesday), {
    goalMinutes: 100, accumulatedMinutes: 50, remainingMinutes: 50,
    percent: 50, barRatio: 0.5, completed: false,
  });
});

test('calculateWeeklyGoalProgress: varias sesiones el mismo día suman; hoy lunes y sin sesiones (RF-13)', () => {
  const sameDay = [s(TODAY, 10), s(TODAY, 20), s(TODAY, 15)];
  assert.deepEqual(Diary.calculateWeeklyGoalProgress(sameDay, 90, TODAY), {
    goalMinutes: 90, accumulatedMinutes: 45, remainingMinutes: 45,
    percent: 50, barRatio: 0.5, completed: false,
  });
  const monday = '2026-12-07';
  const mondaySessions = [s('2026-12-06', 99), s(monday, 25), s('2026-12-08', 99)];
  assert.deepEqual(Diary.calculateWeeklyGoalProgress(mondaySessions, 50, monday), {
    goalMinutes: 50, accumulatedMinutes: 25, remainingMinutes: 25,
    percent: 50, barRatio: 0.5, completed: false,
  });
  assert.deepEqual(Diary.calculateWeeklyGoalProgress([], 300, TODAY), {
    goalMinutes: 300, accumulatedMinutes: 0, remainingMinutes: 300,
    percent: 0, barRatio: 0, completed: false,
  });
});

test('calculateWeeklyGoalProgress: semana nueva solo cuenta la semana de today (RF-11)', () => {
  const nextMonday = '2026-12-14';
  const sessions = [
    s('2026-12-07', 40), // semana anterior
    s(TODAY, 80), // domingo de la semana anterior (13 dic)
    s(nextMonday, 10), // lunes de la semana nueva
  ];
  assert.deepEqual(Diary.calculateWeeklyGoalProgress(sessions, 100, nextMonday), {
    goalMinutes: 100, accumulatedMinutes: 10, remainingMinutes: 90,
    percent: 10, barRatio: 0.1, completed: false,
  });
});

test('calculateWeeklyGoalProgress: porcentaje entero exacto y bordes de mitad (RF-8)', () => {
  assert.deepEqual(Diary.calculateWeeklyGoalProgress([s(TODAY, 120)], 300, TODAY), {
    goalMinutes: 300, accumulatedMinutes: 120, remainingMinutes: 180,
    percent: 40, barRatio: 0.4, completed: false,
  });
  assert.deepEqual(Diary.calculateWeeklyGoalProgress([s(TODAY, 1)], 200, TODAY), {
    goalMinutes: 200, accumulatedMinutes: 1, remainingMinutes: 199,
    percent: 1, barRatio: 0.005, completed: false,
  });
  assert.deepEqual(Diary.calculateWeeklyGoalProgress([s(TODAY, 23)], 40, TODAY), {
    goalMinutes: 40, accumulatedMinutes: 23, remainingMinutes: 17,
    percent: 58, barRatio: 0.575, completed: false,
  });
  // 99,5 % redondea a 100 % mostrado pero NO es cumplimiento (RF-8/RF-9)
  assert.deepEqual(Diary.calculateWeeklyGoalProgress([s(TODAY, 199)], 200, TODAY), {
    goalMinutes: 200, accumulatedMinutes: 199, remainingMinutes: 1,
    percent: 100, barRatio: 0.995, completed: false,
  });
  assert.deepEqual(Diary.calculateWeeklyGoalProgress([s(TODAY, 1)], 1000, TODAY), {
    goalMinutes: 1000, accumulatedMinutes: 1, remainingMinutes: 999,
    percent: 0, barRatio: 0.001, completed: false,
  });
});

test('calculateWeeklyGoalProgress: cumplido al alcanzar o superar, acumulado real (RF-7, RF-9)', () => {
  assert.deepEqual(Diary.calculateWeeklyGoalProgress([s(TODAY, 300)], 300, TODAY), {
    goalMinutes: 300, accumulatedMinutes: 300, remainingMinutes: 0,
    percent: 100, barRatio: 1, completed: true,
  });
  assert.deepEqual(Diary.calculateWeeklyGoalProgress([s(TODAY, 350)], 300, TODAY), {
    goalMinutes: 300, accumulatedMinutes: 350, remainingMinutes: 0,
    percent: 100, barRatio: 1, completed: true,
  });
});

/* ---------- Objetivo semanal: persistencia (spec 002) ---------- */

function fakeStorage(initial) {
  const data = Object.assign({}, initial);
  return {
    data: data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v; },
    removeItem: (k) => { delete data[k]; },
  };
}

test('save/loadWeeklyGoal: round-trip con la clave propia (RF-2, RF-3, RF-4)', () => {
  assert.equal(Diary.WEEKLY_GOAL_STORAGE_KEY, 'diario-estudio-objetivo-semanal');
  assert.notEqual(Diary.WEEKLY_GOAL_STORAGE_KEY, Diary.STORAGE_KEY);
  const fake = fakeStorage();
  assert.equal(Diary.saveWeeklyGoal(300, fake), true);
  assert.equal(fake.data[Diary.WEEKLY_GOAL_STORAGE_KEY], '300'); // JSON del número
  assert.equal(fake.data[Diary.STORAGE_KEY], undefined); // nunca la clave de sesiones
  assert.equal(Diary.loadWeeklyGoal(fake), 300);
  assert.equal(Diary.saveWeeklyGoal(null, fake), true); // quitar = borrar la clave
  assert.equal(Diary.WEEKLY_GOAL_STORAGE_KEY in fake.data, false);
  assert.equal(Diary.loadWeeklyGoal(fake), null);
});

test('loadWeeklyGoal: clave ausente o almacenamiento que lanza -> null (RF-15)', () => {
  assert.equal(Diary.loadWeeklyGoal(fakeStorage()), null);
  assert.equal(Diary.loadWeeklyGoal({}), null); // sin métodos: no lanza
  const throwing = {
    getItem: () => { throw new Error('no disponible'); },
    setItem: () => {},
    removeItem: () => {},
  };
  assert.equal(Diary.loadWeeklyGoal(throwing), null);
});

test('loadWeeklyGoal: corrupto -> sin objetivo; interpretados enteros valen (RF-14)', () => {
  const corrupt = ['0', '-5', '300.5', '"300"', 'true', '{}', '[]', 'null', '{roto', '', '1e999'];
  corrupt.forEach((raw) => {
    const fake = fakeStorage({ [Diary.WEEKLY_GOAL_STORAGE_KEY]: raw });
    assert.equal(Diary.loadWeeklyGoal(fake), null);
  });
  // Manda el valor ya interpretado: '300.0' y '1e2' crudos son el entero 300 / 100
  assert.equal(Diary.loadWeeklyGoal(fakeStorage({ [Diary.WEEKLY_GOAL_STORAGE_KEY]: '300.0' })), 300);
  assert.equal(Diary.loadWeeklyGoal(fakeStorage({ [Diary.WEEKLY_GOAL_STORAGE_KEY]: '1e2' })), 100);
  // Sobrescritura: un guardado válido encima del corrupto carga el válido
  const overwritten = fakeStorage({ [Diary.WEEKLY_GOAL_STORAGE_KEY]: '{roto' });
  assert.equal(Diary.saveWeeklyGoal(300, overwritten), true);
  assert.equal(Diary.loadWeeklyGoal(overwritten), 300);
  // Corrupto -> quitar: saveWeeklyGoal(null) sobre el corrupto deja sin objetivo
  const cleared = fakeStorage({ [Diary.WEEKLY_GOAL_STORAGE_KEY]: '300.5' });
  assert.equal(Diary.saveWeeklyGoal(null, cleared), true);
  assert.equal(Diary.loadWeeklyGoal(cleared), null);
});

test('saveWeeklyGoal: escritura rechazada o sin métodos -> false sin lanzar (RF-16)', () => {
  const setThrows = {
    getItem: () => null,
    setItem: () => { throw new Error('lleno'); },
    removeItem: () => {},
  };
  assert.equal(Diary.saveWeeklyGoal(300, setThrows), false);
  const removeThrows = {
    getItem: () => '300',
    setItem: () => {},
    removeItem: () => { throw new Error('no borra'); },
  };
  assert.equal(Diary.saveWeeklyGoal(null, removeThrows), false);
  assert.equal(Diary.saveWeeklyGoal(300, {}), false); // objeto vacío, sin métodos
  assert.equal(Diary.saveWeeklyGoal(null, {}), false);
  // Falso mínimo sin removeItem: guardar null devuelve false sin lanzar
  const minimal = fakeStorage({ [Diary.WEEKLY_GOAL_STORAGE_KEY]: '300' });
  delete minimal.removeItem;
  assert.equal(Diary.saveWeeklyGoal(null, minimal), false);
  assert.equal(minimal.data[Diary.WEEKLY_GOAL_STORAGE_KEY], '300'); // la clave sigue
});

test('saveWeeklyGoal: inválido no nulo no escribe nada y devuelve false (RF-14)', () => {
  const invalid = [0, -5, 300.5, '300', NaN, Infinity, true, {}, 9007199254740992];
  const empty = fakeStorage();
  invalid.forEach((goal) => {
    assert.equal(Diary.saveWeeklyGoal(goal, empty), false);
    assert.equal(Diary.WEEKLY_GOAL_STORAGE_KEY in empty.data, false);
  });
  const seeded = fakeStorage({ [Diary.WEEKLY_GOAL_STORAGE_KEY]: '300' });
  invalid.forEach((goal) => {
    assert.equal(Diary.saveWeeklyGoal(goal, seeded), false);
    assert.equal(seeded.data[Diary.WEEKLY_GOAL_STORAGE_KEY], '300'); // valor previo intacto
  });
});

test('objetivo semanal: guardar/quitar/corromper no toca las sesiones (RF-14, RF-16)', () => {
  const sessions = [s(TODAY, 15), s('2026-12-12', 20)];
  const fake = fakeStorage();
  assert.equal(Diary.saveSessions(sessions, fake), true);
  const rawSessions = fake.data[Diary.STORAGE_KEY];
  assert.equal(Diary.saveWeeklyGoal(300, fake), true);
  assert.deepEqual(Diary.loadSessions(fake), sessions);
  fake.data[Diary.WEEKLY_GOAL_STORAGE_KEY] = '{roto'; // corromper a mano el objetivo
  assert.deepEqual(Diary.loadSessions(fake), sessions);
  assert.equal(Diary.saveWeeklyGoal(null, fake), true);
  assert.deepEqual(Diary.loadSessions(fake), sessions);
  assert.equal(fake.data[Diary.STORAGE_KEY], rawSessions); // clave de sesiones intacta
});

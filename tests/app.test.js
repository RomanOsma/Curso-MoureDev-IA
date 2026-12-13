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

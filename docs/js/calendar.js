// What happens when: weekly activities, dated events, birthdays and holidays.
// Days of the week are Monday = 0 ... Sunday = 6.

export const DAY_WORDS = ['PIRMADIENIS', 'ANTRADIENIS', 'TREČIADIENIS', 'KETVIRTADIENIS', 'PENKTADIENIS', 'ŠEŠTADIENIS', 'SEKMADIENIS'];
export const DAY_SHORT = ['PR', 'AN', 'TR', 'KT', 'PN', 'ŠT', 'SK'];
export const MONTH_WORDS = ['SAUSIS', 'VASARIS', 'KOVAS', 'BALANDIS', 'GEGUŽĖ', 'BIRŽELIS',
  'LIEPA', 'RUGPJŪTIS', 'RUGSĖJIS', 'SPALIS', 'LAPKRITIS', 'GRUODIS'];
export const MONTH_SHORT = ['SAU', 'VAS', 'KOV', 'BAL', 'GEG', 'BIR', 'LIE', 'RGP', 'RGS', 'SPA', 'LAP', 'GRU'];
// Winter, spring, summer, autumn, for each month.
export const SEASON = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];

export const weekday = (d) => (d.getDay() + 6) % 7;
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const sameDay = (a, b) => iso(a) === iso(b);
export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const mondayOf = (d) => addDays(startOfDay(d), -weekday(d));
// Whole nights between two days: "how many sleeps".
export const sleepsUntil = (from, to) => Math.round((startOfDay(to) - startOfDay(from)) / 864e5);

// "dar 3 naktys": Lithuanian needs the right ending for each number.
export function nights(n) {
  const word = n % 10 === 1 && n % 100 !== 11 ? 'naktis'
    : n % 10 >= 2 && (n % 100 < 10 || n % 100 > 20) ? 'naktys' : 'naktų';
  return `${n} ${word}`;
}

export const toMin = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
export const hhmm = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
export const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;

export function duration(min) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (!h) return `${m} min`;
  return m ? `${h} val. ${m} min` : `${h} val.`;
}

// Western Easter Sunday (the one Lithuania keeps), by the anonymous Gregorian algorithm.
export function easter(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

const firstSunday = (year, month) => {
  const d = new Date(year, month, 1);
  return addDays(d, (7 - d.getDay()) % 7);
};

// Built-in holidays. Each is off, on the month only, or on the month and the year ring;
// `year: true` ones start on the year ring, `off: true` ones start switched off.
export const HOLIDAYS = [
  { id: 'newyear', year: true, word: 'NAUJIEJI METAI', icon: '🎆', color: '#4D7CFE', on: (y) => new Date(y, 0, 1) },
  { id: 'feb16', word: 'VASARIO 16', icon: '🇱🇹', color: '#2BB673', on: (y) => new Date(y, 1, 16) },
  { id: 'uzgavenes', word: 'UŽGAVĖNĖS', icon: '🥞', color: '#FF9F1C', on: (y) => addDays(easter(y), -47) },
  { id: 'mar11', word: 'KOVO 11', icon: '🇱🇹', color: '#2BB673', on: (y) => new Date(y, 2, 11) },
  { id: 'easter', year: true, word: 'VELYKOS', icon: '🥚', color: '#F15BB5', on: (y) => easter(y) },
  { id: 'mother', word: 'MAMOS DIENA', icon: '💐', color: '#F15BB5', on: (y) => firstSunday(y, 4) },
  { id: 'father', word: 'TĖČIO DIENA', icon: '👔', color: '#2AA9E0', on: (y) => firstSunday(y, 5) },
  { id: 'jonines', year: true, word: 'JONINĖS', icon: '🔥', color: '#FF9F1C', on: (y) => new Date(y, 5, 24) },
  { id: 'jul6', word: 'KARALIAUS DIENA', icon: '👑', color: '#FFC93C', on: (y) => new Date(y, 6, 6) },
  { id: 'sep1', word: 'RUGSĖJO 1', icon: '🎒', color: '#A47148', on: (y) => new Date(y, 8, 1), off: true },
  { id: 'halloween', word: 'HELOVINAS', icon: '🎃', color: '#FF9F1C', on: (y) => new Date(y, 9, 31), off: true },
  { id: 'velines', word: 'VĖLINĖS', icon: '🕯️', color: '#7A7190', on: (y) => new Date(y, 10, 2) },
  { id: 'kucios', word: 'KŪČIOS', icon: '⭐', color: '#FFC93C', on: (y) => new Date(y, 11, 24) },
  { id: 'christmas', year: true, word: 'KALĖDOS', icon: '🎄', color: '#2BB673', on: (y) => new Date(y, 11, 25) },
  { id: 'nye', word: 'NAUJŲJŲ IŠVAKARĖS', icon: '🎉', color: '#9B5DE5', on: (y) => new Date(y, 11, 31), off: true },
];

export function holidayLevel(state, h) {
  const saved = state.settings.holidays[h.id];
  if (saved === 'off' || saved === 'month' || saved === 'year') return saved;
  if (saved === false) return 'off';
  return h.off ? 'off' : h.year ? 'year' : 'month';
}

// Dates picked by parents go on the year ring when asked; by default only
// things that repeat every year or last several days do, so the ring stays readable.
export const eventOnYear = (e) => (e.onYear !== undefined ? e.onYear : Boolean(e.yearly || (e.endDate && e.endDate > e.date)));

// The weekday as a number: Monday 1 ... Sunday 7.
export const weekdayNumber = (d) => weekday(d) + 1;

// Is this item for the chosen kid? Items with no kids are for everyone.
const forKid = (item, kid) => kid === null || !item.kids || !item.kids.length || item.kids.includes(kid);

// Does a dated event fall on this day? Handles several-day events and yearly repeats.
function eventCovers(e, day) {
  const start = fromIso(e.date);
  const end = e.endDate && e.endDate > e.date ? fromIso(e.endDate) : start;
  if (!e.yearly) return day >= start && day <= end;
  // Yearly: move the range to this day's year (and the year before, for one that runs over New Year).
  for (const shift of [0, -1]) {
    const y = day.getFullYear() + shift;
    const s = new Date(y, start.getMonth(), start.getDate());
    const e2 = addDays(s, Math.round((end - start) / 864e5));
    if (day >= s && day <= e2) return true;
  }
  return false;
}

// Everything on one date that is not a weekly activity: holidays, birthdays, events.
export function eventsOn(state, day, kid = null) {
  day = startOfDay(day);
  const list = [];
  for (const h of HOLIDAYS) {
    const level = holidayLevel(state, h);
    if (level !== 'off' && sameDay(h.on(day.getFullYear()), day)) {
      list.push({ id: `h-${h.id}`, word: h.word, icon: h.icon, color: h.color, kind: 'holiday', onYear: level === 'year' });
    }
  }
  state.settings.kids.forEach((k, i) => {
    if (!k.birthday) return;
    const b = fromIso(k.birthday);
    if (b.getMonth() === day.getMonth() && b.getDate() === day.getDate() && day >= b) {
      // Shown like the family birthdays: the kid's face or photo with a cake, and "JONAS – GIMTADIENIS".
      list.push({ id: `b-${i}`, word: k.name ? `${k.name.toLocaleUpperCase('lt')} – GIMTADIENIS` : 'GIMTADIENIS', icon: k.avatar, color: '#F15BB5', kind: 'birthday',
        badge: '🎂', who: k.avatar, ringIcon: k.avatar, kidIndex: i, age: day.getFullYear() - b.getFullYear(), onYear: true });
    }
  });
  // Family birthdays (the person's picture, with a cake) and the family's own holidays.
  for (const y of state.yearly || []) {
    if (!y.date || y.level === 'off') continue;
    const d = fromIso(y.date);
    if (d.getMonth() !== day.getMonth() || d.getDate() !== day.getDate()) continue;
    const onYear = y.level !== 'month';
    if (y.kind === 'birthday') {
      if (day < d) continue;   // not born yet
      list.push({ id: `y-${y.id}`, word: `${y.word} – GIMTADIENIS`, icon: y.icon, color: y.color, kind: 'birthday',
        badge: '🎂', who: y.icon, ringIcon: y.icon, age: day.getFullYear() - d.getFullYear(), onYear });
    } else {
      list.push({ id: `y-${y.id}`, word: y.word, icon: y.icon, color: y.color, kind: 'holiday', onYear });
    }
  }
  for (const e of state.events) {
    if (forKid(e, kid) && eventCovers(e, day)) list.push({ ...e, kind: 'event', onYear: eventOnYear(e) });
  }
  return list;
}

// The day's timed pieces, as minutes from midnight: weekly activities plus events with a time.
// Something that runs past midnight (sleep) shows as two pieces, evening and morning.
export function dayPieces(state, day, kid = null) {
  const wd = weekday(day);
  const yesterday = (wd + 6) % 7;
  const pieces = [];
  for (const a of state.activities) {
    if (!forKid(a, kid)) continue;
    const s = toMin(a.start);
    const e = toMin(a.end);
    if (s < e) {
      if (a.days.includes(wd)) pieces.push({ item: a, start: s, end: e });
    } else if (s > e) {
      if (a.days.includes(wd)) pieces.push({ item: a, start: s, end: 1440, overnight: 'evening' });
      if (a.days.includes(yesterday) && e > 0) pieces.push({ item: a, start: 0, end: e, overnight: 'morning' });
    }
  }
  for (const e of eventsOn(state, day, kid)) {
    if (!e.start || !e.end) continue;
    const s = toMin(e.start);
    const en = toMin(e.end);
    if (en > s) pieces.push({ item: e, start: s, end: en, event: true });
  }
  pieces.sort((a, b) => a.start - b.start || b.end - a.end);
  return pieces;
}

// Weekly things worth showing on the week view. Parents choose; by default those that are
// not on every day (football on Mondays yes, breakfast every day no).
export const onWeekView = (a) => (a.week === undefined ? a.days.length < 7 : a.week);
export function weekActivities(state, wd, kid = null) {
  return state.activities.filter((a) => forKid(a, kid) && onWeekView(a) && a.days.includes(wd));
}

// The next few date things from today on, each once (a several-day event by its first day).
export function upcoming(state, from, count = 4, kid = null, days = 400) {
  const seen = new Set();
  const found = [];
  for (let i = 0; i <= days && found.length < count; i++) {
    const day = addDays(from, i);
    for (const e of eventsOn(state, day, kid)) {
      const key = `${e.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      found.push({ ...e, day, sleeps: i });
    }
  }
  return found;
}

// Every date thing on the year ring in a year as ranges { item, from, to }, for the year ring.
export function yearRanges(state, year, kid = null) {
  const open = new Map();
  const ranges = [];
  for (let day = new Date(year, 0, 1); day.getFullYear() === year; day = addDays(day, 1)) {
    const today = eventsOn(state, day, kid).filter((e) => e.onYear);
    const ids = new Set(today.map((e) => e.id));
    for (const [id, r] of open) if (!ids.has(id)) { ranges.push(r); open.delete(id); }
    for (const e of today) {
      if (open.has(e.id)) open.get(e.id).to = day;
      else open.set(e.id, { item: e, from: day, to: day });
    }
  }
  ranges.push(...open.values());
  return ranges.sort((a, b) => a.from - b.from);
}

// The date things of one month, each once with its first day there.
export function monthThings(state, year, month, kid = null) {
  const seen = new Set();
  const found = [];
  for (let day = new Date(year, month, 1); day.getMonth() === month; day = addDays(day, 1)) {
    for (const e of eventsOn(state, day, kid)) {
      if (seen.has(e.id)) continue;
      seen.add(e.id);
      found.push({ ...e, day });
    }
  }
  return found;
}

// Everything the app remembers lives in localStorage on this device.

const KEY = 'laiko-ratas-v1';

export const AVATARS = ['🦊', '🐼', '🦁', '🐸', '🐰', '🐯', '🐶', '🐱', '🦄', '🐵', '🐧', '🐙', '🐻', '🐨', '🐷', '🐮'];

// Bright colours for activities and events. Kids recognise things by colour long before words.
export const COLORS = ['#FF5D5D', '#FF9F1C', '#FFC93C', '#7BC950', '#2BB673', '#14A39A',
  '#2AA9E0', '#4D7CFE', '#9B5DE5', '#F15BB5', '#A47148', '#7A7190'];

export const newId = () => Math.random().toString(36).slice(2, 10);

// Days are numbered Monday = 0 ... Sunday = 6, the way a Lithuanian calendar reads.
const WEEKDAYS = [0, 1, 2, 3, 4];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const WEEKEND = [5, 6];

function nextSaturday() {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  return d;
}
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function defaults() {
  return {
    settings: {
      dayStyle: 'sun',        // sun | clock24
      numbers: 'weekday',     // what number names a day: weekday (Thursday = 4) | date | both
      wake: '07:00',
      sleep: '21:00',
      soon: 15,               // minutes before a thing starts when it is shown as "coming soon"
      kids: [
        { name: 'Kid 1', avatar: '🦊', birthday: '' },
        { name: 'Kid 2', avatar: '🐼', birthday: '' },
        { name: 'Kid 3', avatar: '🦁', birthday: '' },
      ],
      holidays: {},           // id -> 'off' | 'month' | 'year' for the built-in holidays
      mode: 'local',          // local: everything on this phone | google: shared through a Google calendar
      google: {},             // { calendarId, calendarName, color } in calendar mode
    },
    // Things that happen on the same weekdays every week.
    activities: [
      { word: 'MIEGAS', icon: '😴', color: '#4D7CFE', start: '21:00', end: '07:00', days: EVERY_DAY },
      { word: 'PUSRYČIAI', icon: '🥣', color: '#FFC93C', start: '07:00', end: '07:30', days: EVERY_DAY },
      { word: 'DARŽELIS', icon: '🏫', color: '#2AA9E0', start: '08:00', end: '16:30', days: WEEKDAYS },
      { word: 'ŽAIDIMAI', icon: '🧸', color: '#7BC950', start: '09:00', end: '12:00', days: WEEKEND, week: false },
      { word: 'PIETŪS', icon: '🍲', color: '#FF9F1C', start: '12:30', end: '13:15', days: WEEKEND, week: false },
      { word: 'POGULIS', icon: '💤', color: '#9B5DE5', start: '13:30', end: '15:00', days: WEEKEND, week: false },
      { word: 'FUTBOLAS', icon: '⚽', color: '#2BB673', start: '17:30', end: '18:30', days: [0], kids: [0] },
      { word: 'KREPŠINIS', icon: '🏀', color: '#FF9F1C', start: '17:30', end: '18:30', days: [1, 3], kids: [0] },
      { word: 'VAKARIENĖ', icon: '🍝', color: '#FF5D5D', start: '18:45', end: '19:15', days: EVERY_DAY },
      { word: 'VONIA', icon: '🛁', color: '#14A39A', start: '20:15', end: '20:40', days: EVERY_DAY },
      { word: 'PASAKA', icon: '📖', color: '#F15BB5', start: '20:40', end: '21:00', days: EVERY_DAY },
    ].map((a) => ({ id: newId(), kids: [], ...a })),
    // Family birthdays and the family's own holidays: every year, each off, on the month,
    // or on the month and the year ring: { id, kind: 'birthday' | 'holiday', word, icon, color, date, level }.
    yearly: [],
    cloud: null,              // calendar mode: the last copy read from the calendar (see sync.js)
    photos: {},               // calendar mode: photo pictures by item id (photos don't fit in an event)
    // Things on dates: one day, a few days (a trip), or every year (a birthday).
    events: [
      { word: 'TEATRAS', icon: '🎭', color: '#9B5DE5', date: iso(nextSaturday()), start: '11:00', end: '12:30' },
    ].map((e) => ({ id: newId(), kids: [], endDate: '', yearly: false, start: '', end: '', ...e })),
  };
}

export function load() {
  const state = defaults();
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    // Unreadable or blocked storage: start fresh.
  }
  if (saved) {
    Object.assign(state, saved);
    state.settings = { ...defaults().settings, ...saved.settings };
    // Looks that were tried and dropped.
    if (state.settings.dayStyle === 'clock') state.settings.dayStyle = 'clock24';
    if (!['sun', 'clock24'].includes(state.settings.dayStyle)) state.settings.dayStyle = 'sun';
  } else {
    save(state);   // keep the examples as they are, so they don't move about on the next visit
  }
  return state;
}

// Returns false when it could not be saved (storage full or blocked):
// the app still works for this visit.
export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function resetAll() {
  try { localStorage.removeItem(KEY); } catch { /* nothing to do */ }
}

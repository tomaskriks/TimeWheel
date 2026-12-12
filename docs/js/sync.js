// Calendar mode: activities, dates, birthdays and own holidays live in a shared Google calendar.
// This file turns app items into calendar events and back, keeps a copy for offline use,
// and copies the phone's own items into the calendar without ever making doubles.
//
// What is stored where:
//   state.activities / events / yearly   the phone's own items (as in "phone only" mode)
//   state.cloud                           the last copy read from the calendar
//   state.photos                          photo pictures by item id (photos don't fit in an event)
// A phone item has copyState 'copied' once it is in the calendar, 'failed' if copying it failed
// (it stays visible until it gets there); with no copyState it is simply kept aside.

import { addDays, fromIso, iso, startOfDay, weekday } from './calendar.js';
import * as google from './google.js';
import { isPhoto } from './util.js';

export const isGoogle = (state) => state.settings.mode === 'google' && Boolean(state.settings.google?.calendarId);

const LIST = { activity: 'activities', event: 'events', birthday: 'yearly', holiday: 'yearly' };
export const listName = (kind) => LIST[kind];

export function emptyCloud() {
  return { activities: [], events: [], yearly: [], skipped: 0, at: 0 };
}

// What the kids' screens show: in calendar mode the calendar, plus phone items still on their way there.
export function viewState(state) {
  if (!isGoogle(state)) return state;
  const cloud = state.cloud || emptyCloud();
  const waiting = (list) => list.filter((i) => i.copyState === 'failed');
  return {
    ...state,
    activities: [...cloud.activities, ...waiting(state.activities)],
    events: [...cloud.events, ...waiting(state.events)],
    yearly: [...cloud.yearly, ...waiting(state.yearly)],
  };
}

// Phone items not in the calendar yet (kept aside, or a copy that failed).
export const notCopied = (state) => ['activities', 'events', 'yearly']
  .flatMap((l) => state[l].map((item) => ({ item, kind: l === 'activities' ? 'activity' : l === 'events' ? 'event' : item.kind })))
  .filter(({ item }) => item.copyState !== 'copied');

// ---------- app item -> calendar event ----------

const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const ANCHOR_MONDAY = new Date(2025, 0, 6);   // weekly things start from a fixed Monday

function timed(date, hhmm) {
  return { dateTime: `${iso(date)}T${hhmm}:00`, timeZone: tz() };
}

export function toEvent(kind, item) {
  const pic = isPhoto(item.icon) ? '' : item.icon;
  const meta = { k: kind, c: item.color };
  if (item.kids && item.kids.length) meta.kids = item.kids;
  const ev = { summary: pic ? `${pic} ${item.word}` : item.word, recurrence: [] };

  if (kind === 'activity') {
    const days = [...item.days].sort();
    const first = addDays(ANCHOR_MONDAY, days[0] ?? 0);
    const overnight = item.end <= item.start;
    ev.start = timed(first, item.start);
    ev.end = timed(overnight ? addDays(first, 1) : first, item.end);
    ev.recurrence = [`RRULE:FREQ=WEEKLY;BYDAY=${days.map((d) => BYDAY[d]).join(',')}`];
    if (item.week !== undefined) meta.w = item.week ? 1 : 0;
  } else if (kind === 'event') {
    const day = fromIso(item.date);
    if (item.start && item.end) {
      ev.start = timed(day, item.start);
      ev.end = timed(day, item.end);
    } else {
      ev.start = { date: item.date };
      ev.end = { date: iso(addDays(fromIso(item.endDate && item.endDate > item.date ? item.endDate : item.date), 1)) };
    }
    if (item.yearly) ev.recurrence = ['RRULE:FREQ=YEARLY'];
    if (item.onYear !== undefined) meta.y = item.onYear ? 1 : 0;
  } else {
    ev.start = { date: item.date };
    ev.end = { date: iso(addDays(fromIso(item.date), 1)) };
    ev.recurrence = ['RRULE:FREQ=YEARLY'];
    meta.l = item.level || 'year';
  }
  ev.extendedProperties = { shared: { lrid: item.id, lr: JSON.stringify(meta) } };
  return ev;
}

// ---------- calendar event -> app item ----------

// Google's own event colours, for events made in Google Calendar.
const GOOGLE_COLORS = { 1: '#7986CB', 2: '#33B679', 3: '#8E24AA', 4: '#E67C73', 5: '#F6BF26', 6: '#F4511E',
  7: '#039BE5', 8: '#616161', 9: '#3F51B5', 10: '#0B8043', 11: '#D50000' };

// "🎭 Teatras" -> picture 🎭, word TEATRAS. A title with no emoji gets a ⭐.
const LEADING_EMOJI = /^\s*((?:\p{Regional_Indicator}{2})|(?:\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier}|⃣)*(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})*)*))\s*/u;
export function splitTitle(summary) {
  const text = String(summary || '').trim();
  const m = text.match(LEADING_EMOJI);
  const emoji = m ? m[1] : '';
  const word = (m ? text.slice(m[0].length) : text).trim().toLocaleUpperCase('lt');
  return { emoji, word: word || '…' };
}

const hhmmOf = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

function ruleOf(ev) {
  const line = (ev.recurrence || []).find((r) => r.startsWith('RRULE:'));
  if (!line) return null;
  const parts = Object.fromEntries(line.slice(6).split(';').map((p) => p.split('=')));
  return parts;
}

function ended(rule) {
  if (!rule || !rule.UNTIL) return false;
  const u = rule.UNTIL;
  const until = new Date(+u.slice(0, 4), +u.slice(4, 6) - 1, +u.slice(6, 8));
  return until < startOfDay(new Date());
}

// Returns { kind, item } or null for an event the app cannot show (e.g. repeating every month).
export function fromEvent(ev, state) {
  const shared = ev.extendedProperties?.shared || {};
  let meta = {};
  try { meta = JSON.parse(shared.lr || '{}'); } catch { meta = {}; }
  const id = shared.lrid || `g${ev.id}`;
  const { emoji, word } = splitTitle(ev.summary);
  const icon = state.photos?.[id] || emoji || '⭐';
  const color = meta.c || GOOGLE_COLORS[ev.colorId] || state.settings.google?.color || '#2AA9E0';
  const kids = Array.isArray(meta.kids) ? meta.kids.filter((k) => state.settings.kids[k]) : [];
  const rule = ruleOf(ev);
  if (ended(rule)) return null;
  const allDay = Boolean(ev.start?.date);
  const start = allDay ? fromIso(ev.start.date) : new Date(ev.start?.dateTime);
  if (Number.isNaN(start.getTime())) return null;
  const base = { id, gId: ev.id, word, icon, color, kids };

  const kind = meta.k || (!allDay && rule && (rule.FREQ === 'WEEKLY' || rule.FREQ === 'DAILY') ? 'activity' : 'event');

  if (kind === 'activity') {
    if (allDay) return null;
    let days = rule?.BYDAY ? rule.BYDAY.split(',').map((d) => BYDAY.indexOf(d.replace(/^[-+\d]+/, ''))).filter((d) => d >= 0) : [];
    if (!days.length) days = rule?.FREQ === 'DAILY' ? [0, 1, 2, 3, 4, 5, 6] : [weekday(start)];
    const end = new Date(ev.end?.dateTime);
    const item = { ...base, start: hhmmOf(start), end: hhmmOf(end), days: [...new Set(days)].sort() };
    if (meta.w !== undefined) item.week = Boolean(meta.w);
    if (item.start === item.end) return null;
    return { kind, item };
  }
  if (kind === 'birthday' || kind === 'holiday') {
    return { kind, item: { ...base, kind, date: iso(start), level: meta.l || 'year' } };
  }
  // A date. Repeating dates other than yearly (every week all day, every month) can't be shown.
  if (rule && rule.FREQ !== 'YEARLY') return null;
  const item = { ...base, date: iso(start), endDate: '', yearly: rule?.FREQ === 'YEARLY', start: '', end: '' };
  if (allDay) {
    const last = addDays(fromIso(ev.end?.date || ev.start.date), -1);
    if (last > start) item.endDate = iso(last);
  } else {
    item.start = hhmmOf(start);
    const end = new Date(ev.end?.dateTime);
    item.end = end > start && iso(end) === iso(start) ? hhmmOf(end) : '';
    if (!item.end) item.start = '';
  }
  if (meta.y !== undefined) item.onYear = Boolean(meta.y);
  return { kind: 'event', item };
}

// Two items that say the same thing (same word on the same days and times, or the same date).
function sameThing(a, b) {
  if (a.word !== b.word || (a.kind || '') !== (b.kind || '')) return false;
  if (a.days) return a.start === b.start && a.end === b.end && String(a.days) === String(b.days);
  return a.date === b.date || (a.yearly && b.yearly && a.date?.slice(5) === b.date?.slice(5));
}

// ---------- reading and writing ----------

// Reads the whole calendar into state.cloud.
export async function pull(state) {
  const { calendarId } = state.settings.google;
  const since = addDays(new Date(), -400).toISOString();
  const events = await google.listEvents(calendarId, since);
  const cloud = emptyCloud();
  for (const ev of events) {
    const r = fromEvent(ev, state);
    if (r) cloud[LIST[r.kind]].push(r.item);
    else cloud.skipped++;
  }
  cloud.at = Date.now();
  state.cloud = cloud;
  // A phone item already in the calendar (copied before, or the same thing made on another phone,
  // like the starting examples) needs no copying.
  const inCloud = new Set([...cloud.activities, ...cloud.events, ...cloud.yearly].map((i) => i.id));
  for (const l of ['activities', 'events', 'yearly']) {
    for (const item of state[l]) {
      if (item.copyState === 'copied') continue;
      if (inCloud.has(item.id) || cloud[l].some((c) => sameThing(c, item))) item.copyState = 'copied';
    }
  }
  return cloud;
}

// Puts one item into the calendar (new or changed). Never makes a second copy of the same item.
async function put(state, kind, item) {
  const { calendarId } = state.settings.google;
  const photo = isPhoto(item.icon);
  if (photo) state.photos = { ...(state.photos || {}), [item.id]: item.icon };
  else if (state.photos?.[item.id]) delete state.photos[item.id];
  const ev = toEvent(kind, item);
  let gId = item.gId;
  if (!gId) gId = (await google.findByAppId(calendarId, item.id))?.id;
  // New events get no reminders (Google would add the calendar's default, e.g. 10 minutes before).
  // Changing an event leaves its reminders as they are.
  const saved = gId ? await google.patchEvent(calendarId, gId, ev)
    : await google.insertEvent(calendarId, { ...ev, reminders: { useDefault: false, overrides: [] } });
  return { ...item, gId: saved.id };
}

function replaceIn(list, item) {
  const i = list.findIndex((x) => x.id === item.id);
  if (i >= 0) list.splice(i, 1, item); else list.push(item);
}

// Saving from the parents' editor in calendar mode.
export async function saveItem(state, kind, item) {
  const saved = await put(state, kind, item);
  state.cloud = state.cloud || emptyCloud();
  for (const l of ['activities', 'events', 'yearly']) {
    state.cloud[l] = state.cloud[l].filter((x) => x.id !== saved.id);
  }
  replaceIn(state.cloud[LIST[kind]], { ...saved, ...(kind === 'birthday' || kind === 'holiday' ? { kind } : {}) });
  const own = state[LIST[kind]].find((x) => x.id === item.id);
  if (own) own.copyState = 'copied';
  return saved;
}

export async function deleteItem(state, kind, item) {
  if (item.gId) await google.deleteEvent(state.settings.google.calendarId, item.gId);
  state.cloud[LIST[kind]] = state.cloud[LIST[kind]].filter((x) => x.id !== item.id);
  const own = state[LIST[kind]];
  const i = own.findIndex((x) => x.id === item.id);
  if (i >= 0) own.splice(i, 1);
}

// Copies the phone's own items into the calendar, one by one. Each one counts as copied only
// when Google confirms it; the rest stay on the phone, visible, marked as not copied yet.
export async function copyPhoneItems(state, onProgress = () => {}) {
  const todo = notCopied(state);
  let done = 0;
  let failed = 0;
  let lastError = null;
  for (const { item, kind } of todo) {
    try {
      const saved = await put(state, kind, item);
      item.gId = saved.gId;
      item.copyState = 'copied';
      done++;
    } catch (e) {
      item.copyState = 'failed';
      failed++;
      lastError = e;
      if (e instanceof google.NeedSignIn) {
        // Everything after this would fail the same way.
        for (const rest of todo.slice(done + failed)) rest.item.copyState = 'failed';
        failed = todo.length - done;
        break;
      }
    }
    onProgress(done + failed, todo.length);
  }
  return { done, failed, total: todo.length, lastError };
}

// Back to "phone only": the phone keeps a copy of everything that was in the calendar.
export function leaveGoogle(state) {
  const cloud = state.cloud || emptyCloud();
  for (const l of ['activities', 'events', 'yearly']) {
    const fromCloud = cloud[l].map(({ gId, ...item }) => ({ ...item, icon: state.photos?.[item.id] || item.icon }));
    const ids = new Set(fromCloud.map((i) => i.id));
    // Phone items that never reached the calendar are kept; copied ones come back in the calendar's version
    // (and stay gone if someone deleted them there).
    const kept = state[l].filter((i) => i.copyState !== 'copied' && !ids.has(i.id));
    state[l] = [...fromCloud, ...kept].map(({ copyState, gId, ...item }) => item);
  }
  state.settings.mode = 'local';
}

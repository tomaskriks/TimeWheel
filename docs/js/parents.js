// Parents' corner: weekly activities, dated events, kids, holidays, the day dial's look, backup.

import { DAY_SHORT, HOLIDAYS, addDays, eventOnYear, fromIso, holidayLevel, iso, nowMin, onWeekView, startOfDay, toMin } from './calendar.js';
import { DAY_STYLES, dial, nowAndNext } from './day.js';
import { EMOJI, shrinkPhoto } from './pictures.js';
import { AVATARS, COLORS, newId, resetAll } from './store.js';
import { $, ask, esc, icon, toast } from './util.js';
import * as google from './google.js';
import * as sync from './sync.js';
import { dateWords } from './week.js';

let state;
let api;
let bound = false;
let draft = null;      // the item being edited: { kind: 'activity' | 'event', item, isNew }
let emojiGroup = 0;

const MAX_KIDS = 6;

export function openParents(s, a) {
  state = s;
  api = a;
  if (!bound) bind();
  render();
}

const commit = () => {
  if (!api.save()) toast('Could not save: the phone is out of room');
  render();
};

// ---------- the page ----------

const daysText = (days) => days.length === 7 ? 'every day'
  : days.join() === '0,1,2,3,4' ? 'Mon–Fri'
    : days.join() === '5,6' ? 'weekend'
      : days.map((d) => DAY_SHORT[d]).join(', ');
const whoText = (kids) => (kids && kids.length ? kids.map((k) => state.settings.kids[k] ? icon(state.settings.kids[k].avatar) : '').join('') : '');

// The items shown and edited here: the phone's own, or in calendar mode the calendar's
// (plus phone items still waiting to get there).
const data = () => sync.viewState(state);
const waitTag = (item) => (sync.isGoogle(state) && item.copyState === 'failed' ? ' · ⏳ not in the calendar yet' : '');

function activityRows() {
  const list = [...data().activities].sort((a, b) => toMin(a.start) - toMin(b.start));
  return list.map((a) => `<button class="row" data-edit="activity" data-id="${a.id}">
      ${icon(a.icon)}<span class="about"><b>${esc(a.word)}</b>
      <small>${a.start}–${a.end} · ${daysText(a.days)}${onWeekView(a) ? ' · 📅' : ''}${waitTag(a)}</small></span>
      <span class="who">${whoText(a.kids)}</span><span class="swatch" style="background:${a.color}"></span>
    </button>`).join('') || '<p class="quiet">Nothing yet.</p>';
}

function eventRows() {
  const today = iso(new Date());
  const list = [...data().events].sort((a, b) => a.date.localeCompare(b.date));
  return list.map((e) => {
    const past = !e.yearly && (e.endDate || e.date) < today;
    const when = `${dateWords(fromIso(e.date))}${e.endDate && e.endDate > e.date ? ` – ${dateWords(fromIso(e.endDate))}` : ''}`;
    return `<button class="row${past ? ' past' : ''}" data-edit="event" data-id="${e.id}">
      ${icon(e.icon)}<span class="about"><b>${esc(e.word)}</b>
      <small>${when}${e.yearly ? ' · every year' : ''}${e.start ? ` · ${e.start}` : ''}${eventOnYear(e) ? ' · 🌍' : ''}${past ? ' · past' : ''}${waitTag(e)}</small></span>
      <span class="who">${whoText(e.kids)}</span><span class="swatch" style="background:${e.color}"></span>
    </button>`;
  }).join('') || '<p class="quiet">Nothing yet.</p>';
}

const listOf = (kind) => data()[sync.listName(kind)];
const LEVELS = [['off', 'Off'], ['month', 'Month'], ['year', 'Month + 🌍']];
const levelSeg = (level, attrs) => `<span class="seg3">${LEVELS.map(([v, label]) =>
  `<button type="button" class="${level === v ? 'on' : ''}" ${attrs} data-level="${v}">${label}</button>`).join('')}</span>`;

// Family birthdays or the family's own holidays: tap the name to edit, the switch for where it shows.
function yearlyRows(kind) {
  const list = data().yearly.filter((y) => y.kind === kind)
    .sort((a, b) => a.date.slice(5).localeCompare(b.date.slice(5)));
  return list.map((y) => `<div class="setting holiday">
      <button class="row-edit" data-edit="${kind}" data-id="${y.id}">${icon(y.icon)}<span class="about"><b>${esc(y.word)}</b>
        <small>${dateWords(fromIso(y.date))}${kind === 'birthday' ? ` ${fromIso(y.date).getFullYear()}` : ''}${waitTag(y)}</small></span></button>
      ${levelSeg(y.level, `data-ylevel="${y.id}"`)}</div>`).join('');
}

function kidRows() {
  return state.settings.kids.map((k, i) => `<div class="setting kid-setting k${i % 5}">
      <button class="round" data-avatar="${i}" aria-label="Change face or photo">${icon(k.avatar)}</button>
      <input type="text" maxlength="14" value="${esc(k.name)}" data-kidname="${i}" aria-label="Name">
      <label class="bday">🎂 Birthday<input type="date" value="${esc(k.birthday)}" data-kidbday="${i}" aria-label="Birthday"></label>
      <button class="round small" data-removekid="${i}" aria-label="Remove ${esc(k.name)}"
        ${state.settings.kids.length <= 1 ? 'disabled' : ''}>✕</button>
    </div>`).join('')
    + (state.settings.kids.length < MAX_KIDS ? '<button class="pill dashed" data-addkid>+ Add a kid</button>' : '');
}

function styleChoices() {
  const now = new Date();
  const ctx = { state, kid: null, now, date: startOfDay(now), isToday: true, nm: nowMin(now), tag: () => 0 };
  ctx.nn = nowAndNext(state, ctx.date, null, ctx.nm);
  return DAY_STYLES.map((s) => `<button class="style-pick${state.settings.dayStyle === s.id ? ' on' : ''}" data-style="${s.id}">
      ${dial(s.id, ctx)}<b>${s.name}</b><small>${s.note}</small></button>`).join('');
}

function holidayRows() {
  const year = new Date().getFullYear();
  return HOLIDAYS.map((h) => {
    const d = h.on(year) < startOfDay(new Date()) ? h.on(year + 1) : h.on(year);
    return `<div class="setting holiday">${icon(h.icon)}<span class="about"><b>${h.word}</b><small>${dateWords(d)}</small></span>
      ${levelSeg(holidayLevel(state, h), `data-holiday="${h.id}"`)}</div>`;
  }).join('');
}

// ---------- sharing between phones ----------

let calendars = null;   // the list to pick from while choosing a calendar
const BEFORE_KEY = 'laiko-ratas-before-google';
const hasBefore = () => { try { return Boolean(localStorage.getItem(BEFORE_KEY)); } catch { return false; } };

function syncPanel() {
  const on = sync.isGoogle(state);
  const seg = `<span class="seg3 wide">
    <button class="${on ? '' : 'on'}" data-mode="local">📱 Phone only</button>
    <button class="${on ? 'on' : ''}" data-mode="google" ${google.googleReady() ? '' : 'disabled'}>📅 Google Calendar</button></span>`;
  if (!google.googleReady()) {
    return `${seg}<p class="note">Each phone keeps its own things; move them with a backup file below.
      To share through a Google calendar instead, follow <b>SETUP-GOOGLE.md</b> in the app's GitHub repository
      and paste the client ID into <code>docs/js/config.js</code>.</p>`;
  }
  if (calendars) {
    return `${seg}<p class="note">Choose the shared calendar. The app reads and changes only this one.</p>
      <div class="rows">${calendars.map((c) => `<button class="row" data-pickcal="${esc(c.id)}">
        <span class="swatch" style="background:${esc(c.color || '#2AA9E0')}"></span>
        <span class="about"><b>${esc(c.name)}</b><small>${c.primary ? 'your main calendar' : c.id === state.settings.google?.calendarId ? 'chosen before' : ''}</small></span></button>`).join('')
        || '<p class="quiet">No calendars you can change. Create one in Google Calendar first (see SETUP-GOOGLE.md).</p>'}</div>
      <button class="pill" data-cancelpick>Cancel</button>`;
  }
  if (!on) {
    return `${seg}<p class="note">Now each phone keeps its own things. With Google Calendar, activities, dates,
      birthdays and your own holidays live in one shared calendar that every phone reads and changes.
      Faces, photos and the other settings stay on each phone; move them with <b>Save settings</b> below.</p>
      ${hasBefore() ? '<button class="pill" data-restorebefore>↩ Load the backup made when switching</button>' : ''}`;
  }
  const g = state.settings.google;
  const cloud = state.cloud || sync.emptyCloud();
  const left = sync.notCopied(state).length;
  const when = cloud.at ? new Date(cloud.at).toLocaleString('lt-LT', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'never';
  return `${seg}
    <div class="setting"><span class="about"><b>📅 ${esc(g.calendarName || 'Calendar')}</b>
      <small>${google.signedIn() ? `Read ${when}` : `Not connected (last read ${when}). The kids still see that copy.`}</small></span>
      <button class="pill strong" data-syncnow>${google.signedIn() ? '🔄 Sync now' : '🔑 Connect'}</button></div>
    ${left ? `<p class="note"><b>${left} of this phone's own things are not in the calendar.</b>
      Ones that failed to copy still show (⏳ in the lists above); the others are kept aside on this phone.</p>
      <div class="buttons"><button class="pill" data-copyphone>Copy them into the calendar</button></div>` : ''}
    ${cloud.skipped ? `<p class="note">${cloud.skipped} event(s) in the calendar repeat in a way the app can't show (e.g. every month, or all day every week) and are left out.</p>` : ''}
    <div class="buttons"><button class="pill" data-changecal>Change calendar</button></div>`;
}

async function startGoogle() {
  try {
    if (!google.signedIn()) await google.signIn();
    calendars = await google.writableCalendars();
    calendars.sort((a, b) => (b.id === state.settings.google?.calendarId) - (a.id === state.settings.google?.calendarId) || a.primary - b.primary);
    render();
  } catch (e) {
    toast(e.message);
  }
}

async function pickCalendar(id) {
  const c = calendars.find((x) => x.id === id);
  if (!c) return;
  calendars = null;
  const wasOn = sync.isGoogle(state);
  if (!wasOn) {
    // A safety copy of everything as it was, in case the switch goes wrong.
    try { localStorage.setItem(BEFORE_KEY, JSON.stringify(state)); } catch { /* storage full: carry on */ }
  }
  if (wasOn && c.id !== state.settings.google.calendarId) {
    // Phone items copied to the old calendar are not in the new one.
    for (const l of ['activities', 'events', 'yearly']) for (const i of state[l]) { delete i.copyState; delete i.gId; }
  }
  state.settings.google = { calendarId: c.id, calendarName: c.name, color: c.color };
  state.settings.mode = 'google';
  state.cloud = sync.emptyCloud();
  try {
    await sync.pull(state);
  } catch (e) {
    toast(`Could not read the calendar: ${e.message}`);
  }
  commit();
  const n = sync.notCopied(state).length;
  if (n && await ask(`Copy this phone's ${n} activities, dates and birthdays into "${c.name}"? Without copying they are kept aside on this phone.`, 'Copy')) {
    await copyPhone();
  }
}

async function copyPhone() {
  toast('Copying…');
  const r = await sync.copyPhoneItems(state, (i, n) => toast(`Copying ${i} of ${n}…`));
  try { await sync.pull(state); } catch { /* the copy is kept anyway */ }
  commit();
  if (!r.total) return;
  toast(r.failed ? `${r.done} of ${r.total} copied – ${r.failed} not copied${r.lastError ? ` (${r.lastError.message})` : ''}. Try "Copy them" again later.`
    : `All ${r.total} copied into the calendar`);
}

async function syncNow() {
  try {
    if (!google.signedIn()) await google.signIn();
    await sync.pull(state);
    commit();
    toast('Up to date');
  } catch (e) {
    toast(e.message);
    render();
  }
}

async function leaveGoogle() {
  if (!await ask('Stop using the calendar on this phone? It keeps a copy of everything in it, and works on its own again.', 'Stop')) return;
  sync.leaveGoogle(state);
  google.signOut();
  commit();
  toast('This phone works on its own again');
}

function render() {
  const s = state.settings;
  $('parents').innerHTML = `
    <header class="top"><button id="pBack" class="pill">← Done</button><h1>Parents</h1></header>

    <section class="panel">
      <h2>Every week</h2>
      <p class="note">Things on the same days each week. They make up the day dial.
        The ones marked 📅 also show on the week view (football yes, breakfast no).</p>
      <div class="rows">${activityRows()}</div>
      <button class="pill strong add" data-new="activity">+ Add</button>
    </section>

    <section class="panel">
      <h2>Dates</h2>
      <p class="note">Theatre, a trip, a visit, holidays away (family birthdays have their own list below). They show on the week and month;
        the ones marked 🌍 also on the year ring. Give a time to put one on the day dial too.</p>
      <div class="rows">${eventRows()}</div>
      <button class="pill strong add" data-new="event">+ Add</button>
    </section>

    <section class="panel">
      <h2>Day dial</h2>
      <div class="styles">${styleChoices()}</div>
      <div class="setting"><span class="about">Number of a day<small>Weekday: Thursday is 4. Date: the 3rd of December.</small></span>
        <span class="seg3">${[['weekday', 'Weekday'], ['date', 'Date'], ['both', 'Both']].map(([v, label]) => `<button class="${s.numbers === v ? 'on' : ''}" data-numbers="${v}">${label}</button>`).join('')}</span></div>
      <label class="setting">Getting up <input type="time" value="${s.wake}" data-setting="wake"></label>
      <label class="setting">Bedtime <input type="time" value="${s.sleep}" data-setting="sleep"></label>
      <label class="setting">Say "coming soon" this many minutes before
        <span><input type="number" inputmode="numeric" min="1" max="60" value="${s.soon}" data-setting="soon"> min</span></label>
    </section>

    <section class="panel">
      <h2>Kids</h2>
      <p class="note">Tap a face to choose another one or a photo. Birthdays appear on the month and year with the kid's face.
        On the kids' screen, tapping a face shows only that kid's things.</p>
      ${kidRows()}
    </section>

    <section class="panel">
      <h2>Birthdays</h2>
      <p class="note">Mom, dad, grandparents, cousins. Use their photo or a face as the picture; it shows with a 🎂,
        and the birth year gives the age. The kids' own birthdays are set under Kids.</p>
      ${yearlyRows('birthday')}
      <button class="pill strong add" data-new="birthday">+ Add a birthday</button>
    </section>

    <section class="panel">
      <h2>Holidays</h2>
      <p class="note">Show each one on the month only, or on the year ring (🌍) too. Fewer on the ring keeps it easy to read.
        Add your own for any day that comes back every year (a name day, an anniversary).</p>
      ${yearlyRows('holiday')}
      <button class="pill strong add" data-new="holiday">+ Add a holiday</button>
      <div class="builtin">${holidayRows()}</div>
    </section>

    <section class="panel">
      <h2>Sharing between phones</h2>
      ${syncPanel()}
    </section>

    <section class="panel">
      <h2>Files</h2>
      <p class="note"><b>Backup</b> is everything. Loading it replaces what is on this phone.</p>
      <div class="buttons">
        <button class="pill" data-export>⬆ Save backup</button>
        <label class="pill">⬇ Load backup<input type="file" accept="application/json,.json" data-import hidden></label>
      </div>
      <p class="note">${sync.isGoogle(state) ? '<b>Settings</b> are what the calendar does not carry'
        : '<b>Settings</b> are the things that stay on each phone with Google Calendar'}: kids, faces and photos,
        the day dial, holidays, and photo pictures. Use it to set up the tablet or the other phone the same way.</p>
      <div class="buttons">
        <button class="pill" data-exportsettings>⬆ Save settings</button>
        <label class="pill">⬇ Load settings<input type="file" accept="application/json,.json" data-importsettings hidden></label>
      </div>
      <div class="buttons"><button class="pill danger" data-reset>Start over</button></div>
    </section>`;
}

// ---------- the editor ----------

const isYearly = (kind) => kind === 'birthday' || kind === 'holiday';

function openEditor(kind, id) {
  const existing = listOf(kind).find((x) => x.id === id);
  const fresh = kind === 'activity'
    ? { id: newId(), word: '', icon: '⭐', color: COLORS[6], start: '17:00', end: '18:00', days: [], kids: [], week: true }
    : kind === 'event'
      ? { id: newId(), word: '', icon: '⭐', color: COLORS[8], date: iso(addDays(new Date(), 1)), endDate: '', yearly: false, start: '', end: '', kids: [] }
      : { id: newId(), kind, word: '', icon: kind === 'birthday' ? '👩' : '⭐', color: kind === 'birthday' ? COLORS[9] : COLORS[2], date: '', level: 'year' };
  draft = { kind, isNew: !existing, item: structuredClone(existing || fresh) };
  renderEditor();
  $('editor').showModal();
}

function renderEditor() {
  const { kind, item, isNew } = draft;
  const kidsChips = isYearly(kind) ? '' : state.settings.kids.map((k, i) => `<button type="button" class="chipbtn${item.kids.includes(i) ? ' on' : ''}" data-kidchip="${i}">${icon(k.avatar)} ${esc(k.name)}</button>`).join('');
  const when = isYearly(kind) ? `
      <div class="field"><label class="lab">${kind === 'birthday' ? 'Birthday <small>(with the year they were born, for the age)</small>' : 'Date <small>(it comes back on this day every year)</small>'}
        <input type="date" value="${item.date}" data-f="date" required></label></div>
      <div class="field"><span class="lab">Show it on</span>${levelSeg(item.level, 'data-levelpick')}</div>`
    : kind === 'activity' ? `
      <div class="field two"><label>Starts<input type="time" value="${item.start}" data-f="start" required></label>
        <label>Ends<input type="time" value="${item.end}" data-f="end" required></label></div>
      <div class="field"><span class="lab">Days</span>
        <div class="chips">${DAY_SHORT.map((d, i) => `<button type="button" class="chipbtn day${item.days.includes(i) ? ' on' : ''}" data-daychip="${i}">${d}</button>`).join('')}</div>
        <div class="chips small"><button type="button" class="chipbtn" data-days="0,1,2,3,4,5,6">Every day</button>
          <button type="button" class="chipbtn" data-days="0,1,2,3,4">Mon–Fri</button>
          <button type="button" class="chipbtn" data-days="5,6">Weekend</button></div></div>
      <label class="field check"><input type="checkbox" data-f="week" ${onWeekView(item) ? 'checked' : ''}> Show on the week view too</label>`
    : `
      <div class="field two"><label>Date<input type="date" value="${item.date}" data-f="date" required></label>
        <label>Last day <small>(if longer)</small><input type="date" value="${item.endDate}" data-f="endDate"></label></div>
      <label class="field check"><input type="checkbox" data-f="yearly" ${item.yearly ? 'checked' : ''}> Every year (a birthday, a name day)</label>
      <label class="field check"><input type="checkbox" data-f="onYear" ${eventOnYear(item) ? 'checked' : ''}> Show on the year ring too 🌍</label>
      <div class="field two"><label>From <small>(optional)</small><input type="time" value="${item.start}" data-f="start"></label>
        <label>To<input type="time" value="${item.end}" data-f="end"></label></div>`;

  $('editor').innerHTML = `<form class="edit" method="dialog">
    <div class="edit-top">
      <span class="preview" style="--c:${item.color}">${icon(item.icon, 'big')}</span>
      <label class="wordlab">${kind === 'birthday' ? 'Who' : 'Word'} <small>(capitals, Lithuanian)</small>
        <input type="text" value="${esc(item.word)}" data-f="word" maxlength="24"
          autocapitalize="characters" placeholder="${kind === 'birthday' ? 'MAMA' : kind === 'holiday' ? 'VARDADIENIS' : 'FUTBOLAS'}" required></label>
    </div>

    <div class="field"><span class="lab">Picture</span>
      <div class="groups">${EMOJI.map((g, i) => `<button type="button" class="grp${i === emojiGroup ? ' on' : ''}" data-group="${i}" aria-label="${g.name}">${g.icon}</button>`).join('')}</div>
      <div class="emoji-grid">${EMOJI[emojiGroup].list.map((e) => `<button type="button" class="emo-btn${e === item.icon ? ' on' : ''}" data-emoji="${e}">${e}</button>`).join('')}</div>
      <div class="photo-btns">
        <label class="pill">📷 Take a photo<input type="file" accept="image/*" capture="environment" data-photo hidden></label>
        <label class="pill">🖼️ From the phone<input type="file" accept="image/*" data-photo hidden></label>
      </div>
    </div>

    <div class="field"><span class="lab">Colour</span>
      <div class="colors">${COLORS.map((c) => `<button type="button" class="color${c === item.color ? ' on' : ''}" data-color="${c}" style="background:${c}" aria-label="Colour"></button>`).join('')}</div></div>

    ${when}

    ${kidsChips ? `<div class="field"><span class="lab">For <small>(none chosen = everyone)</small></span><div class="chips">${kidsChips}</div></div>` : ''}

    <div class="edit-buttons">
      ${isNew ? '' : '<button type="button" class="pill danger" data-delete>Delete</button>'}
      <span class="grow"></span>
      <button type="button" class="pill" data-cancel>Cancel</button>
      <button type="submit" class="pill strong" data-save>Save</button>
    </div>
  </form>`;
}

// ---------- a kid's face: an emoji or a photo ----------

function openFacePicker(index) {
  draft = { kind: 'face', index };
  emojiGroup = Math.max(0, EMOJI.findIndex((g) => g.name === 'Animals'));
  renderFacePicker();
  $('editor').showModal();
}

function renderFacePicker() {
  const kid = state.settings.kids[draft.index];
  $('editor').innerHTML = `<form class="edit" method="dialog">
    <div class="edit-top"><span class="preview" style="--c:var(--kid${draft.index % 5})">${icon(kid.avatar, 'big')}</span>
      <b class="wordlab">${esc(kid.name)}<small>Choose a face or a photo</small></b></div>
    <div class="field">
      <div class="groups">${EMOJI.map((g, i) => `<button type="button" class="grp${i === emojiGroup ? ' on' : ''}" data-group="${i}" aria-label="${g.name}">${g.icon}</button>`).join('')}</div>
      <div class="emoji-grid">${EMOJI[emojiGroup].list.map((e) => `<button type="button" class="emo-btn${e === kid.avatar ? ' on' : ''}" data-emoji="${e}">${e}</button>`).join('')}</div>
      <div class="photo-btns">
        <label class="pill">📷 Take a photo<input type="file" accept="image/*" capture="user" data-photo hidden></label>
        <label class="pill">🖼️ From the phone<input type="file" accept="image/*" data-photo hidden></label>
      </div>
    </div>
    <div class="edit-buttons"><span class="grow"></span><button type="button" class="pill" data-cancel>Close</button></div>
  </form>`;
}

function setFace(pic) {
  state.settings.kids[draft.index].avatar = pic;
  $('editor').close();
  draft = null;
  commit();
}

// Keeps typed values when the editor redraws (choosing a picture or a colour redraws it).
function readFields() {
  for (const input of $('editor').querySelectorAll('[data-f]')) {
    const f = input.dataset.f;
    draft.item[f] = input.type === 'checkbox' ? input.checked : input.value;
  }
}

function saveDraft() {
  readFields();
  const { kind, item, isNew } = draft;
  item.word = item.word.trim().toLocaleUpperCase('lt');
  if (!item.word) return toast('Write a word, e.g. FUTBOLAS');
  if (isYearly(kind)) {
    if (!item.date) return toast(kind === 'birthday' ? 'Choose the birthday' : 'Choose a date');
  } else if (kind === 'activity') {
    if (!item.start || !item.end || item.start === item.end) return toast('Choose when it starts and ends');
    if (!item.days.length) return toast('Choose at least one day');
    item.days.sort();
  } else {
    if (!item.date) return toast('Choose a date');
    if (item.endDate && item.endDate <= item.date) item.endDate = '';
    if (!item.start || !item.end || toMin(item.end) <= toMin(item.start)) { item.start = ''; item.end = ''; }
  }
  store(kind, item, isNew);
}

// Saves an item: on the phone, or in calendar mode into the calendar (the editor stays open if that fails).
async function store(kind, item, isNew) {
  if (sync.isGoogle(state)) {
    const btn = $('editor').querySelector('[data-save]');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    try {
      await sync.saveItem(state, kind, item);
    } catch (e) {
      if (btn) { btn.disabled = false; btn.textContent = 'Save'; }
      return void toast(`Not saved: ${e.message}`);
    }
  } else {
    const list = listOf(kind);
    if (isNew) list.push(item);
    else list.splice(list.findIndex((x) => x.id === item.id), 1, item);
  }
  if ($('editor').open) $('editor').close();
  draft = null;
  commit();
  toast(`${item.word} saved`);
}

async function remove(kind, item) {
  if (sync.isGoogle(state)) {
    try {
      await sync.deleteItem(state, kind, item);
    } catch (e) {
      return void toast(`Not deleted: ${e.message}`);
    }
  } else {
    const list = listOf(kind);
    list.splice(list.findIndex((x) => x.id === item.id), 1);
  }
  if ($('editor').open) $('editor').close();
  draft = null;
  commit();
}

// ---------- events ----------

function bind() {
  bound = true;

  $('parents').addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('#pBack')) return void api.close();
    const edit = t.closest('[data-edit]');
    if (edit) return void openEditor(edit.dataset.edit, edit.dataset.id);
    const add = t.closest('[data-new]');
    if (add) return void openEditor(add.dataset.new);
    const style = t.closest('[data-style]');
    if (style) { state.settings.dayStyle = style.dataset.style; commit(); return void toast('Day dial changed'); }
    if (t.closest('[data-addkid]')) {
      const taken = state.settings.kids.map((k) => k.avatar);
      state.settings.kids.push({ name: `Kid ${state.settings.kids.length + 1}`, avatar: AVATARS.find((a) => !taken.includes(a)), birthday: '' });
      return void commit();
    }
    const rm = t.closest('[data-removekid]');
    if (rm) return void removeKid(Number(rm.dataset.removekid));
    const av = t.closest('[data-avatar]');
    if (av) return void openFacePicker(Number(av.dataset.avatar));
    const ylev = t.closest('[data-ylevel]');
    if (ylev) {
      const y = data().yearly.find((x) => x.id === ylev.dataset.ylevel);
      if (!y) return;
      if (sync.isGoogle(state)) return void store(y.kind, { ...y, level: ylev.dataset.level }, false);
      y.level = ylev.dataset.level;
      return void commit();
    }
    const hol = t.closest('[data-holiday]');
    if (hol) { state.settings.holidays[hol.dataset.holiday] = hol.dataset.level; return void commit(); }
    const num = t.closest('[data-numbers]');
    if (num) { state.settings.numbers = num.dataset.numbers; return void commit(); }
    if (t.closest('[data-export]')) return void exportBackup();
    if (t.closest('[data-exportsettings]')) return void exportSettings();
    const mode = t.closest('[data-mode]');
    if (mode) {
      if (mode.dataset.mode === 'google' && !sync.isGoogle(state)) return void startGoogle();
      if (mode.dataset.mode === 'local' && sync.isGoogle(state)) return void leaveGoogle();
      if (mode.dataset.mode === 'local') { calendars = null; return void render(); }
      return;
    }
    const pick = t.closest('[data-pickcal]');
    if (pick) return void pickCalendar(pick.dataset.pickcal);
    if (t.closest('[data-cancelpick]')) { calendars = null; return void render(); }
    if (t.closest('[data-changecal]')) return void startGoogle();
    if (t.closest('[data-syncnow]')) return void syncNow();
    if (t.closest('[data-copyphone]')) return void copyPhone();
    if (t.closest('[data-restorebefore]')) return void restoreBefore();
    if (t.closest('[data-reset]')) {
      ask('Delete everything and start again with the examples?', 'Delete everything')
        .then((yes) => { if (yes) { resetAll(); location.reload(); } });
    }
  });

  $('parents').addEventListener('change', (e) => {
    const t = e.target;
    const d = t.dataset;
    if (d.setting) {
      if (d.setting === 'soon') { const v = Math.round(Number(t.value)); if (v >= 1) state.settings.soon = v; } else if (t.value) state.settings[d.setting] = t.value;
      api.save();
      if (d.setting !== 'soon') render();   // the dial previews depend on these
    }
    if (d.kidname !== undefined) { state.settings.kids[d.kidname].name = t.value.trim() || `Kid ${Number(d.kidname) + 1}`; api.save(); }
    if (d.kidbday !== undefined) { state.settings.kids[d.kidbday].birthday = t.value; api.save(); }
    if (d.import !== undefined && t.files[0]) importBackup(t.files[0]);
    if (d.importsettings !== undefined && t.files[0]) importSettings(t.files[0]);
  });

  const ed = $('editor');
  ed.addEventListener('click', async (e) => {
    const t = e.target;
    if (t === ed || t.closest('[data-cancel]')) { ed.close(); draft = null; return; }
    if (!draft) return;
    const b = t.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.save !== undefined) { e.preventDefault(); return void saveDraft(); }
    if (d.delete !== undefined) {
      const { kind, item } = draft;
      if (!await ask(`Delete ${item.word || 'this'}?`, 'Delete')) return;
      return void remove(kind, item);
    }
    if (draft.kind === 'face') {
      if (d.emoji) return void setFace(d.emoji);
      if (d.group !== undefined) { emojiGroup = Number(d.group); renderFacePicker(); }
      return;
    }
    readFields();
    if (d.group !== undefined) emojiGroup = Number(d.group);
    if (d.emoji) draft.item.icon = d.emoji;
    if (d.color) draft.item.color = d.color;
    if (d.kidchip !== undefined) toggle(draft.item.kids, Number(d.kidchip));
    if (d.daychip !== undefined) toggle(draft.item.days, Number(d.daychip));
    if (d.days) draft.item.days = d.days.split(',').map(Number);
    if (d.levelpick !== undefined) draft.item.level = d.level;
    const scroll = ed.querySelector('.edit')?.scrollTop || 0;
    renderEditor();
    ed.querySelector('.edit').scrollTop = scroll;
  });

  ed.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-photo]') || !e.target.files[0] || !draft) return;
    try {
      const photo = await shrinkPhoto(e.target.files[0]);
      if (draft.kind === 'face') return void setFace(photo);
      readFields();
      draft.item.icon = photo;
      renderEditor();
    } catch {
      toast('Could not open that picture');
    }
  });

  ed.addEventListener('submit', (e) => { e.preventDefault(); saveDraft(); });
}

const toggle = (list, value) => {
  const i = list.indexOf(value);
  if (i >= 0) list.splice(i, 1); else list.push(value);
};

async function removeKid(index) {
  const { kids } = state.settings;
  if (kids.length <= 1 || !kids[index]) return;
  if (!await ask(`Remove ${kids[index].name}?`, 'Remove')) return;
  kids.splice(index, 1);
  // Items that were for this kid keep pointing at the right kids.
  for (const item of [...state.activities, ...state.events]) {
    item.kids = (item.kids || []).filter((k) => k !== index).map((k) => (k > index ? k - 1 : k));
  }
  commit();
}

// On a phone this opens the share sheet (Drive, Messenger, e-mail, Files…); elsewhere it downloads.
async function shareFile(name, text) {
  const file = new File([text], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      return;
    }
  } catch (e) {
    if (e.name === 'AbortError') return;   // closed the share sheet
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function exportBackup() {
  shareFile(`laiko-ratas-${iso(new Date())}.json`, JSON.stringify(state, null, 1));
}

// Puts a full backup's things on this phone. A backup from a phone in calendar mode carries
// the calendar's copy; it becomes this phone's own things.
function applyBackup(backup) {
  const b = structuredClone(backup);
  b.yearly = Array.isArray(b.yearly) ? b.yearly : [];
  if (b.settings.mode === 'google') sync.leaveGoogle(b);
  const keep = { mode: state.settings.mode, google: state.settings.google };
  state.settings = { ...state.settings, ...b.settings, ...keep };
  state.photos = { ...(b.photos || {}) };
  for (const l of ['activities', 'events', 'yearly']) {
    // In calendar mode these are this phone's own things, kept aside until copied.
    state[l] = b[l].map(({ copyState, gId, ...item }) => item);
  }
}

async function importBackup(file) {
  try {
    const backup = JSON.parse(await file.text());
    if (!backup.settings || !Array.isArray(backup.activities) || !Array.isArray(backup.events)) throw new Error('not ours');
    if (!await ask(sync.isGoogle(state)
      ? 'Replace the settings and this phone\'s own things with the backup? The calendar is not changed; use "Copy them" to put the backup\'s things into it.'
      : 'Replace everything on this phone with the backup?', 'Replace')) return;
    applyBackup(backup);
    commit();
    toast('Backup loaded');
  } catch {
    toast('That file is not a Laiko ratas backup');
  }
}

async function restoreBefore() {
  if (!await ask('Go back to everything as it was when this phone switched to Google Calendar?', 'Go back')) return;
  try {
    applyBackup(JSON.parse(localStorage.getItem(BEFORE_KEY)));
    commit();
    toast('Back as it was');
  } catch {
    toast('That backup could not be read');
  }
}

// Settings: what stays on each phone in calendar mode.
function exportSettings() {
  const { mode, ...settings } = state.settings;
  shareFile(`laiko-ratas-settings-${iso(new Date())}.json`,
    JSON.stringify({ app: 'laiko-ratas', type: 'settings', version: 1, settings, photos: state.photos || {} }, null, 1));
}

async function importSettings(file) {
  try {
    const f = JSON.parse(await file.text());
    if (f.app !== 'laiko-ratas' || f.type !== 'settings' || !f.settings) {
      return void toast(Array.isArray(f.activities) ? 'That is a full backup: use Load backup' : 'That file is not Laiko ratas settings');
    }
    if (!await ask('Replace the kids, faces and other settings on this phone with the ones in the file?', 'Replace')) return;
    const { mode, google: g, ...rest } = f.settings;
    state.settings = { ...state.settings, ...rest };
    // The calendar choice comes along only if this phone has none yet.
    if (!state.settings.google?.calendarId && g?.calendarId) state.settings.google = g;
    state.photos = { ...(state.photos || {}), ...(f.photos || {}) };
    if (state.cloud) {
      for (const l of ['activities', 'events', 'yearly']) {
        for (const item of state.cloud[l]) if (state.photos[item.id]) item.icon = state.photos[item.id];
      }
    }
    commit();
    toast('Settings loaded');
  } catch {
    toast('That file is not Laiko ratas settings');
  }
}

// Parents' corner: weekly activities, dated events, kids, holidays, the day dial's look, backup.

import { DAY_SHORT, HOLIDAYS, addDays, eventOnYear, fromIso, holidayLevel, iso, nowMin, onWeekView, startOfDay, toMin } from './calendar.js';
import { DAY_STYLES, dial, nowAndNext } from './day.js';
import { EMOJI, shrinkPhoto } from './pictures.js';
import { AVATARS, COLORS, newId, resetAll } from './store.js';
import { $, ask, esc, icon, toast } from './util.js';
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

function activityRows() {
  const list = [...state.activities].sort((a, b) => toMin(a.start) - toMin(b.start));
  return list.map((a) => `<button class="row" data-edit="activity" data-id="${a.id}">
      ${icon(a.icon)}<span class="about"><b>${esc(a.word)}</b>
      <small>${a.start}–${a.end} · ${daysText(a.days)}${onWeekView(a) ? ' · 📅' : ''}</small></span>
      <span class="who">${whoText(a.kids)}</span><span class="swatch" style="background:${a.color}"></span>
    </button>`).join('') || '<p class="quiet">Nothing yet.</p>';
}

function eventRows() {
  const today = iso(new Date());
  const list = [...state.events].sort((a, b) => a.date.localeCompare(b.date));
  return list.map((e) => {
    const past = !e.yearly && (e.endDate || e.date) < today;
    const when = `${dateWords(fromIso(e.date))}${e.endDate && e.endDate > e.date ? ` – ${dateWords(fromIso(e.endDate))}` : ''}`;
    return `<button class="row${past ? ' past' : ''}" data-edit="event" data-id="${e.id}">
      ${icon(e.icon)}<span class="about"><b>${esc(e.word)}</b>
      <small>${when}${e.yearly ? ' · every year' : ''}${e.start ? ` · ${e.start}` : ''}${eventOnYear(e) ? ' · 🌍' : ''}${past ? ' · past' : ''}</small></span>
      <span class="who">${whoText(e.kids)}</span><span class="swatch" style="background:${e.color}"></span>
    </button>`;
  }).join('') || '<p class="quiet">Nothing yet.</p>';
}

const listOf = (kind) => (kind === 'activity' ? state.activities : kind === 'event' ? state.events : state.yearly);
const LEVELS = [['off', 'Off'], ['month', 'Month'], ['year', 'Month + 🌍']];
const levelSeg = (level, attrs) => `<span class="seg3">${LEVELS.map(([v, label]) =>
  `<button type="button" class="${level === v ? 'on' : ''}" ${attrs} data-level="${v}">${label}</button>`).join('')}</span>`;

// Family birthdays or the family's own holidays: tap the name to edit, the switch for where it shows.
function yearlyRows(kind) {
  const list = state.yearly.filter((y) => y.kind === kind)
    .sort((a, b) => a.date.slice(5).localeCompare(b.date.slice(5)));
  return list.map((y) => `<div class="setting holiday">
      <button class="row-edit" data-edit="${kind}" data-id="${y.id}">${icon(y.icon)}<span class="about"><b>${esc(y.word)}</b>
        <small>${dateWords(fromIso(y.date))}${kind === 'birthday' ? ` ${fromIso(y.date).getFullYear()}` : ''}</small></span></button>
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
      <h2>Backup</h2>
      <p class="note">Everything is saved only on this phone. Save a backup file to move it to another phone.</p>
      <div class="buttons">
        <button class="pill" data-export>⬇ Save backup</button>
        <label class="pill">⬆ Load backup<input type="file" accept="application/json,.json" data-import hidden></label>
        <button class="pill danger" data-reset>Start over</button>
      </div>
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
  const list = listOf(kind);
  if (isNew) list.push(item);
  else list.splice(list.findIndex((x) => x.id === item.id), 1, item);
  $('editor').close();
  draft = null;
  commit();
  toast(`${item.word} saved`);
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
      const y = state.yearly.find((x) => x.id === ylev.dataset.ylevel);
      if (y) y.level = ylev.dataset.level;
      return void commit();
    }
    const hol = t.closest('[data-holiday]');
    if (hol) { state.settings.holidays[hol.dataset.holiday] = hol.dataset.level; return void commit(); }
    const num = t.closest('[data-numbers]');
    if (num) { state.settings.numbers = num.dataset.numbers; return void commit(); }
    if (t.closest('[data-export]')) return void exportBackup();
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
      const list = listOf(kind);
      list.splice(list.findIndex((x) => x.id === item.id), 1);
      ed.close();
      draft = null;
      return void commit();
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

function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `laiko-ratas-${iso(new Date())}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!data.settings || !Array.isArray(data.activities) || !Array.isArray(data.events)) throw new Error('not ours');
    if (!await ask('Replace everything on this phone with the backup?', 'Replace')) return;
    state.settings = { ...state.settings, ...data.settings };
    state.activities = data.activities;
    state.events = data.events;
    state.yearly = Array.isArray(data.yearly) ? data.yearly : [];
    commit();
    toast('Backup loaded');
  } catch {
    toast('That file is not a Laiko ratas backup');
  }
}

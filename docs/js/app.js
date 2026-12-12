import { DAY_WORDS, addDays, duration, hhmm, nights, nowMin, sameDay, sleepsUntil, startOfDay, weekday } from './calendar.js';
import { openCountdown } from './countdown.js';
import { nowAndNext, renderDay } from './day.js';
import { renderMonth } from './month.js';
import { openParents } from './parents.js';
import { load, save } from './store.js';
import * as google from './google.js';
import { isGoogle, pull, viewState } from './sync.js';
import { $, esc, icon, isPhoto, toast } from './util.js';
import { dateWords, numBadge, renderWeek, showDate, showWeekday } from './week.js';
import { renderYear } from './year.js';

const state = load();

// What the kids are looking at. Remembered so the app opens where it was left.
const UI_KEY = 'laiko-ratas-ui';
const ui = { tab: 'day', kid: null, dayShift: 0, weekShift: 0, weekDay: null, monthShift: 0, monthDay: null, yearShift: 0, yearMonth: null };
try { Object.assign(ui, JSON.parse(localStorage.getItem(UI_KEY) || '{}'), { dayShift: 0, weekShift: 0, monthShift: 0, yearShift: 0, weekDay: null, monthDay: null }); } catch { /* defaults */ }
const keepUi = () => { try { localStorage.setItem(UI_KEY, JSON.stringify({ tab: ui.tab, kid: ui.kid })); } catch { /* fine */ } };
if (ui.kid !== null && !state.settings.kids[ui.kid]) ui.kid = null;

// Things drawn on screen are tagged with a number; tapping one opens its details.
let tagged = [];
const tag = (item) => tagged.push(item) - 1;

function context() {
  const now = new Date();
  const date = addDays(startOfDay(now), ui.tab === 'day' ? ui.dayShift : 0);
  const isToday = sameDay(date, now);
  const nm = isToday ? nowMin(now) : null;
  // In calendar mode the screens show the calendar's things (see sync.js).
  const shown = viewState(state);
  const ctx = { state: shown, kid: ui.kid, now, date, isToday, nm, tag };
  ctx.nn = nowAndNext(shown, date, ui.kid, nm ?? -1);
  return ctx;
}

function renderHeader(ctx) {
  $('todayWord').textContent = DAY_WORDS[weekday(ctx.now)];
  $('todayNum').innerHTML = showWeekday(state) ? numBadge(ctx.now) : '';
  $('todayDate').textContent = showDate(state) ? dateWords(ctx.now) : '';
  $('kidPick').innerHTML = state.settings.kids.map((k, i) => `<button class="face k${i % 5}${ui.kid === i ? ' on' : ''}"
      data-kid="${i}" aria-pressed="${ui.kid === i}" aria-label="${esc(k.name)}">${icon(k.avatar)}</button>`).join('');
  $('kidPick').classList.toggle('filtered', ui.kid !== null);
  for (const b of $('tabs').querySelectorAll('[data-tab]')) b.classList.toggle('on', b.dataset.tab === ui.tab);
  // In calendar mode, a small button appears when Google needs a tap to connect again.
  $('cloud').hidden = !(isGoogle(state) && !google.signedIn());
}

function dayNav(ctx) {
  const n = ui.dayShift;
  const label = n === 0 ? 'ŠIANDIEN' : n === 1 ? 'RYTOJ' : n === -1 ? 'VAKAR' : DAY_WORDS[weekday(ctx.date)];
  return `<div class="nav-head day-nav">
    <button class="round" data-dayshift="-1" aria-label="Previous day">◀</button>
    <b class="nav-label">${showWeekday(state) ? numBadge(ctx.date) : ''}<span class="word">${label}</span>
      ${n && showDate(state) ? `<small>${dateWords(ctx.date)}</small>` : ''}</b>
    ${n ? '<button class="round today-btn" data-dayshift="0" aria-label="Today">☀️</button>' : ''}
    <button class="round" data-dayshift="1" aria-label="Next day">▶</button>
  </div>`;
}

function render() {
  if (!$('parents').hidden) return;
  tagged = [];
  const ctx = context();
  renderHeader(ctx);
  let html = '';
  if (ui.tab === 'day') html = renderDay(ctx).replace('<div class="side">', `<div class="side">${dayNav(ctx)}`);
  else if (ui.tab === 'week') html = renderWeek(ctx, ui);
  else if (ui.tab === 'month') html = renderMonth(ctx, ui);
  else html = renderYear(ctx, ui);
  $('view').innerHTML = html;
  $('view').dataset.view = ui.tab;
}

// ---------- details of one thing, big ----------

function showDetail(item) {
  const lines = [];
  if (item.from !== undefined && item.to !== undefined) {
    lines.push(`<p class="big-time">${hhmm(item.from)} – ${hhmm(item.to % 1440)}</p>`);
    const mins = (item.to - item.from + 1440) % 1440 || 1440;
    lines.push(`<p>${duration(mins)}</p>${durationPicture(mins)}`);
  } else if (item.start && item.end) {
    lines.push(`<p class="big-time">${item.start} – ${item.end}</p>`);
  }
  if (item.days && item.days.length < 7 && !item.date) {
    lines.push(`<p class="days">${item.days.map((d) => `<span>${DAY_WORDS[d]}</span>`).join('')}</p>`);
  }
  if (item.day) {
    const n = sleepsUntil(new Date(), item.day);
    // Within a week the weekday says it all; further away the date helps the grown-ups.
    const withDate = showDate(state) || Math.abs(n) > 6;
    lines.push(`<p class="when">${showWeekday(state) ? numBadge(item.day) : ''}${DAY_WORDS[weekday(item.day)].toLowerCase()}${withDate ? `, ${dateWords(item.day)}` : ''}</p>`);
    if (n === 0) lines.push('<p class="word">ŠIANDIEN!</p>');
    else if (n === 1) lines.push('<p class="word">RYTOJ!</p>');
    else if (n > 1) lines.push(`<p>dar ${nights(n)}</p><p class="sleeps">${'🌙'.repeat(Math.min(n, 31))}${n > 31 ? '…' : ''}</p>`);
  }
  if (item.kind === 'birthday' && item.age > 0) lines.push(`<p class="age">${icon(item.who)} 🎂 ${item.age}</p>`);
  const who = (item.kids || []).map((k) => state.settings.kids[k]?.avatar).filter(Boolean).map((a) => icon(a)).join(' ');
  $('detail').innerHTML = `<form method="dialog" class="detail-body" style="--c:${item.color}">
    ${icon(item.icon, 'huge')}
    <h2 class="word">${esc(item.word)}</h2>
    ${who ? `<p class="who">${who}</p>` : ''}
    ${lines.join('')}
    <button class="pill strong" autofocus>Gerai 👍</button>
  </form>`;
  $('detail').showModal();
}

// A length kids can see: one block per quarter hour, grouped by hour.
function durationPicture(mins) {
  if (mins > 4 * 60) return '';
  const quarters = Math.max(1, Math.round(mins / 15));
  const hours = [];
  for (let q = 0; q < quarters; q += 4) hours.push(`<span class="hour">${'<i></i>'.repeat(Math.min(4, quarters - q))}</span>`);
  return `<p class="quarters">${hours.join('')}</p>`;
}

$('detail').addEventListener('click', (e) => { if (e.target === $('detail')) $('detail').close(); });

// ---------- taps ----------

$('view').addEventListener('click', (e) => {
  const t = e.target.closest('[data-d],[data-countdown],[data-dayshift],[data-week],[data-weekday],[data-month],[data-monthday],[data-year],[data-yearmonth],[data-yearopen],[data-openday]');
  if (!t) return;
  const d = t.dataset;
  if (d.d !== undefined) return void showDetail(tagged[Number(d.d)]);
  if (d.countdown !== undefined) return void openCountdown(nextTarget());
  if (d.dayshift !== undefined) ui.dayShift = d.dayshift === '0' ? 0 : ui.dayShift + Number(d.dayshift);
  if (d.week !== undefined) { ui.weekShift = d.week === '0' ? 0 : ui.weekShift + Number(d.week); ui.weekDay = null; }
  if (d.weekday !== undefined) {
    const monday = addDays(startOfDay(new Date()), -weekday(new Date()) + ui.weekShift * 7);
    ui.weekDay = addDays(monday, Number(d.weekday));
  }
  if (d.month !== undefined) { ui.monthShift = d.month === '0' ? 0 : ui.monthShift + Number(d.month); ui.monthDay = null; }
  if (d.monthday !== undefined) {
    const now = new Date();
    const day = new Date(now.getFullYear(), now.getMonth() + ui.monthShift, Number(d.monthday));
    ui.monthDay = ui.monthDay && sameDay(ui.monthDay, day) ? null : day;
  }
  if (d.year !== undefined) { ui.yearShift = d.year === '0' ? 0 : ui.yearShift + Number(d.year); ui.yearMonth = null; }
  // A month on the ring: the first tap shows its name and things, the second opens it.
  const shownMonth = ui.yearMonth ?? (ui.yearShift === 0 ? new Date().getMonth() : 0);
  const openMonth = d.yearopen ?? (d.yearmonth !== undefined && Number(d.yearmonth) === shownMonth ? d.yearmonth : undefined);
  if (openMonth !== undefined) {
    ui.monthShift = ui.yearShift * 12 + Number(openMonth) - new Date().getMonth();
    ui.monthDay = null;
    ui.tab = 'month';
  } else if (d.yearmonth !== undefined) {
    ui.yearMonth = Number(d.yearmonth);
  }
  if (d.openday !== undefined) {
    ui.dayShift = sleepsUntil(new Date(), new Date(d.openday));
    ui.tab = 'day';
  }
  render();
});

// ---------- calendar mode: read the calendar now and then ----------

let pulling = false;
async function refresh(force = false) {
  if (!isGoogle(state) || pulling || !google.signedIn() || !$('parents').hidden) return;
  if (!force && state.cloud && Date.now() - state.cloud.at < 2 * 60000) return;
  pulling = true;
  try {
    await pull(state);
    save(state);
  } catch {
    // Offline or signed out: the kids keep seeing the last copy.
  } finally {
    pulling = false;
    render();
  }
}

$('cloud').addEventListener('click', async () => {
  try {
    await google.signIn();
    await refresh(true);
  } catch (e) {
    toast(e.message);
  }
});

// The next thing today, as something the countdown can count down to.
function nextTarget() {
  const now = new Date();
  const { next } = nowAndNext(viewState(state), startOfDay(now), ui.kid, nowMin(now));
  return next && { word: next.item.word, icon: next.item.icon, color: next.item.color,
    at: startOfDay(now).getTime() + next.start * 60000 };
}

$('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  // The timer is not a page of its own: it opens the big countdown on top.
  if (b.dataset.tab === 'timer') return void openCountdown(nextTarget(), true);
  if (ui.tab === b.dataset.tab) {
    // Tapping the open tab again goes back to today.
    Object.assign(ui, { dayShift: 0, weekShift: 0, weekDay: null, monthShift: 0, monthDay: null, yearShift: 0, yearMonth: null });
  }
  ui.tab = b.dataset.tab;
  keepUi();
  render();
});

$('kidPick').addEventListener('click', (e) => {
  const b = e.target.closest('[data-kid]');
  if (!b) return;
  const i = Number(b.dataset.kid);
  ui.kid = ui.kid === i ? null : i;
  keepUi();
  render();
  const face = (k) => (isPhoto(k.avatar) ? '' : `${k.avatar} `);
  toast(ui.kid === null ? `VISI ${state.settings.kids.map((k) => face(k)).join('')}` : `${face(state.settings.kids[i])}${state.settings.kids[i].name}`);
});

// The gear opens only on a long press, so kids don't wander into settings.
let gearTimer;
let gearOpened = false;
$('gear').addEventListener('pointerdown', () => {
  gearOpened = false;
  gearTimer = setTimeout(() => { gearOpened = true; showParents(); }, 700);
});
for (const type of ['pointerup', 'pointerleave', 'pointercancel']) {
  $('gear').addEventListener(type, () => clearTimeout(gearTimer));
}
$('gear').addEventListener('click', () => { if (!gearOpened) toast('Hold the gear to open parent settings'); });
$('gear').addEventListener('contextmenu', (e) => e.preventDefault());

function showParents() {
  $('kids').hidden = true;
  $('parents').hidden = false;
  window.scrollTo(0, 0);
  openParents(state, {
    save: () => save(state),
    close: () => {
      $('parents').hidden = true;
      $('kids').hidden = false;
      if (ui.kid !== null && !state.settings.kids[ui.kid]) ui.kid = null;
      render();
      refresh();
    },
  });
}

// ---------- keep the clock moving ----------

setInterval(() => { if (!document.hidden && !$('detail').open) render(); }, 15000);
setInterval(() => { if (!document.hidden) refresh(); }, 5 * 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); refresh(); } });
window.addEventListener('resize', () => render());

render();
refresh(true);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// The month view: a normal calendar page, Monday first, with the big things marked
// and a countdown in nights for whatever is coming.

import { DAY_SHORT, DAY_WORDS, MONTH_WORDS, addDays, eventsOn, mondayOf, nights, sameDay, sleepsUntil, upcoming, weekday } from './calendar.js';
import { dateWords } from './week.js';
import { esc, icon } from './util.js';

export function soonList(ctx, count) {
  const list = upcoming(ctx.state, ctx.now, count, ctx.kid);
  if (!list.length) return '';
  return `<div class="soon-list"><h3 class="word">NETRUKUS</h3>${list.map((e) => `
    <button class="srow" data-d="${ctx.tag({ ...e })}" style="--c:${e.color}">
      ${icon(e.icon, 'big')}
      <span class="txt"><b class="word">${esc(e.word)}</b>${e.badge ? `<span class="badge">${e.badge}</span>` : ''}
        <small>${dateWords(e.day)} · ${e.sleeps === 0 ? 'ŠIANDIEN' : e.sleeps === 1 ? 'RYTOJ' : `dar ${nights(e.sleeps)}`}</small></span>
      ${e.sleeps > 0 && e.sleeps <= 14 ? `<span class="sleeps-mini">${'🌙'.repeat(e.sleeps)}</span>` : ''}
    </button>`).join('')}</div>`;
}

export function renderMonth(ctx, ui) {
  const today = ctx.now;
  const first = new Date(today.getFullYear(), today.getMonth() + ui.monthShift, 1);
  const start = mondayOf(first);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  const weeks = Math.ceil((weekday(first) + last.getDate()) / 7);

  const cells = [];
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(start, i);
    const inMonth = d.getMonth() === first.getMonth();
    const events = inMonth ? eventsOn(ctx.state, d, ctx.kid) : [];
    // Several-day things (a trip, holidays) also paint a band along the bottom of each day.
    const band = events.find((e) => e.endDate && e.endDate > e.date);
    const isToday = sameDay(d, today);
    const cls = ['mc', inMonth ? '' : 'out', i % 7 >= 5 ? 'weekend' : '', isToday ? 'today' : '',
      d < today && !isToday ? 'past' : '', ui.monthDay && sameDay(d, ui.monthDay) ? 'sel' : ''].join(' ');
    cells.push(`<button class="${cls}" ${inMonth ? `data-monthday="${d.getDate()}"` : 'disabled'}>
      <span class="dn">${d.getDate()}</span>
      <span class="mc-icons">${events.slice(0, 3).map((e) => icon(e.icon)).join('')}</span>
      ${band ? `<span class="band" style="--c:${band.color}"></span>` : ''}
    </button>`);
  }

  let detail = '';
  if (ui.monthDay && ui.monthDay.getMonth() === first.getMonth() && ui.monthDay.getFullYear() === first.getFullYear()) {
    const d = ui.monthDay;
    const events = eventsOn(ctx.state, d, ctx.kid);
    const n = sleepsUntil(today, d);
    detail = `<div class="month-detail">
      <div class="wdd-head"><b class="word">${DAY_WORDS[weekday(d)]}</b>
        <small>${dateWords(d)}${n === 0 ? ' · ŠIANDIEN' : n === 1 ? ' · RYTOJ' : n > 0 ? ` · dar ${nights(n)}` : ''}</small>
        <button class="pill" data-openday="${d.toISOString()}">⏰ DIENA</button></div>
      ${n > 1 ? `<div class="sleeps">${'🌙'.repeat(Math.min(n, 31))}</div>` : ''}
      <div class="wdd-items">${events.map((e) => `<button class="witem" data-d="${ctx.tag({ ...e, day: d })}" style="--c:${e.color}">
        ${icon(e.icon, 'big')}<b class="word">${esc(e.word)}</b>${e.badge ? `<span class="badge">${e.badge}</span>` : ''}</button>`).join('')
        || '<p class="quiet">Nieko ypatingo</p>'}</div>
    </div>`;
  }

  return `<section class="month">
    <div class="month-main">
      <div class="nav-head">
        <button class="round" data-month="-1" aria-label="Previous month">◀</button>
        <b class="word">${MONTH_WORDS[first.getMonth()]}${first.getFullYear() !== today.getFullYear() ? ` ${first.getFullYear()}` : ''}</b>
        ${ui.monthShift ? '<button class="round today-btn" data-month="0" aria-label="This month">☀️</button>' : ''}
        <button class="round" data-month="1" aria-label="Next month">▶</button>
      </div>
      <div class="mgrid">
        ${DAY_SHORT.map((s, i) => `<span class="mh${i >= 5 ? ' weekend' : ''}">${s}</span>`).join('')}
        ${cells.join('')}
      </div>
    </div>
    <div class="side">${detail || soonList(ctx, 4)}</div>
  </section>`;
}

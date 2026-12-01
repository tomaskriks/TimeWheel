// The week view: seven days in a row, today big, the weekend green,
// and the things that make each day special (football, theatre, a birthday).

import { DAY_SHORT, DAY_WORDS, addDays, eventsOn, hhmm, mondayOf, nights, sameDay, sleepsUntil, toMin, weekActivities, weekday, weekdayNumber } from './calendar.js';
import { esc, icon } from './util.js';

const GENITIVE = ['sausio', 'vasario', 'kovo', 'balandžio', 'gegužės', 'birželio', 'liepos', 'rugpjūčio', 'rugsėjo', 'spalio', 'lapkričio', 'gruodžio'];
export const dateWords = (d) => `${GENITIVE[d.getMonth()]} ${d.getDate()}`;

// Small kids count the days of the week (Thursday is 4) long before they care about dates.
// Parents choose what a day's number is: the weekday, the date, or both.
export const showWeekday = (state) => state.settings.numbers !== 'date';
export const showDate = (state) => state.settings.numbers !== 'weekday';
export const numBadge = (d) => `<span class="numbadge n${weekdayNumber(d)}">${weekdayNumber(d)}</span>`;

// Events first (they are rarer and bigger), then the weekly activities, by time.
function itemsOf(state, day, kid) {
  const events = eventsOn(state, day, kid).map((e) => ({ ...e, sort: e.start ? toMin(e.start) : -1 }));
  const acts = weekActivities(state, weekday(day), kid).map((a) => ({ ...a, sort: toMin(a.start) }));
  return [...events.sort((a, b) => a.sort - b.sort), ...acts.sort((a, b) => a.sort - b.sort)];
}

function moons(n) {
  if (n <= 0) return '';
  return `<span class="moons" aria-label="${n} nights">${'🌙'.repeat(Math.min(n, 6))}${n > 6 ? '…' : ''}</span>`;
}

export function renderWeek(ctx, ui) {
  const today = ctx.now;
  const monday = addDays(mondayOf(today), ui.weekShift * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const selected = ui.weekDay && days.some((d) => sameDay(d, ui.weekDay)) ? ui.weekDay
    : days.find((d) => sameDay(d, today)) || days[0];

  const cols = days.map((d, i) => {
    const items = itemsOf(ctx.state, d, ctx.kid);
    const isToday = sameDay(d, today);
    const past = d < today && !isToday;
    const cls = ['wd', i >= 5 ? 'weekend' : '', isToday ? 'today' : '', past ? 'past' : '', sameDay(d, selected) ? 'sel' : ''].join(' ');
    return `<button class="${cls}" data-weekday="${i}">
      <span class="wd-head"><b>${DAY_SHORT[i]}</b>${showWeekday(ctx.state) ? numBadge(d) : `<span class="dn">${d.getDate()}</span>`}
        ${showWeekday(ctx.state) && showDate(ctx.state) ? `<small class="dsmall">${d.getDate()}</small>` : ''}</span>
      ${isToday ? '<span class="here">☀️</span>' : past ? '<span class="here done">✓</span>' : moons(sleepsUntil(today, d))}
      <span class="wd-items">${items.map((it) => `<span class="wi" style="--c:${it.color}">${icon(it.icon)}<span class="lbl">${esc(it.word)}</span>${it.badge ? `<span class="badge">${it.badge}</span>` : ''}</span>`).join('')}</span>
    </button>`;
  }).join('');

  const items = itemsOf(ctx.state, selected, ctx.kid);
  const n = sleepsUntil(today, selected);
  const when = n === 0 ? 'ŠIANDIEN' : n === 1 ? 'RYTOJ' : n === -1 ? 'VAKAR' : n > 0 ? `dar ${nights(n)}` : '';
  const detail = `<div class="week-detail">
    <div class="wdd-head">${showWeekday(ctx.state) ? numBadge(selected) : ''}<b class="word">${DAY_WORDS[weekday(selected)]}</b>
      <small>${[showDate(ctx.state) ? dateWords(selected) : '', when].filter(Boolean).join(' · ')}</small>
      <button class="pill" data-openday="${selected.toISOString()}">⏰ DIENA</button></div>
    ${n > 0 ? `<div class="sleeps">${'🌙'.repeat(Math.min(n, 14))}</div>` : ''}
    <div class="wdd-items">${items.length ? items.map((it) => `<button class="witem" data-d="${ctx.tag({ ...it, day: selected })}" style="--c:${it.color}">
        ${icon(it.icon, 'big')}<b class="word">${esc(it.word)}</b>${it.badge ? `<span class="badge">${it.badge}</span>` : ''}
        <small>${it.start ? hhmm(toMin(it.start)) : ''}</small></button>`).join('')
      : '<p class="quiet">Nieko ypatingo</p>'}</div>
  </div>`;

  return `<section class="week">
    <div class="nav-head">
      <button class="round" data-week="-1" aria-label="Previous week">◀</button>
      <b class="wk-label"><span class="word">${['PRAĖJUSI SAVAITĖ', 'ŠI SAVAITĖ', 'KITA SAVAITĖ'][ui.weekShift + 1] || 'SAVAITĖ'}</span>
        ${showDate(ctx.state) || Math.abs(ui.weekShift) > 1 ? `<small>${dateWords(days[0])} – ${dateWords(days[6])}</small>` : ''}</b>
      ${ui.weekShift ? '<button class="round today-btn" data-week="0" aria-label="This week">☀️</button>' : ''}
      <button class="round" data-week="1" aria-label="Next week">▶</button>
    </div>
    <div class="week-row">${cols}</div>
    ${detail}
  </section>`;
}

// The year view: a ring of twelve months coloured by season, with the big things around it
// and a hand at today. Tap a month to see its full name and its things; tap it again to open it.

import { MONTH_SHORT, MONTH_WORDS, SEASON, monthThings, nights, sameDay, sleepsUntil, yearRanges } from './calendar.js';
import { arc, esc, icon, placeIcons, polar, svgIcon } from './util.js';
import { dateWords } from './week.js';

const C = 200;
const SEASON_COLOR = { winter: '#CDE7FF', spring: '#CFF0C0', summer: '#FFE59A', autumn: '#FFCBA4' };
const SEASON_ICON = { winter: '❄️', spring: '🌷', summer: '☀️', autumn: '🍂' };

function monthList(ctx, year, month) {
  const things = monthThings(ctx.state, year, month, ctx.kid);
  const rows = things.map((e) => {
    const n = sleepsUntil(ctx.now, e.day);
    const when = n === 0 ? 'ŠIANDIEN' : n === 1 ? 'RYTOJ' : n > 1 ? `dar ${nights(n)}` : '';
    return `<button class="srow${n < 0 ? ' past' : ''}" data-d="${ctx.tag({ ...e })}" style="--c:${e.color}">
      ${icon(e.icon, 'big')}
      <span class="txt"><b class="word">${esc(e.word)}</b>${e.badge ? `<span class="badge">${e.badge}</span>` : ''}
        <small>${dateWords(e.day)}${when ? ` · ${when}` : ''}</small></span>
    </button>`;
  }).join('');
  return `<div class="soon-list">
    <div class="month-name"><b class="word">${MONTH_WORDS[month]}</b>
      <button class="pill" data-yearopen="${month}">🗓️ ATIDARYTI</button></div>
    ${rows || '<p class="quiet">Nieko ypatingo</p>'}</div>`;
}

export function renderYear(ctx, ui) {
  const year = ctx.now.getFullYear() + ui.yearShift;
  const thisYear = ui.yearShift === 0;
  const chosen = ui.yearMonth ?? (thisYear ? ctx.now.getMonth() : 0);
  const days = (new Date(year + 1, 0, 1) - new Date(year, 0, 1)) / 864e5;
  const ang = (d) => ((d - new Date(year, 0, 1)) / 864e5 / days) * 360;
  const out = [];

  out.push(`<circle cx="${C}" cy="${C}" r="194" fill="#fff"/>`);
  for (let m = 0; m < 12; m++) {
    const a1 = ang(new Date(year, m, 1));
    const a2 = ang(new Date(year, m + 1, 1)) || 360;
    const on = m === chosen;
    out.push(`<path d="${arc(C, C, 108, 152, a1 + 0.6, a2 - 0.6)}" fill="${SEASON_COLOR[SEASON[m]]}"
      ${on ? 'stroke="#2B2440" stroke-width="4"' : ''} data-yearmonth="${m}" class="seg"/>`);
    const [x, y] = polar(C, C, 130, (a1 + a2) / 2);
    out.push(`<text x="${x}" y="${y}" class="monthlbl" text-anchor="middle" dominant-baseline="central" pointer-events="none">${MONTH_SHORT[m]}</text>`);
  }

  // Several-day things (holidays away, a trip) as a coloured arc just outside the months.
  const ranges = yearRanges(ctx.state, year, ctx.kid);
  for (const r of ranges) {
    if (sameDay(r.from, r.to)) continue;
    out.push(`<path d="${arc(C, C, 153, 160, ang(r.from), ang(r.to) + 360 / days)}" fill="${r.item.color}" data-d="${ctx.tag({ ...r.item, day: r.from })}" class="seg"/>`);
  }

  // Pictures: outside the ring, or inside it when things are close together.
  const mids = ranges.map((r) => ang(r.from) + 180 / days);
  const spots = placeIcons(mids, [176, 88], [11, 21], 14);
  const pastLimit = ui.yearShift < 0 ? 360 : ui.yearShift > 0 ? -1 : ang(ctx.now);
  ranges.forEach((r, i) => {
    const rad = spots[i].r;
    if (!rad) return;
    const [x, y] = polar(C, C, rad, spots[i].deg);
    const [lx, ly] = polar(C, C, rad > 150 ? 160 : 108, mids[i]);
    const pic = r.item.ringIcon || (r.item.kind === 'birthday' ? r.item.badge : r.item.icon);
    const past = mids[i] < pastLimit && !(thisYear && sameDay(r.from, ctx.now));
    out.push(`<g data-d="${ctx.tag({ ...r.item, day: r.from })}" class="seg${past ? ' faded' : ''}">
      <line x1="${lx}" y1="${ly}" x2="${x}" y2="${y}" stroke="${r.item.color}" stroke-width="2"/>
      <circle cx="${x}" cy="${y}" r="16" fill="#fff" stroke="${r.item.color}" stroke-width="3"/>${svgIcon(pic, x, y, 23)}</g>`);
  });

  // The part of the year already gone is dimmed, and a hand points at today.
  if (thisYear) {
    const a = ang(ctx.now);
    if (a > 0.5) out.push(`<path d="${arc(C, C, 108, 152, 0, a)}" fill="#2B2440" opacity=".18" pointer-events="none"/>`);
    const [hx, hy] = polar(C, C, 160, a);
    const [sx, sy] = polar(C, C, 62, a);
    out.push(`<line x1="${sx}" y1="${sy}" x2="${hx}" y2="${hy}" stroke="#2B2440" stroke-width="6" stroke-linecap="round" pointer-events="none"/>`);
    out.push(`<circle cx="${hx}" cy="${hy}" r="8" fill="#FFB627" stroke="#2B2440" stroke-width="3" pointer-events="none"/>`);
  } else if (ui.yearShift < 0) {
    out.push(`<path d="${arc(C, C, 108, 152, 0, 360)}" fill="#2B2440" opacity=".18" pointer-events="none"/>`);
  }
  // The middle shows the chosen month's full name and its season.
  out.push(`<g data-yearopen="${chosen}" class="seg"><circle cx="${C}" cy="${C}" r="62" fill="#fff" stroke="#2B2440" stroke-width="4"/>`);
  out.push(svgIcon(SEASON_ICON[SEASON[chosen]], C, C - 18, 40));
  out.push(`<text x="${C}" y="${C + 24}" class="hubmonth" text-anchor="middle" dominant-baseline="central">${MONTH_WORDS[chosen]}</text></g>`);

  return `<section class="year">
    <div class="year-main">
      <div class="nav-head">
        <button class="round" data-year="-1" aria-label="Previous year">◀</button>
        <b class="word">METAI ${year}</b>
        ${ui.yearShift ? '<button class="round today-btn" data-year="0" aria-label="This year">☀️</button>' : ''}
        <button class="round" data-year="1" aria-label="Next year">▶</button>
      </div>
      <div class="dial-wrap"><svg viewBox="0 0 400 400" class="dial">${out.join('')}</svg></div>
    </div>
    <div class="side">${monthList(ctx, year, chosen)}</div>
  </section>`;
}

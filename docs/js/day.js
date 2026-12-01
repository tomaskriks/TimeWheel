// The day view: one round dial (two looks to choose from) plus "now" and "next" cards.
// Tapping the next thing opens a big countdown (see countdown.js).

import { addDays, dayPieces, duration, eventsOn, hhmm, toMin, weekdayNumber } from './calendar.js';
import { arc, esc, icon, iconTracks, polar, svgIcon } from './util.js';

const C = 200;   // every dial is drawn in a 400 x 400 box

export const DAY_STYLES = [
  { id: 'sun', name: 'Sun & moon', note: 'Noon at the top, midnight at the bottom. Day is light, night is dark, the sun walks round.' },
  { id: 'clock24', name: '24-hour clock', note: 'A clock face with 1 to 24, 24 at the top, and one hand. Good for learning the time.' },
];

// The thing happening now and the next thing to come (tomorrow's first if today is done).
export function nowAndNext(state, date, kid, nm) {
  const pieces = dayPieces(state, date, kid);
  let current = pieces.filter((p) => p.start <= nm && nm < p.end).sort((a, b) => b.start - a.start)[0] || null;
  // Sleep that started this evening really ends tomorrow morning.
  if (current && current.overnight === 'evening') {
    const morning = dayPieces(state, addDays(date, 1), kid).find((p) => p.item === current.item && p.overnight === 'morning');
    if (morning) current = { ...current, end: 1440 + morning.end };
  }
  let next = pieces.find((p) => p.start > nm && (!current || p.item !== current.item));
  if (!next) {
    const tomorrow = dayPieces(state, addDays(date, 1), kid).find((p) => p.start > 0);
    if (tomorrow) next = { ...tomorrow, start: tomorrow.start + 1440, end: tomorrow.end + 1440 };
  }
  return { pieces, current, next };
}

const tag = (ctx, piece) => `data-d="${ctx.tag({ ...piece.item, from: piece.from ?? piece.start, to: piece.to ?? piece.end })}"`;

// ---------- 1. Sun & moon: all 24 hours, midnight at the bottom, noon at the top ----------

function sunDial(ctx) {
  const { state, date, kid, nm } = ctx;
  const ang = (m) => (m / 1440) * 360 + 180;
  const wake = toMin(state.settings.wake);
  const sleep = toMin(state.settings.sleep);
  const pieces = dayPieces(state, date, kid).map((p) => ({ ...p, from: p.start, to: p.end }));
  const out = [];

  // Sky: light while awake, dark night with stars.
  out.push(`<circle cx="${C}" cy="${C}" r="190" fill="#2E3166"/>`);
  out.push(`<path d="${arc(C, C, 0, 190, ang(wake), ang(sleep))}" fill="#CDEBFF"/>`);
  for (const [r, a] of [[60, 130], [95, 165], [75, 200], [110, 215], [55, 235], [100, 250], [85, 112]]) {
    const m = ((a - 180) / 360) * 1440;
    if (m > sleep || m < wake) { const [x, y] = polar(C, C, r, a); out.push(`<circle cx="${x}" cy="${y}" r="2.2" fill="#FFE9A8"/>`); }
  }

  // Activity ring.
  out.push(`<path d="${arc(C, C, 134, 186, 0, 360)}" fill="rgba(255,255,255,.55)"/>`);
  for (const p of pieces) {
    out.push(`<path d="${arc(C, C, 136, 184, ang(p.start) + 0.4, ang(p.end) - 0.4)}" fill="${p.item.color}" ${tag(ctx, p)} class="seg"/>`);
  }
  // Hour ticks and a few numbers.
  for (let h = 0; h < 24; h++) {
    const [x1, y1] = polar(C, C, 186, ang(h * 60));
    const [x2, y2] = polar(C, C, h % 6 ? 180 : 172, ang(h * 60));
    out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="${h % 6 ? 2 : 4}" stroke-linecap="round"/>`);
  }
  for (const h of [6, 12, 18, 24]) {
    const [x, y] = polar(C, C, 121, ang(h * 60));
    const night = h * 60 < wake || h * 60 >= sleep;
    out.push(`<text x="${x}" y="${y}" class="num" fill="${night ? '#fff' : '#2B2440'}" text-anchor="middle" dominant-baseline="central">${h}</text>`);
  }

  // Pictures: on the ring, or just inside it when the ring is crowded.
  const mids = pieces.map((p) => ang((p.start + p.end) / 2));
  const order = mids.map((m, i) => i).sort((a, b) => mids[a] - mids[b]);
  const tracks = iconTracks(order.map((i) => mids[i]), [160, 98], [13, 17]);
  order.forEach((i, n) => {
    const r = tracks[n];
    if (!r) return;
    const [x, y] = polar(C, C, r, mids[i]);
    out.push(`<g ${tag(ctx, pieces[i])} class="seg"><circle cx="${x}" cy="${y}" r="${r > 120 ? 19 : 17}" fill="#fff" stroke="${pieces[i].item.color}" stroke-width="3"/>${svgIcon(pieces[i].item.icon, x, y, r > 120 ? 27 : 24)}</g>`);
  });

  // Time already gone is dimmed; the hand carries a sun by day and a moon at night.
  if (nm !== null) {
    if (nm > 0.5) out.push(`<path d="${arc(C, C, 134, 187, ang(0), ang(nm))}" fill="#FFF4D6" opacity=".62" pointer-events="none"/>`);
    const [hx, hy] = polar(C, C, 190, ang(nm));
    const [kx, ky] = polar(C, C, 118, ang(nm));
    const awake = nm >= wake && nm < sleep;
    out.push(`<line x1="${C}" y1="${C}" x2="${hx}" y2="${hy}" stroke="#2B2440" stroke-width="7" stroke-linecap="round" pointer-events="none"/>`);
    out.push(`<circle cx="${kx}" cy="${ky}" r="21" fill="${awake ? '#FFB627' : '#FFE9A8'}" stroke="#2B2440" stroke-width="4" pointer-events="none"/>${svgIcon(awake ? '☀️' : '🌙', kx, ky, 26)}`);
  }
  out.push(hub(ctx, 56));
  return svg(out);
}

// ---------- 2. 24-hour clock: a clock face with 1 to 24, 24 at the top ----------

function clock24Dial(ctx) {
  const { state, date, kid, nm } = ctx;
  const ang = (m) => (m / 1440) * 360;
  const wake = toMin(state.settings.wake);
  const sleep = toMin(state.settings.sleep);
  const pieces = dayPieces(state, date, kid).map((p) => ({ ...p, from: p.start, to: p.end }));
  const out = [`<circle cx="${C}" cy="${C}" r="194" fill="#2E3166"/>`];
  // The number ring is white while awake and dark at night.
  out.push(`<path d="${arc(C, C, 146, 194, ang(wake), ang(sleep))}" fill="#fff"/>`);
  out.push(`<circle cx="${C}" cy="${C}" r="146" fill="#F6EEDA"/>`);
  for (const p of pieces) {
    out.push(`<path d="${arc(C, C, 0, 146, ang(p.start) + 0.2, ang(p.end) - 0.2)}" fill="${p.item.color}" ${tag(ctx, p)} class="seg"/>`);
  }
  const mids = pieces.map((p) => ang((p.start + p.end) / 2));
  const order = mids.map((m, i) => i).sort((a, b) => mids[a] - mids[b]);
  const tracks = iconTracks(order.map((i) => mids[i]), [114, 70], [15, 26]);
  order.forEach((i, n) => {
    const r = tracks[n];
    if (!r) return;
    const [x, y] = polar(C, C, r, mids[i]);
    out.push(`<g ${tag(ctx, pieces[i])} class="seg"><circle cx="${x}" cy="${y}" r="19" fill="#fff"/>${svgIcon(pieces[i].item.icon, x, y, 27)}</g>`);
  });
  // Ticks every half hour, and the 24 hour numbers.
  for (let t = 0; t < 48; t++) {
    const m = t * 30;
    const night = m < wake || m >= sleep;
    const [x1, y1] = polar(C, C, 190, ang(m));
    const [x2, y2] = polar(C, C, t % 2 ? 186 : 181, ang(m));
    out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${night ? '#fff' : '#2B2440'}" stroke-width="${t % 2 ? 1.5 : 3}"/>`);
  }
  for (let h = 1; h <= 24; h++) {
    const [x, y] = polar(C, C, 164, ang(h * 60));
    const night = (h * 60) % 1440 < wake || (h * 60) % 1440 >= sleep;
    out.push(`<text x="${x}" y="${y}" class="clocknum" fill="${night ? '#fff' : '#2B2440'}" text-anchor="middle" dominant-baseline="central">${h}</text>`);
  }
  if (nm !== null) {
    if (nm > 0.5) out.push(`<path d="${arc(C, C, 0, 146, 0, ang(nm))}" fill="#fff" opacity=".55" pointer-events="none"/>`);
    const [hx, hy] = polar(C, C, 150, ang(nm));
    out.push(`<line x1="${C}" y1="${C}" x2="${hx}" y2="${hy}" stroke="#2B2440" stroke-width="9" stroke-linecap="round" pointer-events="none"/>`);
    out.push(`<circle cx="${hx}" cy="${hy}" r="10" fill="#FFB627" stroke="#2B2440" stroke-width="4" pointer-events="none"/>`);
  }
  out.push(hub(ctx, 40, true));
  return svg(out);
}

// ---------- countdown: like a Time Timer, the colour shrinks until it is time ----------

// The coloured slice for the minutes left (at most one full turn of 60 minutes).
export const timerSlice = (left) => (left > 0 ? arc(C, C, 0, 160, 360 - Math.min(left, 60) * 6, 360) : '');

// The face is drawn once; the countdown then moves the slice and the seconds hand.
export function timerFace(color, pic) {
  const out = [`<circle cx="${C}" cy="${C}" r="192" fill="#fff" stroke="#2B2440" stroke-width="6"/>`];
  out.push(`<path class="cd-slice" d="" fill="${color}"/>`);
  for (let t = 0; t < 60; t++) {
    const [x1, y1] = polar(C, C, 186, -t * 6);
    const [x2, y2] = polar(C, C, t % 5 ? 179 : 170, -t * 6);
    out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2B2440" stroke-width="${t % 5 ? 1.5 : 4}"/>`);
  }
  for (let t = 0; t < 60; t += 5) {
    const [x, y] = polar(C, C, 148, -t * 6);
    out.push(`<text x="${x}" y="${y}" class="timernum" text-anchor="middle" dominant-baseline="central">${t}</text>`);
  }
  // A thin seconds hand that sweeps back to 0 every minute, so the timer is plainly running.
  out.push(`<g class="cd-hand" transform="rotate(0 ${C} ${C})">
    <line x1="${C}" y1="${C}" x2="${C}" y2="${C - 182}" stroke="#2B2440" stroke-width="4" stroke-linecap="round"/>
    <circle cx="${C}" cy="${C - 176}" r="9" fill="${color}" stroke="#2B2440" stroke-width="3"/></g>`);
  out.push(`<circle cx="${C}" cy="${C}" r="66" fill="#fff" stroke="#2B2440" stroke-width="4"/>`);
  out.push(svgIcon(pic, C, C, 80));
  return svg(out);
}

// The middle of a dial shows what is happening now (or the time, or the day's number).
function hub(ctx, r, showTime = false) {
  const current = ctx.nn && ctx.nn.current;
  const out = [`<circle cx="${C}" cy="${C}" r="${r}" fill="#fff" stroke="#2B2440" stroke-width="4"/>`];
  if (ctx.nm !== null && showTime) {
    out.push(`<text x="${C}" y="${C}" class="hubword" text-anchor="middle" dominant-baseline="central">${hhmm(Math.floor(ctx.nm))}</text>`);
  } else if (current) {
    out.push(`<g ${tag(ctx, current)} class="seg">${svgIcon(current.item.icon, C, C, r * 1.25)}</g>`);
  } else if (ctx.nm !== null) {
    out.push(`<text x="${C}" y="${C}" class="hubword" text-anchor="middle" dominant-baseline="central">${hhmm(Math.floor(ctx.nm))}</text>`);
  } else {
    const n = ctx.state.settings.numbers === 'date' ? ctx.date.getDate() : weekdayNumber(ctx.date);
    out.push(`<text x="${C}" y="${C + 2}" class="hubword big" text-anchor="middle" dominant-baseline="central">${n}</text>`);
  }
  return out.join('');
}

const svg = (parts) => `<svg viewBox="0 0 400 400" class="dial" role="img">${parts.join('')}</svg>`;

const DIALS = { sun: sunDial, clock24: clock24Dial };

export function dial(style, ctx) {
  return (DIALS[style] || sunDial)(ctx);
}

// ---------- cards beside the dial ----------

function dots(minutes) {
  const n = Math.max(1, Math.ceil(minutes / 5));
  return `<span class="dots" aria-hidden="true">${'<i></i>'.repeat(Math.min(n, 12))}</span>`;
}

function nowCard(ctx) {
  const { current } = ctx.nn;
  if (!current) return '';
  const total = current.end - current.start;
  const done = Math.min(1, (ctx.nm - current.start) / total);
  const left = current.end - ctx.nm;
  return `<button class="card now" ${tag(ctx, current)} style="--c:${current.item.color}">
    <span class="tag">DABAR</span>
    ${icon(current.item.icon, 'big')}
    <span class="txt"><b class="word">${esc(current.item.word)}</b>
      <span class="bar"><i style="width:${Math.round(done * 100)}%"></i></span>
      <small>dar ${duration(Math.ceil(left))} · iki ${hhmm(current.end % 1440)}</small></span>
  </button>`;
}

function nextCard(ctx) {
  const { next } = ctx.nn;
  if (!next) return '';
  const left = next.start - ctx.nm;
  const soon = left <= ctx.state.settings.soon;
  const tomorrow = next.start >= 1440;
  return `<button class="card next${soon ? ' soon' : ''}" data-countdown style="--c:${next.item.color}">
    <span class="timer-hint" aria-hidden="true">⏳</span>
    <span class="tag">${soon ? 'NETRUKUS!' : tomorrow ? 'RYTOJ' : 'PASKUI'}</span>
    ${icon(next.item.icon, 'big')}
    <span class="txt"><b class="word">${esc(next.item.word)}</b>
      ${left <= 60 ? dots(left) : ''}
      <small>${tomorrow ? 'rytoj ' : ''}${hhmm(next.start % 1440)} · po ${duration(Math.ceil(left))}</small></span>
  </button>`;
}

function agenda(ctx) {
  const rows = ctx.nn.pieces
    .filter((p) => p.overnight !== 'morning' || p.end > 0)
    .map((p) => {
      const past = ctx.nm !== null && p.end <= ctx.nm;
      const on = ctx.nm !== null && p.start <= ctx.nm && ctx.nm < p.end;
      return `<button class="arow${past ? ' past' : ''}${on ? ' on' : ''}" ${tag(ctx, p)} style="--c:${p.item.color}">
        <span class="time">${hhmm(p.start)}</span>${icon(p.item.icon)}<b class="word">${esc(p.item.word)}</b>
        <small>${duration(p.end - p.start)}</small></button>`;
    });
  return `<div class="agenda">${rows.join('')}</div>`;
}

export function renderDay(ctx) {
  const allDay = eventsOn(ctx.state, ctx.date, ctx.kid);
  const chips = allDay.map((e) => `<button class="chip" data-d="${ctx.tag(e)}" style="--c:${e.color}">
      ${icon(e.icon)}<b class="word">${esc(e.word)}</b>${e.badge ? `<span class="badge">${e.badge}</span>` : ''}</button>`).join('');
  const style = ctx.state.settings.dayStyle;
  return `<section class="day style-${style}">
    <div class="dial-wrap">${dial(style, ctx)}</div>
    <div class="side">
      ${chips ? `<div class="chips">${chips}</div>` : ''}
      ${ctx.nm !== null ? `<div class="cards">${nowCard(ctx)}${nextCard(ctx)}</div>` : ''}
      ${agenda(ctx)}
    </div>
  </section>`;
}

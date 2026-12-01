// The day view: one round dial (four looks to choose from) plus "now" and "next" cards.

import { addDays, dayPieces, duration, eventsOn, hhmm, nowMin, toMin } from './calendar.js';
import { arc, esc, icon, iconTracks, polar, svgIcon } from './util.js';

const C = 200;   // every dial is drawn in a 400 x 400 box

export const DAY_STYLES = [
  { id: 'sun', name: 'Sun & moon', note: 'Whole 24 hours. Day is light, night is dark, the sun walks round.' },
  { id: 'clock', name: 'Real clock', note: 'A 12-hour clock face: the next 12 hours are coloured in. Good for learning the clock.' },
  { id: 'pie', name: 'Day pie', note: 'Only the awake hours, from getting up to bedtime. The pie gets eaten as the day goes.' },
  { id: 'timer', name: 'Countdown', note: 'Like a Time Timer: the coloured part shrinks until the next thing starts.' },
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

// Pieces of today and tomorrow cut to a window of minutes (the window may run past midnight).
function windowPieces(state, date, kid, from, to) {
  const all = [
    ...dayPieces(state, date, kid),
    ...dayPieces(state, addDays(date, 1), kid).map((p) => ({ ...p, start: p.start + 1440, end: p.end + 1440 })),
  ];
  const cut = all
    .map((p) => ({ ...p, start: Math.max(p.start, from), end: Math.min(p.end, to) }))
    .filter((p) => p.end - p.start >= 1);
  // Sleep before and after midnight is one piece here.
  const merged = [];
  for (const p of cut) {
    const twin = merged.find((m) => m.item === p.item && m.end === p.start);
    if (twin) twin.end = p.end; else merged.push(p);
  }
  return merged;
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

// ---------- 2. Real clock: a 12-hour face, the coming 12 hours coloured in ----------

function clockDial(ctx) {
  const { state, date, kid, nm } = ctx;
  const from = nm ?? toMin(state.settings.wake);
  const to = from + 720;
  const ang = (m) => ((m % 720) / 720) * 360;
  const pieces = windowPieces(state, date, kid, from, to).map((p) => ({ ...p, from: p.start % 1440, to: p.end % 1440 || 1440 }));
  const out = [`<circle cx="${C}" cy="${C}" r="192" fill="#fff" stroke="#2B2440" stroke-width="6"/>`];
  out.push(`<circle cx="${C}" cy="${C}" r="146" fill="#F6EEDA"/>`);
  for (const p of pieces) {
    out.push(`<path d="${arc(C, C, 0, 146, ang(p.start) + 0.3, ang(p.end) - 0.3)}" fill="${p.item.color}" ${tag(ctx, p)} class="seg"/>`);
  }
  const mids = pieces.map((p) => ang((p.start + p.end) / 2));
  // Sort by angle measured from the window start, so the coming thing gets the outer track first.
  const rel = mids.map((m) => (m - ang(from) + 360) % 360);
  const order = rel.map((m, i) => i).sort((a, b) => rel[a] - rel[b]);
  const tracks = iconTracks(order.map((i) => rel[i]), [112, 66], [17, 30]);
  order.forEach((i, n) => {
    const r = tracks[n];
    if (!r) return;
    const [x, y] = polar(C, C, r, mids[i]);
    out.push(`<g ${tag(ctx, pieces[i])} class="seg"><circle cx="${x}" cy="${y}" r="20" fill="#fff"/>${svgIcon(pieces[i].item.icon, x, y, 28)}</g>`);
  });
  // Minute ticks and the 12 numbers.
  for (let t = 0; t < 60; t++) {
    const [x1, y1] = polar(C, C, 186, t * 6);
    const [x2, y2] = polar(C, C, t % 5 ? 181 : 175, t * 6);
    out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2B2440" stroke-width="${t % 5 ? 1.5 : 3.5}"/>`);
  }
  for (let h = 1; h <= 12; h++) {
    const [x, y] = polar(C, C, 161, h * 30);
    out.push(`<text x="${x}" y="${y}" class="clocknum" text-anchor="middle" dominant-baseline="central">${h}</text>`);
  }
  if (nm !== null) {
    const now = ctx.now;
    const hourAng = ((now.getHours() % 12) + now.getMinutes() / 60) * 30;
    const minAng = (now.getMinutes() + now.getSeconds() / 60) * 6;
    const [hx, hy] = polar(C, C, 92, hourAng);
    const [mx, my] = polar(C, C, 142, minAng);
    out.push(`<line x1="${C}" y1="${C}" x2="${hx}" y2="${hy}" stroke="#2B2440" stroke-width="13" stroke-linecap="round" pointer-events="none"/>`);
    out.push(`<line x1="${C}" y1="${C}" x2="${mx}" y2="${my}" stroke="#2B2440" stroke-width="7" stroke-linecap="round" pointer-events="none"/>`);
    out.push(`<circle cx="${C}" cy="${C}" r="11" fill="#FFB627" stroke="#2B2440" stroke-width="4"/>`);
  } else {
    out.push(`<circle cx="${C}" cy="${C}" r="8" fill="#2B2440"/>`);
  }
  return svg(out);
}

// ---------- 3. Day pie: only the awake hours, eaten as the day goes ----------

function pieDial(ctx) {
  const { state, date, kid, nm } = ctx;
  const wake = toMin(state.settings.wake);
  let sleep = toMin(state.settings.sleep);
  if (sleep <= wake) sleep += 1440;
  const span = sleep - wake;
  const ang = (m) => ((m - wake) / span) * 360;
  const pieces = windowPieces(state, date, kid, wake, sleep).map((p) => ({ ...p, from: p.start % 1440, to: p.end % 1440 || 1440 }));
  const out = [`<circle cx="${C}" cy="${C}" r="188" fill="#FFFBEF" stroke="#F3E2B3" stroke-width="4"/>`];
  for (const p of pieces) {
    out.push(`<path d="${arc(C, C, 0, 186, ang(p.start), ang(p.end))}" fill="${p.item.color}" stroke="#fff" stroke-width="3" ${tag(ctx, p)} class="seg"/>`);
  }
  const mids = pieces.map((p) => ang((p.start + p.end) / 2));
  const tracks = iconTracks(mids, [140, 88], [12, 22]);
  mids.forEach((m, i) => {
    const r = tracks[i];
    if (!r) return;
    const [x, y] = polar(C, C, r, m);
    const size = r > 120 ? 34 : 28;
    out.push(`<g ${tag(ctx, pieces[i])} class="seg"><circle cx="${x}" cy="${y}" r="${size / 2 + 5}" fill="#fff" opacity=".9"/>${svgIcon(pieces[i].item.icon, x, y, size)}</g>`);
  });
  // Getting up and bedtime meet at the top.
  out.push(`<line x1="${C}" y1="${C}" x2="${C}" y2="6" stroke="#2B2440" stroke-width="3" stroke-dasharray="6 6"/>`);
  if (nm !== null) {
    const m = nm < wake && nm + 1440 < sleep ? nm + 1440 : nm;
    if (m > wake) {
      const done = Math.min(m, sleep);
      out.push(`<path d="${arc(C, C, 0, 190, 0, ang(done))}" fill="#FFF4D6" opacity=".82" pointer-events="none"/>`);
      if (m < sleep) {
        const [hx, hy] = polar(C, C, 186, ang(m));
        out.push(`<line x1="${C}" y1="${C}" x2="${hx}" y2="${hy}" stroke="#2B2440" stroke-width="7" stroke-linecap="round" pointer-events="none"/>`);
        out.push(`<circle cx="${hx}" cy="${hy}" r="9" fill="#2B2440" pointer-events="none"/>`);
      }
    }
  }
  out.push(hub(ctx, 44));
  return svg(out);
}

// ---------- 4. Countdown: like a Time Timer, the colour shrinks until the next thing ----------

function timerDial(ctx) {
  const { nm } = ctx;
  if (nm === null) return pieDial(ctx);   // a countdown only makes sense for today
  const { next } = ctx.nn;
  const left = next ? next.start - nm : 0;
  const out = [`<circle cx="${C}" cy="${C}" r="192" fill="#fff" stroke="#2B2440" stroke-width="6"/>`];
  if (next) {
    const deg = Math.min(left, 60) * 6;
    out.push(`<path d="${arc(C, C, 0, 160, 360 - deg, 360)}" fill="${next.item.color}" ${tag(ctx, next)} class="seg"/>`);
  }
  for (let t = 0; t < 60; t++) {
    const [x1, y1] = polar(C, C, 186, -t * 6);
    const [x2, y2] = polar(C, C, t % 5 ? 179 : 170, -t * 6);
    out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2B2440" stroke-width="${t % 5 ? 1.5 : 4}"/>`);
  }
  for (let t = 0; t < 60; t += 5) {
    const [x, y] = polar(C, C, 148, -t * 6);
    out.push(`<text x="${x}" y="${y}" class="timernum" text-anchor="middle" dominant-baseline="central">${t}</text>`);
  }
  out.push(`<circle cx="${C}" cy="${C}" r="70" fill="#fff" stroke="#2B2440" stroke-width="4"/>`);
  if (next) {
    out.push(`<g ${tag(ctx, next)} class="seg">${svgIcon(next.item.icon, C, C - 6, 74)}</g>`);
    out.push(`<text x="${C}" y="${C + 50}" class="hubword" text-anchor="middle">${esc(left > 60 ? `${Math.round(left / 60)} val.` : `${Math.ceil(left)} min`)}</text>`);
  }
  return svg(out);
}

// The middle of a dial shows what is happening now.
function hub(ctx, r) {
  const current = ctx.nn && ctx.nn.current;
  const out = [`<circle cx="${C}" cy="${C}" r="${r}" fill="#fff" stroke="#2B2440" stroke-width="4"/>`];
  if (current) out.push(`<g ${tag(ctx, current)} class="seg">${svgIcon(current.item.icon, C, C, r * 1.25)}</g>`);
  else if (ctx.nm !== null) out.push(`<text x="${C}" y="${C}" class="hubword" text-anchor="middle" dominant-baseline="central">${hhmm(Math.floor(ctx.nm))}</text>`);
  else out.push(`<text x="${C}" y="${C}" class="hubword big" text-anchor="middle" dominant-baseline="central">${ctx.date.getDate()}</text>`);
  return out.join('');
}

const svg = (parts) => `<svg viewBox="0 0 400 400" class="dial" role="img">${parts.join('')}</svg>`;

const DIALS = { sun: sunDial, clock: clockDial, pie: pieDial, timer: timerDial };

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
  return `<button class="card next${soon ? ' soon' : ''}" ${tag(ctx, next)} style="--c:${next.item.color}">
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

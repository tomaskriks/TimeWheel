// Small shared helpers: escaping, pictures, and circle geometry for the round views.

export const $ = (id) => document.getElementById(id);

export const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (ch) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// An item's picture is either an emoji or a photo from the phone (a data: URL).
export const isPhoto = (icon) => typeof icon === 'string' && icon.startsWith('data:');

export function icon(pic, cls = '') {
  if (isPhoto(pic)) return `<span class="ico photo ${cls}"><img src="${esc(pic)}" alt=""></span>`;
  return `<span class="ico ${cls}">${esc(pic || '⭐')}</span>`;
}

// A small picture beside a word: a kid's face or photo on their birthday, a cake on a grown-up's.
export const badge = (pic) => (pic ? `<span class="badge">${icon(pic)}</span>` : '');

// The same picture inside an SVG, centred on (x, y).
let clipCount = 0;
export function svgIcon(pic, x, y, size) {
  if (isPhoto(pic)) {
    const id = `clip${++clipCount}`;
    const r = size / 2;
    return `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>
      <image href="${esc(pic)}" x="${x - r}" y="${y - r}" width="${size}" height="${size}"
        clip-path="url(#${id})" preserveAspectRatio="xMidYMid slice"/>`;
  }
  return `<text x="${x}" y="${y}" font-size="${size * 0.82}" text-anchor="middle"
    dominant-baseline="central" class="emo">${esc(pic || '⭐')}</text>`;
}

// Angles are degrees clockwise from the top (12 o'clock).
export function polar(cx, cy, r, deg) {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.sin(rad), cy - r * Math.cos(rad)];
}

const f = (n) => Math.round(n * 100) / 100;

// A ring piece between two radii (inner 0 makes a pie wedge).
export function arc(cx, cy, r1, r2, from, to) {
  let sweep = to - from;
  if (sweep <= 0) sweep += 360;
  if (sweep >= 359.99) {
    // A full circle cannot be one arc: draw it as two halves.
    return arc(cx, cy, r1, r2, from, from + 180) + ' ' + arc(cx, cy, r1, r2, from + 180, from + 359.999);
  }
  const large = sweep > 180 ? 1 : 0;
  const [x1, y1] = polar(cx, cy, r2, from);
  const [x2, y2] = polar(cx, cy, r2, from + sweep);
  if (r1 <= 0) {
    return `M${f(cx)},${f(cy)} L${f(x1)},${f(y1)} A${r2},${r2} 0 ${large} 1 ${f(x2)},${f(y2)} Z`;
  }
  const [x3, y3] = polar(cx, cy, r1, from + sweep);
  const [x4, y4] = polar(cx, cy, r1, from);
  return `M${f(x1)},${f(y1)} A${r2},${r2} 0 ${large} 1 ${f(x2)},${f(y2)} L${f(x3)},${f(y3)} A${r1},${r1} 0 ${large} 0 ${f(x4)},${f(y4)} Z`;
}

// Places icons around a circle without overlap: an icon that would touch the one before
// it on its track drops to the next track inwards.
export function iconTracks(angles, tracks, minGap) {
  const last = tracks.map(() => -Infinity);
  return angles.map((deg) => {
    for (let t = 0; t < tracks.length; t++) {
      if (deg - last[t] >= minGap[t]) { last[t] = deg; return tracks[t]; }
    }
    return null;   // no room: the piece is still drawn, just without its picture
  });
}

// Like iconTracks, but an icon may also slide a little along its track to make room;
// a short line still points to its true place. Returns [{ r, deg }] (r null: no room).
export function placeIcons(angles, tracks, gaps, maxSlide) {
  const last = tracks.map(() => -Infinity);
  return angles.map((deg) => {
    for (const slide of [0, maxSlide]) {
      for (let t = 0; t < tracks.length; t++) {
        const at = Math.max(deg, last[t] + gaps[t]);
        if (at - deg <= slide) { last[t] = at; return { r: tracks[t], deg: at }; }
      }
    }
    return { r: null, deg };
  });
}

let toastTimer;
export function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2600);
}

// A yes/no question drawn in the page (the browser's confirm() is blocked in some places).
export function ask(message, yes = 'Yes') {
  const box = $('ask');
  box.innerHTML = `<form method="dialog" class="ask-body"><p>${esc(message)}</p>
    <div class="edit-buttons"><span class="grow"></span><button class="pill" value="no">Cancel</button>
    <button class="pill danger" value="yes">${esc(yes)}</button></div></form>`;
  box.showModal();
  return new Promise((resolve) => box.addEventListener('close', () => resolve(box.returnValue === 'yes'), { once: true }));
}

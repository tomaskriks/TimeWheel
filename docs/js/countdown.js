// The big countdown: like a Time Timer, a coloured slice shrinks until it is time.
// It opens from the "next" card for the next thing, or as a plain timer (5, 10, 15 ... minutes).

import { timerFace, timerSlice } from './day.js';
import { duration } from './calendar.js';
import { $, esc } from './util.js';

const PRESETS = [5, 10, 15, 20, 30, 40];
let custom = 1;   // minutes in the "any time" row, remembered while the app is open
const FREE = { word: 'LAIKMATIS', icon: '⏳', color: '#FF5D5D' };

let target = null;    // { word, icon, color, at: ms }, or null while a time is still to be picked
let freeRunning = null; // a plain timer keeps running when the countdown is closed
let nextThing = null; // what the next-thing button goes back to
let ticker = null;
let rang = false;
let audio = null;
let wakeLock = null;

// Keep the screen on while the countdown is open (where the phone allows it).
async function keepAwake() {
  try {
    if ('wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch { wakeLock = null; }
}
function letSleep() {
  if (wakeLock) wakeLock.release().catch(() => {});
  wakeLock = null;
}
// The phone drops the lock when the app is hidden; take it again when it comes back.
document.addEventListener('visibilitychange', () => { if ($('countdown').open) keepAwake(); });

// From the next-thing card: count down to it. From the ⏳ tab (free = true): a plain timer,
// the one still running if there is one, or a choice of minutes.
export function openCountdown(next, free = false) {
  nextThing = next;
  const running = freeRunning && freeRunning.at > Date.now() ? freeRunning : null;
  target = free ? running : next || running;
  // Sound needs to be allowed by a tap, so it is set up here, while the finger is on the screen.
  // On iPhones, "playback" lets the bell ring even with the silent switch on.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older phones */ }
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { audio = null; }
  $('countdown').showModal();
  build();
  keepAwake();
  clearInterval(ticker);
  ticker = setInterval(tick, 200);
}

const freeTimer = (minutes) => ({ ...FREE, at: Date.now() + minutes * 60000, minutes });

function build() {
  rang = false;
  lastText = '';
  const shown = target || FREE;
  $('countdown').innerHTML = `<form method="dialog" class="cd-body" style="--c:${shown.color}">
    <button class="round close" value="close" aria-label="Close">✕</button>
    <div class="cd-dial" id="cdDial">${timerFace(shown.color, shown.icon)}</div>
    <div class="cd-side">
      <h2 class="word">${esc(shown.word)}</h2>
      <p class="cd-left" id="cdLeft"></p>
      <div class="cd-presets">
        ${nextThing && target !== nextThing ? `<button type="button" class="pill" data-cdnext>${esc(nextThing.icon)} ${esc(nextThing.word)}</button>` : ''}
        ${PRESETS.map((m) => `<button type="button" class="pill${target && target.minutes === m ? ' on' : ''}" data-cdmin="${m}">⏳ ${m}</button>`).join('')}
      </div>
      <div class="cd-custom">
        <button type="button" class="round" data-cdstep="-1" aria-label="One minute less">−</button>
        <label class="cd-num"><input id="cdCustom" type="number" inputmode="numeric" min="1" max="120"
          value="${custom}" aria-label="Minutes"> min</label>
        <button type="button" class="round" data-cdstep="1" aria-label="One minute more">+</button>
        <button type="button" class="pill strong" data-cdmin="custom">▶</button>
      </div>
    </div>
  </form>`;
  tick();
}

let lastText = '';
function tick() {
  if (!$('countdown').open) return void clearInterval(ticker);
  const dial = $('cdDial');
  if (!target) {
    dial.querySelector('.cd-slice').setAttribute('d', '');
    dial.querySelector('.cd-hand').setAttribute('transform', 'rotate(0 200 200)');
    if (lastText !== 'pick') { $('cdLeft').innerHTML = 'Kiek minučių? 👇'; lastText = 'pick'; }
    return;
  }
  const ms = Math.max(0, target.at - Date.now());
  const left = ms / 60000;
  const done = ms <= 0;
  dial.querySelector('.cd-slice').setAttribute('d', timerSlice(left));
  // Seconds left in this minute, counted down on the face like the minutes.
  const secs = done ? 0 : (ms / 1000) % 60;
  dial.querySelector('.cd-hand').setAttribute('transform', `rotate(${-secs * 6} 200 200)`);
  dial.classList.toggle('done', done);
  dial.closest('.cd-body').classList.toggle('done', done);
  const whole = Math.ceil(ms / 1000);
  const text = done ? '<b class="word">LAIKAS!</b>'
    : left > 60 ? `po ${duration(Math.ceil(left))}`
      : whole < 60 ? `dar <b>${whole}</b> s`
        : `dar <b>${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}</b>`;
  if (text !== lastText) { $('cdLeft').innerHTML = text; lastText = text; }
  if (done && !rang) { rang = true; chime(); }
}

// A bright bell: three rising notes, rung three times, so it is heard across the room.
// The phone also buzzes where it can.
function chime() {
  try { navigator.vibrate && navigator.vibrate([400, 200, 400, 200, 400]); } catch { /* no buzz */ }
  if (!audio) return;
  try {
    audio.resume();
    const out = audio.createDynamicsCompressor();
    out.connect(audio.destination);
    const start = audio.currentTime + 0.05;
    for (let round = 0; round < 3; round++) {
      [784, 988, 1175, 1568].forEach((hz, i) => {
        const t = start + round * 1.6 + i * 0.18;
        bell(out, hz, t, i === 3 ? 1.4 : 0.7);
      });
    }
  } catch { /* no sound, the screen still says LAIKAS! */ }
}

// One struck note: a quick, loud hit that rings out, with the slightly off overtones of a real bell.
function bell(out, hz, t, length) {
  for (const [ratio, level, wave] of [[1, 0.9, 'triangle'], [2.76, 0.35, 'sine'], [5.4, 0.15, 'sine']]) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = wave;
    osc.frequency.value = hz * ratio;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length / ratio ** 0.5);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }
}

$('countdown').addEventListener('click', (e) => {
  const step = e.target.closest('[data-cdstep]');
  if (step) {
    custom = clampMinutes(readCustom() + Number(step.dataset.cdstep));
    $('cdCustom').value = custom;
    return;
  }
  const b = e.target.closest('[data-cdmin],[data-cdnext]');
  if (b) {
    if (b.dataset.cdmin === 'custom') custom = readCustom();
    const minutes = b.dataset.cdmin === 'custom' ? custom : Number(b.dataset.cdmin);
    target = b.dataset.cdmin ? (freeRunning = freeTimer(minutes)) : nextThing;
    build();
  } else if (e.target === $('countdown')) {
    $('countdown').close();
  }
});
// Typed minutes: tap the number to type any value, e.g. 60.
const clampMinutes = (n) => Math.min(120, Math.max(1, Math.round(n) || 1));
const readCustom = () => clampMinutes(Number($('cdCustom').value));
$('countdown').addEventListener('change', (e) => {
  if (e.target.id === 'cdCustom') { custom = readCustom(); e.target.value = custom; }
});
// Enter on the keyboard starts the timer, instead of closing the screen.
$('countdown').addEventListener('keydown', (e) => {
  if (e.target.id === 'cdCustom' && e.key === 'Enter') {
    e.preventDefault();
    e.target.blur();
    $('countdown').querySelector('[data-cdmin="custom"]').click();
  }
});

$('countdown').addEventListener('close', () => { clearInterval(ticker); letSleep(); });

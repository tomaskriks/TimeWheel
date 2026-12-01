// The big countdown: like a Time Timer, a coloured slice shrinks until it is time.
// It opens from the "next" card for the next thing, or as a plain timer (5, 10, 15 ... minutes).

import { timerFace, timerSlice } from './day.js';
import { duration } from './calendar.js';
import { $, esc } from './util.js';

const PRESETS = [5, 10, 15, 20, 30, 40];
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
  const whole = Math.ceil(ms / 1000);
  const text = done ? '<b class="word">LAIKAS!</b>'
    : left > 60 ? `po ${duration(Math.ceil(left))}`
      : whole < 60 ? `dar <b>${whole}</b> s`
        : `dar <b>${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}</b>`;
  if (text !== lastText) { $('cdLeft').innerHTML = text; lastText = text; }
  if (done && !rang) { rang = true; chime(); }
}

// Three soft rising notes.
function chime() {
  if (!audio) return;
  try {
    [523, 659, 784].forEach((hz, i) => {
      const t = audio.currentTime + i * 0.35;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.3, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  } catch { /* no sound, the screen still says LAIKAS! */ }
}

$('countdown').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cdmin],[data-cdnext]');
  if (b) {
    target = b.dataset.cdmin ? (freeRunning = freeTimer(Number(b.dataset.cdmin))) : nextThing;
    build();
  } else if (e.target === $('countdown')) {
    $('countdown').close();
  }
});
$('countdown').addEventListener('close', () => { clearInterval(ticker); letSleep(); });

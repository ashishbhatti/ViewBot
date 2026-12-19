// Live mode: watch the camera, send a frame only when the view or the question changes.
import { diff, decide, MOVED, MAX_CALLS } from './live-logic.mjs';
import { STRINGS, detectLang } from './live-text.mjs';

const $ = (id) => document.getElementById(id);
const video = $('video'), overlay = $('overlay'), goalEl = $('goal'), langEl = $('lang'), startBtn = $('start');
let T = STRINGS[langEl.value]; // the page text for the current language
const grab = document.createElement('canvas'), small = document.createElement('canvas');
small.width = small.height = 16;

let running = false, inFlight = false, lastCallAt = 0, calls = 0, seq = 0, timer = null;
let answer = null, answeredThumb = null, answeredGoal = null, last = null, spokenFor = '';

// 16x16 grey thumbnail of the current frame, used only to tell whether the view moved.
function thumb() {
  const c = small.getContext('2d', { willReadFrequently: true });
  c.drawImage(video, 0, 0, 16, 16);
  const d = c.getImageData(0, 0, 16, 16).data, out = new Uint8Array(256);
  for (let i = 0; i < 256; i++) out[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
  return out;
}

function frameJpeg() {
  const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
  grab.width = Math.round(video.videoWidth * scale);
  grab.height = Math.round(video.videoHeight * scale);
  grab.getContext('2d').drawImage(video, 0, 0, grab.width, grab.height);
  return grab.toDataURL('image/jpeg', 0.8);
}

const holoOn = () => $('holo').checked && !!window.drawViewBotHolo;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let drawn = null, shownAt = 0;

// The hologram moves, so it is redrawn every frame while an answer is on screen. draw() below handles the plain ring.
function frame(time) {
  if (answer && holoOn()) {
    if (answer !== drawn) { drawn = answer; shownAt = time; } // a new answer plays its reveal
    const k = window.devicePixelRatio || 1, w = Math.round(video.clientWidth * k), h = Math.round(video.clientHeight * k);
    if (overlay.width !== w || overlay.height !== h) { overlay.width = w; overlay.height = h; }
    window.drawViewBotHolo(overlay, answer.box, answer.label, still ? 1 : Math.min(1, (time - shownAt) / 900), still ? 0 : time);
  } else drawn = null;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function draw() {
  if (answer && holoOn()) return; // the frame loop draws the hologram
  const w = (overlay.width = video.clientWidth), h = (overlay.height = video.clientHeight); // resizing also clears
  if (!answer) return;
  const [t, l, b, r] = answer.box, c = overlay.getContext('2d');
  const cx = ((l + r) / 2000) * w, cy = ((t + b) / 2000) * h, rx = ((r - l) / 2000) * w + 6, ry = ((b - t) / 2000) * h + 6;
  for (const [color, width] of [['#0b1b4d', 9], ['#ffffff', 5], ['#2f6bff', 3]]) { // dark and light outlines keep the ring visible on any photo
    c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }
  c.font = '600 18px system-ui, sans-serif';
  const tw = c.measureText(answer.label).width;
  const lx = Math.min(Math.max(cx - tw / 2 - 8, 4), Math.max(w - tw - 20, 4)), ly = Math.max(cy - ry - 36, 4);
  c.fillStyle = '#2f6bff'; c.fillRect(lx, ly, tw + 16, 28);
  c.fillStyle = '#fff'; c.fillText(answer.label, lx + 8, ly + 20);
}

const usd = (v) => (v == null ? T.unknown : '$' + v.toFixed(4));
function render(note = '') {
  const state = !running ? T.stopped : inFlight ? T.asking : answeredGoal === goalEl.value.trim() ? T.same : T.watching;
  $('status').textContent = [
    state,
    last && `${last.route} · ${last.model || T.noModel} · ${usd(last.costUsd)} · ${last.ms} ms`,
    last && `${T.total} ${usd(last.knownSpentUsd)} / $${last.budgetUsd}` + (last.unknownCalls ? ` + ${last.unknownCalls} ${T.unknown}` : ''),
    T.requests(calls, MAX_CALLS),
    note,
  ].filter(Boolean).join('  |  ');
}

// Switch every piece of page text to the chosen language.
function applyLang() {
  T = STRINGS[langEl.value];
  document.documentElement.lang = { hi: 'hi', hinglish: 'hi-Latn', en: 'en' }[langEl.value];
  $('hint').textContent = T.hint; $('back').textContent = T.back; $('voiceLabel').textContent = T.voice; $('holoLabel').textContent = T.holo; $('note').textContent = T.note;
  goalEl.placeholder = T.placeholder; goalEl.setAttribute('aria-label', T.placeholder);
  startBtn.textContent = running ? T.stop : T.start;
  render();
}

function speak(text) {
  if (dictation.active || !window.speechSynthesis || !$('voice').checked) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = langEl.value === 'en' ? 'en-IN' : 'hi-IN';
  speechSynthesis.speak(u);
}

async function tick() {
  if (dictation.active || !running || video.readyState < 2 || video.currentTime < 1) return; // a camera's first second is often blank or dark, and asking on it wastes a request
  const now = thumb(), goal = goalEl.value.trim();
  const action = decide({ thumb: now, answeredThumb, goal, answeredGoal, inFlight, sinceCallMs: Date.now() - lastCallAt, calls });
  if (action === 'keep') return render();
  if (answer) { answer = null; draw(); } // the ring is stale: hide it before anything else
  if (action === 'stop') return stop(T.capped(MAX_CALLS));
  if (action !== 'ask') return render();

  inFlight = true; lastCallAt = Date.now(); calls++;
  const id = 'live-' + ++seq;
  render();
  try {
    const res = await fetch('/api/guide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId: id, goal, lang: langEl.value, jpeg: frameJpeg() }),
    });
    const data = await res.json();
    if (!running || data.requestId !== id) return;
    last = data;
    if (data.reason === 'Budget reached') return stop(data.say);
    // Draw only if the camera is still on the frame that was answered.
    answer = data.status === 'guide' && diff(thumb(), now) <= MOVED ? data : null;
    $('say').textContent = data.say || (data.error ? T.unavailable : '');
    const key = data.status + '|' + data.label; // speak when the answer changes, not on every refresh
    if (data.say && key !== spokenFor) { spokenFor = key; speak(data.say); }
  } catch {
    $('say').textContent = T.unavailable;
  } finally {
    // Remember what was asked even after a failure, so a broken call is not repeated on every frame.
    answeredThumb = now; answeredGoal = goal; inFlight = false;
    draw(); render();
  }
}

// ?source=open, wan or lan plays a sample photo as the video, to try Live mode without a camera.
async function sampleStream(name) {
  const img = new Image();
  img.src = `/assets/${name}.jpg`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const paint = () => c.getContext('2d').drawImage(img, 0, 0);
  paint(); setInterval(paint, 250); // keep frames flowing
  return c.captureStream(4);
}

async function start() {
  const sample = new URLSearchParams(location.search).get('source');
  try {
    video.srcObject = ['open', 'wan', 'lan'].includes(sample)
      ? await sampleStream(sample)
      : await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } });
    await video.play();
  } catch {
    return render(T.noCamera);
  }
  running = true; calls = 0; answer = answeredThumb = answeredGoal = null; spokenFor = '';
  startBtn.textContent = T.stop;
  timer = setInterval(tick, 400);
  render();
}

function stop(note = '') {
  dictation.cancel();
  running = false; inFlight = false;
  clearInterval(timer);
  video.srcObject?.getTracks().forEach((t) => t.stop());
  video.srcObject = null;
  answer = null; draw();
  window.speechSynthesis?.cancel();
  startBtn.textContent = T.start;
  render(note);
}

const dictation=window.viewBotVoice({
  mic:$('mic'),lang:langEl,bar:$('voiceState'),
  before:()=>window.speechSynthesis?.cancel(),
  onText:heard=>{goalEl.value=heard;goalEl.oninput()}
});
startBtn.onclick = () => (running ? stop() : start());
$('holo').onchange = draw; // switching styles redraws the plain ring, or hands over to the frame loop
langEl.onchange = () => { dictation.cancel(); answeredGoal = null; applyLang(); }; // ask again so the answer comes back in the new language
goalEl.oninput = () => { // the page follows the language the question is written in
  dictation.cancel();
  const found = detectLang(goalEl.value);
  if (found && found !== langEl.value) { langEl.value = found; applyLang(); }
};
applyLang();
window.addEventListener('pagehide', () => running && stop());
window.addEventListener('resize', draw);

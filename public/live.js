// Live mode: watch the camera, send a frame only when the view or the question changes.
import { diff, decide, MOVED, MAX_CALLS } from './live-logic.mjs';

const $ = (id) => document.getElementById(id);
const video = $('video'), overlay = $('overlay'), goalEl = $('goal'), langEl = $('lang'), startBtn = $('start');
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

function draw() {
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

const usd = (v) => (v == null ? 'unknown' : '$' + v.toFixed(4));
function render(note = '') {
  const state = !running ? 'Stopped' : inFlight ? 'Asking…' : answeredGoal === goalEl.value.trim() ? 'Same view: nothing sent' : 'Watching';
  $('status').textContent = [
    state,
    last && `${last.route} · ${last.model || 'no model'} · ${usd(last.costUsd)} · ${last.ms} ms`,
    last && `server total ${usd(last.knownSpentUsd)} of $${last.budgetUsd}` + (last.unknownCalls ? ` + ${last.unknownCalls} unknown` : ''),
    `${calls} of ${MAX_CALLS} requests`,
    note,
  ].filter(Boolean).join('  |  ');
}

function speak(text) {
  if (!window.speechSynthesis || !$('voice').checked) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = langEl.value === 'en' ? 'en-IN' : 'hi-IN';
  speechSynthesis.speak(u);
}

async function tick() {
  if (!running || video.readyState < 2) return;
  const now = thumb(), goal = goalEl.value.trim();
  const action = decide({ thumb: now, answeredThumb, goal, answeredGoal, inFlight, sinceCallMs: Date.now() - lastCallAt, calls });
  if (action === 'keep') return render();
  if (answer) { answer = null; draw(); } // the ring is stale: hide it before anything else
  if (action === 'stop') return stop(`Stopped after ${MAX_CALLS} requests.`);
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
    $('say').textContent = data.say || (data.error ? 'Guidance unavailable. Move the camera or change the question to try again.' : '');
    const key = data.status + '|' + data.label; // speak when the answer changes, not on every refresh
    if (data.say && key !== spokenFor) { spokenFor = key; speak(data.say); }
  } catch {
    $('say').textContent = 'Guidance unavailable. Move the camera or change the question to try again.';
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
    return render('Camera unavailable. It needs camera permission, and localhost or HTTPS.');
  }
  running = true; calls = 0; answer = answeredThumb = answeredGoal = null; spokenFor = '';
  startBtn.textContent = 'Stop';
  timer = setInterval(tick, 400);
  render();
}

function stop(note = '') {
  running = false; inFlight = false;
  clearInterval(timer);
  video.srcObject?.getTracks().forEach((t) => t.stop());
  video.srcObject = null;
  answer = null; draw();
  window.speechSynthesis?.cancel();
  startBtn.textContent = 'Start camera';
  render(note);
}

startBtn.onclick = () => (running ? stop() : start());
window.addEventListener('pagehide', () => running && stop());
window.addEventListener('resize', draw);

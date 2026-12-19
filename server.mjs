// ViewBot server: the static page plus POST /api/guide. No dependencies.
import http from 'node:http';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { route, validate, cost, addCost, BUDGET_USD } from './router.mjs';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;
const LANGS = ['hi', 'hinglish', 'en'];
const SAY = {
  'Budget reached': { hi: 'आज का बजट पूरा हो गया।', hinglish: 'Aaj ka budget poora ho gaya.', en: 'The budget for this session is used up.' },
  'No goal given': { hi: 'क्या ढूँढना है? बोलिए या लिखिए।', hinglish: 'Kya dhoondhna hai? Boliye ya likhiye.', en: 'What should I find? Say it or type it.' },
};

export const newState = () => ({ last: null, knownSpentUsd: 0, unknownCalls: 0 });
// shortcut: one session per server process, add a session id when two people use it at once
const defaultState = newState();
// Allow a local server restart to carry forward the current session's cost.
const priorSpend = Number(process.env.VIEWBOT_PRIOR_SPEND_USD);
if (Number.isFinite(priorSpend) && priorSpend > 0) defaultState.knownSpentUsd = priorSpend;
// Loaded on first use so this file can be imported (and tested) without model.mjs or a key.
const liveCallModel = async (...args) => (await import('./model.mjs')).callModel(...args);

// Always resolves. An `error` field is a short public message; details go to the server log only.
export async function handleGuide(body, deps = {}) {
  const { callModel = liveCallModel, state = defaultState } = deps;
  const { requestId, goal, jpeg } = body || {};
  const lang = LANGS.includes(body?.lang) ? body.lang : 'hi';
  const out = (x) => ({
    requestId, route: 'ask', reason: 'Invalid request', status: 'ask', box: [], label: '', say: '', model: null, usage: null, costUsd: 0, ms: 0,
    ...x, knownSpentUsd: state.knownSpentUsd, unknownCalls: state.unknownCalls, budgetUsd: BUDGET_USD,
  });
  try {
    if (typeof jpeg === 'string' && jpeg.length > 2_000_000) return out({ error: 'Photo too large' });
    if (typeof jpeg !== 'string' || !JPEG.test(jpeg)) return out({ error: 'Photo must be a JPEG' });
    if (typeof goal !== 'string' || goal.length > 400) return out({ error: 'Goal too long' });

    const jpegBase64 = jpeg.slice(jpeg.indexOf(',') + 1);
    const imageKey = createHash('sha1').update(jpegBase64).digest('hex');
    const r = route({ goal, lang, imageKey, last: state.last, spentUsd: state.knownSpentUsd });
    if (r.route === 'ask') return out({ ...r, say: SAY[r.reason][lang] });
    if (r.route === 'reuse') return out({ ...r, ...state.last.answer, usage: { inTokens: 0, outTokens: 0 } });

    // One paid call. Returns null when the call itself failed; its cost is then unknown, not zero.
    const call = async (tier) => {
      try {
        const res = await callModel(tier, { goal: goal.trim(), lang, jpegBase64 });
        const costUsd = cost(tier, res.usage);
        if (costUsd == null) state.unknownCalls++; else state.knownSpentUsd += costUsd;
        return { ...res, costUsd, ms: res.ms ?? 0 };
      } catch (e) {
        state.unknownCalls++;
        console.error(`model call failed (${tier}):`, e?.message);
        return null;
      }
    };

    let tier = r.route, reason = r.reason;
    const a = await call(tier);
    if (!a) return out({ route: tier, reason, error: 'Guidance unavailable', costUsd: null });
    let { usage, costUsd, ms, model } = a, reply = null;
    try { reply = validate(a.reply); } catch {
      if (tier === 'cheap') { // escalate once, and only for an answer that failed the check
        tier = 'strong'; reason = "Cheaper model's answer failed the check";
        const b = await call('strong');
        if (!b) return out({ route: tier, reason, error: 'Guidance unavailable', costUsd: null, ms });
        usage = usage && b.usage ? { inTokens: usage.inTokens + b.usage.inTokens, outTokens: usage.outTokens + b.usage.outTokens } : null;
        costUsd = addCost(costUsd, b.costUsd); ms += b.ms; model = b.model;
        try { reply = validate(b.reply); } catch {}
      }
    }
    if (!reply) return out({ route: tier, reason, model, usage, costUsd, ms, error: 'No valid pointer' });
    if (reply.status === 'guide') state.last = { imageKey, goal: goal.trim(), lang, status: reply.status, answer: { ...reply, model } };
    return out({ route: tier, reason, ...reply, model, usage, costUsd, ms });
  } catch (e) {
    console.error('handleGuide failed:', e?.message);
    return out({ error: 'Guidance unavailable', costUsd: null });
  }
}

// What the page may know about this run. Says only whether a key is set, never the key.
export const statusOf = (state, key) => ({
  ready: !!key, budgetUsd: BUDGET_USD, knownSpentUsd: state.knownSpentUsd, unknownCalls: state.unknownCalls,
});

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.mp4': 'video/mp4', '.vtt': 'text/vtt; charset=utf-8',
};

// Absolute path inside public/ or assets/, or null when the URL path escapes them.
export function resolveStatic(urlPath) {
  let p;
  try { p = decodeURIComponent(String(urlPath).split('?')[0]); } catch { return null; }
  if (p.includes('\0')) return null;
  const inAssets = p.startsWith('/assets/');
  const base = join(ROOT, inAssets ? 'assets' : 'public');
  const file = resolve(base, '.' + (inAssets ? p.slice('/assets'.length) : p === '/' ? '/index.html' : p));
  return file.startsWith(base + sep) ? file : null;
}

// Safari probes the first two bytes, then requests the playback window.
export async function serveVideo(req, res, file) {
  const info = await stat(file);
  if (!info.isFile()) throw new Error('Not a file');
  const { size } = info;
  const headers = { 'Content-Type': MIME['.mp4'], 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
  let start = 0, end = size - 1;
  const range = req.method === 'GET' ? req.headers.range : undefined;
  if (range !== undefined) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
    if (match) {
      start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
      if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
    }
    if (!match || start > end) {
      res.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}`, 'Content-Length': 0 });
      return res.end();
    }
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  res.writeHead(range ? 206 : 200, { ...headers, 'Content-Length': end - start + 1 });
  if (req.method === 'HEAD' || !size) return res.end();
  // A cancelled seek closes the previous stream and frees its file descriptor.
  await pipeline(createReadStream(file, { start, end }), res);
}

async function onRequest(req, res) {
  const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body); };
  const json = (code, obj) => send(code, MIME['.json'], JSON.stringify(obj));
  if (req.url.split('?')[0] === '/api/voice') {
    const { handleSpeech } = await import('./speech.mjs');
    return handleSpeech(req, json);
  }
  if (req.method === 'POST' && req.url.split('?')[0] === '/api/guide') {
    // Browsers can't send this header cross-site without a preflight, so another page can't spend the key.
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return json(415, { error: 'Send JSON' });
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size <= 2_600_000) chunks.push(c); } // past the cap: drain, keep nothing
    if (size > 2_600_000) return json(413, { error: 'Photo too large' });
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return json(400, { error: 'Bad JSON' }); }
    return json(200, await handleGuide(body));
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(405, { error: 'Method not allowed' });
  if (req.url.split('?')[0] === '/api/status') return json(200, statusOf(defaultState, process.env.GEMINI_API_KEY));
  const file = resolveStatic(req.url);
  if (!file) return json(403, { error: 'Forbidden' });
  try {
    const ext = extname(file).toLowerCase();
    if (ext === '.mp4') return await serveVideo(req, res, file);
    send(200, MIME[ext] || 'application/octet-stream', await readFile(file));
  } catch {
    if (!res.headersSent && !res.destroyed) json(404, { error: 'Not found' });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 5180;
  const host = process.env.HOST || '127.0.0.1'; // this endpoint spends an API key, so it stays off the network unless HOST says otherwise
  http.createServer((req, res) => onRequest(req, res).catch(() => { if (!res.headersSent) res.writeHead(500); res.end(); }))
    .listen(port, host, () => console.log(`ViewBot on http://${host}:${port} · GEMINI_API_KEY set: ${process.env.GEMINI_API_KEY ? 'yes' : 'no'}`));
}

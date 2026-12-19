// Vercel entry point: the same guide logic as server.mjs, as one function.
// GET answers /api/status (vercel.json rewrites it here) so status and guide share one spend total.
import { handleGuide, statusOf, newState } from '../server.mjs';
import { callModel } from '../model.mjs'; // imported here so Vercel is sure to bundle it

// shortcut: the spend total lives in this function copy's memory, so the cap restarts when Vercel starts a fresh copy; move it to a shared store before relying on it
const state = newState();
const json = (code, obj) => Response.json(obj, { status: code, headers: { 'Cache-Control': 'no-store' } });

export default {
  async fetch(request) {
    if (request.method === 'GET') return json(200, statusOf(state, process.env.GEMINI_API_KEY));
    if (request.method !== 'POST') return json(405, { error: 'Method not allowed' });
    // Browsers can't send this header cross-site without a preflight, so another page can't spend the key.
    if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return json(415, { error: 'Send JSON' });
    let body;
    try { body = await request.json(); } catch { return json(400, { error: 'Bad JSON' }); }
    return json(200, await handleGuide(body, { state, callModel }));
  },
};

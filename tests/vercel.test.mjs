import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import handler from '../api/guide.mjs';

const call = (init) => handler.fetch(new Request('https://viewbot.test/api/guide', init));
const post = (body, type = 'application/json') => call({ method: 'POST', headers: { 'Content-Type': type }, body });

test('Vercel function: status, guards, and a free answer with no model call', async () => {
  const status = await (await call({ method: 'GET' })).json();
  assert.deepEqual({ ...status, ready: null }, { ready: null, budgetUsd: 0.5, knownSpentUsd: 0, unknownCalls: 0 });
  assert.equal(typeof status.ready, 'boolean'); // says whether a key is set, never the key

  assert.equal((await post('{}', 'text/plain')).status, 415);
  assert.equal((await post('{nope')).status, 400);
  assert.equal((await call({ method: 'DELETE' })).status, 405);

  const res = await post(JSON.stringify({ requestId: 'r1', goal: '', lang: 'en', jpeg: 'data:image/jpeg;base64,AAAA' }));
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.deepEqual([data.requestId, data.route, data.reason, data.costUsd, data.budgetUsd], ['r1', 'ask', 'No goal given', 0, 0.5]);
});

test('vercel.json points status at the guide function and ships the sample photos', () => {
  const cfg = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.deepEqual(cfg.rewrites, [{ source: '/api/status', destination: '/api/guide' }]);
  assert.ok(existsSync(new URL('../api/guide.mjs', import.meta.url)));
  assert.equal(cfg.outputDirectory, 'public');
  // Without this, Vercel sees server.mjs, picks its Node preset and bundles public/app.js as a server.
  assert.strictEqual(cfg.framework, null);
  assert.match(cfg.buildCommand, /cp -R assets\/\. public\/assets\//);
  assert.ok(existsSync(new URL('../assets/open.jpg', import.meta.url)));
  // The pages load these as modules, so they must be served as JavaScript.
  for (const h of cfg.headers) assert.ok(existsSync(new URL('../public' + h.source, import.meta.url)), h.source);
  assert.deepEqual(cfg.headers.map((h) => h.source).sort(), ['/live-logic.mjs', '/live-text.mjs']);
});

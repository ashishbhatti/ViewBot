import test from 'node:test';
import assert from 'node:assert/strict';
import { callModel } from '../model.mjs';
import { MODELS } from '../router.mjs';

const KEY = 'test-key-123';
const GOOD = { status: 'guide', box: [100, 200, 300, 400], label: 'WAN', say: 'नीला WAN पोर्ट यहाँ है' };
const input = { goal: 'इंटरनेट की तार कहाँ लगेगी', lang: 'hi', jpegBase64: 'QUJDREVGRw==' };

// A fake fetch that records its calls and answers with the given body.
function fake(body, status = 200) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
      text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
    };
  };
  return { fetch, calls };
}
const answer = (text, usageMetadata) => ({ candidates: [{ content: { parts: [{ text }] } }], ...(usageMetadata && { usageMetadata }) });
const USAGE = { promptTokenCount: 1000, candidatesTokenCount: 50, thoughtsTokenCount: 30 };

test('parses the reply and usage, with thinking counted as output', async () => {
  const { fetch } = fake({ ...answer(JSON.stringify(GOOD), USAGE), modelVersion: 'gemini-helium-001' });
  const out = await callModel('cheap', input, { key: KEY, fetch });
  assert.deepEqual(out.reply, GOOD);
  assert.deepEqual(out.usage, { inTokens: 1000, outTokens: 80 });
  assert.equal(out.model, 'gemini-helium-001');
  assert.ok(Number.isFinite(out.ms));
});

test('missing usage is unknown, not zero', async () => {
  const { fetch } = fake(answer(JSON.stringify(GOOD)));
  const out = await callModel('cheap', input, { key: KEY, fetch });
  assert.equal(out.usage, null);
  assert.deepEqual(out.reply, GOOD);
  assert.equal(out.model, MODELS.cheap.id);
});

test('non-JSON text gives a null reply and keeps the usage', async () => {
  const { fetch } = fake(answer('I cannot help with that.', USAGE));
  const out = await callModel('cheap', input, { key: KEY, fetch });
  assert.equal(out.reply, null);
  assert.deepEqual(out.usage, { inTokens: 1000, outTokens: 80 });
});

test('a fenced JSON reply parses', async () => {
  const { fetch } = fake(answer('```json\n' + JSON.stringify(GOOD) + '\n```', USAGE));
  assert.deepEqual((await callModel('strong', input, { key: KEY, fetch })).reply, GOOD);
});

test('HTTP 429 rejects with the status', async () => {
  const { fetch } = fake({ error: { message: 'quota' } }, 429);
  await assert.rejects(callModel('cheap', input, { key: KEY, fetch }), /429/);
});

test('no key rejects before any request', async () => {
  const { fetch, calls } = fake(answer(JSON.stringify(GOOD), USAGE));
  await assert.rejects(callModel('cheap', input, { key: '', fetch }), /No GEMINI_API_KEY/);
  assert.equal(calls.length, 0);
});

test('the request: model in the URL, key only in the header, goal and image in the body', async () => {
  const { fetch, calls } = fake(answer(JSON.stringify(GOOD), USAGE));
  await callModel('strong', input, { key: KEY, fetch });
  const [{ url, init }] = calls;
  assert.ok(url.includes(MODELS.strong.id));
  assert.ok(!url.includes(KEY));
  assert.equal(init.headers['x-goog-api-key'], KEY);
  assert.equal(init.method, 'POST');
  assert.ok(init.body.includes(input.goal));
  assert.ok(init.body.includes(input.jpegBase64));
  assert.ok(!init.body.includes(KEY));
});

test('cheaper tier asks for low thinking, stronger tier keeps the default', async () => {
  const sent = async (tier) => {
    const f = fake({});
    await callModel(tier, input, { key: KEY, fetch: f.fetch });
    return JSON.parse(f.calls[0].init.body).generationConfig.thinkingConfig;
  };
  assert.deepEqual(await sent('cheap'), { thinkingLevel: 'low' });
  assert.equal(await sent('strong'), undefined);
});

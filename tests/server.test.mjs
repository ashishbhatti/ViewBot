import test from 'node:test';
import assert from 'node:assert/strict';
import { sep } from 'node:path';
import { handleGuide, newState, resolveStatic } from '../server.mjs';
import { cost, BUDGET_USD } from '../router.mjs';

const jpeg = 'data:image/jpeg;base64,' + 'A'.repeat(40);
const good = { status: 'guide', box: [100, 200, 300, 400], label: 'WAN', say: 'नीला WAN पोर्ट' };
const u1 = { inTokens: 1000, outTokens: 100 };
const u2 = { inTokens: 1200, outTokens: 150 };

// Answers calls in order and records the tier of each call. An Error in the list is thrown.
function fake(...answers) {
  const calls = [];
  const callModel = async (tier) => {
    calls.push(tier);
    const a = answers[calls.length - 1];
    if (a instanceof Error) throw a;
    return { model: tier + '-model', ms: 5, usage: u1, ...a };
  };
  return { callModel, calls };
}
const ask = (f, state, body = {}) => handleGuide({ requestId: 'r1', goal: 'reset button', lang: 'hi', jpeg, ...body }, { callModel: f.callModel, state });

test('bad input never reaches a model', async () => {
  const f = fake(), state = newState();
  const big = await ask(f, state, { jpeg: 'data:image/jpeg;base64,' + 'A'.repeat(2_000_000) });
  assert.equal(big.error, 'Photo too large');
  assert.equal(big.status, 'ask');
  assert.deepEqual(big.box, []);
  assert.equal((await ask(f, state, { jpeg: 'data:image/png;base64,AAAA' })).error, 'Photo must be a JPEG');
  assert.equal((await ask(f, state, { jpeg: 42 })).error, 'Photo must be a JPEG');
  assert.equal((await ask(f, state, { goal: 'x'.repeat(401) })).error, 'Goal too long');
  assert.equal(f.calls.length, 0);
});

test('a failed call is unknown cost, no ring, no escalation', async () => {
  const f = fake(new Error('HTTP 500')), state = newState();
  const res = await ask(f, state);
  assert.equal(res.status, 'ask');
  assert.equal(res.error, 'Guidance unavailable');
  assert.equal(res.costUsd, null);
  assert.deepEqual(res.box, []);
  assert.equal(state.unknownCalls, 1);
  assert.equal(res.unknownCalls, 1);
  assert.deepEqual(f.calls, ['cheap']);
});

test('bad geometry from the cheaper model escalates once and both calls are paid', async () => {
  const f = fake({ reply: { ...good, box: [300, 200, 100, 400] }, usage: u1 }, { reply: good, usage: u2 }), state = newState();
  const res = await ask(f, state);
  assert.equal(res.route, 'strong');
  assert.equal(res.reason, "Cheaper model's answer failed the check");
  assert.equal(res.status, 'guide');
  assert.equal(res.model, 'strong-model');
  assert.equal(res.costUsd, cost('cheap', u1) + cost('strong', u2));
  assert.equal(res.knownSpentUsd, res.costUsd);
  assert.deepEqual(res.usage, { inTokens: 2200, outTokens: 250 });
  assert.equal(res.ms, 10);
  assert.deepEqual(f.calls, ['cheap', 'strong']);
});

test('two bad answers give no pointer', async () => {
  const bad = { reply: { ...good, box: [0, 0, 0, 0] } };
  const f = fake(bad, bad), state = newState();
  const res = await ask(f, state);
  assert.equal(res.error, 'No valid pointer');
  assert.equal(res.status, 'ask');
  assert.deepEqual(res.box, []);
  assert.deepEqual(f.calls, ['cheap', 'strong']);
  assert.equal(state.last, null);
});

test('same photo, goal and language is reused for free', async () => {
  const f = fake({ reply: good }, { reply: good }), state = newState();
  const first = await ask(f, state);
  assert.equal(first.route, 'cheap');
  const again = await ask(f, state, { requestId: 'r2' });
  assert.equal(again.route, 'reuse');
  assert.equal(again.costUsd, 0);
  assert.deepEqual(again.box, good.box);
  assert.equal(again.say, good.say);
  assert.equal(again.model, 'cheap-model');
  assert.deepEqual(again.usage, { inTokens: 0, outTokens: 0 });
  assert.equal(f.calls.length, 1);
  const otherLang = await ask(f, state, { lang: 'en' });
  assert.notEqual(otherLang.route, 'reuse');
  assert.equal(f.calls.length, 2);
});

test('missing usage is unknown, not zero', async () => {
  const f = fake({ reply: good, usage: null }), state = newState();
  const res = await ask(f, state);
  assert.equal(res.status, 'guide');
  assert.equal(res.costUsd, null);
  assert.equal(state.unknownCalls, 1);
  assert.equal(state.knownSpentUsd, 0);
});

test('a clear ask from the cheaper model is final', async () => {
  const f = fake({ reply: { status: 'ask', box: [], label: '', say: 'यह दिख नहीं रहा।' } }), state = newState();
  const res = await ask(f, state);
  assert.equal(res.status, 'ask');
  assert.equal(res.route, 'cheap');
  assert.equal(res.error, undefined);
  assert.deepEqual(f.calls, ['cheap']);
});

test('a position word goes straight to the stronger model', async () => {
  const f = fake({ reply: good }), state = newState();
  const res = await ask(f, state, { goal: 'second port from the left' });
  assert.deepEqual(f.calls, ['strong']);
  assert.equal(res.route, 'strong');
});

test('requestId is echoed and the budget stops calls', async () => {
  const f = fake({ reply: good }), state = newState();
  state.knownSpentUsd = BUDGET_USD;
  const res = await ask(f, state, { requestId: 'abc-123', lang: 'en' });
  assert.equal(res.requestId, 'abc-123');
  assert.equal(res.route, 'ask');
  assert.equal(res.reason, 'Budget reached');
  assert.equal(res.say, 'The budget for this session is used up.');
  assert.equal(f.calls.length, 0);
  const noGoal = await handleGuide({ requestId: 7, goal: ' ', lang: 'xx', jpeg }, { callModel: f.callModel, state: newState() });
  assert.equal(noGoal.requestId, 7);
  assert.equal(noGoal.say, 'क्या ढूँढना है? बोलिए या लिखिए।'); // unknown language falls back to Hindi
});

test('static paths cannot leave public/ and assets/', () => {
  assert.equal(resolveStatic('/../router.mjs'), null);
  assert.equal(resolveStatic('/assets/../../.env'), null);
  assert.equal(resolveStatic('/%2e%2e/router.mjs'), null);
  assert.ok(resolveStatic('/').endsWith(`public${sep}index.html`));
  assert.ok(resolveStatic('/assets/open.jpg').endsWith(`assets${sep}open.jpg`));
});

test('responses and status carry the budget and the running totals', async () => {
  const { handleGuide, newState, statusOf } = await import('../server.mjs');
  const { BUDGET_USD } = await import('../router.mjs');
  const state = { ...newState(), knownSpentUsd: 0.02, unknownCalls: 1 };
  const neverCalled = async () => { throw new Error('model must not be called'); };
  const out = await handleGuide({ requestId: 'b1', goal: '', lang: 'en', jpeg: 'data:image/jpeg;base64,' + 'A'.repeat(40) }, { callModel: neverCalled, state });
  assert.equal(out.budgetUsd, BUDGET_USD);
  assert.deepEqual(statusOf(state, 'some-key'), { ready: true, budgetUsd: BUDGET_USD, knownSpentUsd: 0.02, unknownCalls: 1 });
  assert.equal(statusOf(state, '').ready, false);
});

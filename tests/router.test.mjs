import test from 'node:test';
import assert from 'node:assert/strict';
import { route, validate, cost, addCost, score, policyResult, MODELS, BUDGET_USD } from '../router.mjs';

const r = (goal, extra = {}) => route({ goal, lang: 'hi', imageKey: 'a', ...extra }).route;

test('language never changes the route', () => {
  for (const g of ['second yellow port from the left', 'बाएँ से दूसरा पीला पोर्ट', 'left se doosra yellow port']) assert.equal(r(g), 'strong');
  for (const g of ['where does the internet cable go', 'इंटरनेट की तार कहाँ लगेगी', 'internet ki taar kahan lagegi']) assert.equal(r(g), 'cheap');
});

test('a printed number or a word inside a word is not a position', () => {
  assert.equal(r('LAN 2 port'), 'cheap');
  assert.equal(r('LAN 2 वाला पोर्ट'), 'cheap');
  assert.equal(r('laptop charger port'), 'cheap');
});

test('ask, reuse and budget', () => {
  const last = { imageKey: 'a', goal: 'reset button', lang: 'hi', status: 'guide' };
  assert.equal(r(' a '), 'ask');
  assert.equal(r('reset button', { last }), 'reuse');
  assert.equal(r('  reset button ', { last }), 'reuse');
  assert.equal(r('reset button', { last: { ...last, imageKey: 'b' } }), 'cheap');
  assert.equal(r('reset button', { last, lang: 'en' }), 'cheap');
  assert.equal(r('reset button', { last: { ...last, status: 'ask' } }), 'cheap');
  assert.equal(r('reset button', { spentUsd: BUDGET_USD }), 'ask');
});

test('validate', () => {
  const ok = { status: 'guide', box: [100, 200, 300, 400], label: 'WAN', say: 'नीला WAN पोर्ट' };
  assert.deepEqual(validate(ok), ok);
  assert.throws(() => validate({ ...ok, box: [300, 200, 100, 400] })); // bottom above top
  assert.throws(() => validate({ ...ok, box: [0, 0, 1001, 10] })); // out of range
  assert.throws(() => validate({ ...ok, box: [1.5, 0, 10, 10] })); // not an integer
  assert.throws(() => validate({ status: 'guide', label: 'x', say: 'y' })); // no box
  assert.throws(() => validate({ ...ok, status: 'point' }));
  assert.throws(() => validate(null));
  assert.deepEqual(validate({ status: 'ask', box: [1, 2], label: '', say: 'साफ़ फ़ोटो दिखाइए' }).box, []);
});

test('cost: unknown stays unknown', () => {
  assert.equal(cost('cheap', { inTokens: 1_000_000, outTokens: 1_000_000 }), MODELS.cheap.inUsd + MODELS.cheap.outUsd);
  assert.equal(cost('strong', { inTokens: 1000, outTokens: 100 }), (1000 * 4 + 100 * 20) / 1e6);
  assert.equal(cost('cheap', { inTokens: 10 }), null);
  assert.equal(cost('cheap', null), null);
  assert.equal(addCost(1, null), null);
  assert.equal(addCost(1, 2), 3);
});

test('score', () => {
  const guide = (box) => ({ status: 'guide', box });
  const accept = [90, 90, 210, 210];
  assert.equal(score(guide([100, 100, 200, 200]), { accept }), 'correct'); // box centre inside accept
  assert.equal(score(guide([500, 500, 600, 600]), { accept }), 'wrong');
  assert.equal(score({ status: 'ask', box: [] }, { accept }), 'missed');
  assert.equal(score({ status: 'ask', box: [] }, { absent: true }), 'refused');
  assert.equal(score(guide([1, 1, 2, 2]), { absent: true }), 'wrong');
  assert.equal(score(null, { accept }), 'error'); // failed call
  assert.equal(score(null, { absent: true }), 'error'); // a failed call is not a refusal
});

test('policyResult', () => {
  const rec = (goal, valid = true, cheapCost = 1) => ({ goal, cheap: { outcome: 'wrong', costUsd: cheapCost, valid }, strong: { outcome: 'correct', costUsd: 3 } });
  assert.deepEqual(policyResult(rec('reset button'), 'cheap'), { outcome: 'wrong', costUsd: 1 });
  assert.deepEqual(policyResult(rec('reset button'), 'strong'), { outcome: 'correct', costUsd: 3 });
  assert.deepEqual(policyResult(rec('reset button'), 'router'), { outcome: 'wrong', costUsd: 1 });
  assert.deepEqual(policyResult(rec('second port'), 'router'), { outcome: 'correct', costUsd: 3 });
  assert.deepEqual(policyResult(rec('reset button', false), 'router'), { outcome: 'correct', costUsd: 4 }); // escalated once: both calls are paid
  assert.deepEqual(policyResult(rec('reset button', false, null), 'router'), { outcome: 'correct', costUsd: null }); // unknown stays unknown
});

test('a clear "not visible" answer is accepted even without a label', () => {
  assert.deepEqual(validate({ status: 'ask', box: [], say: 'नहीं दिख रहा' }), { status: 'ask', box: [], label: '', say: 'नहीं दिख रहा' });
  assert.deepEqual(validate({ status: 'done', label: null, say: 'ok' }), { status: 'done', box: [], label: '', say: 'ok' });
  assert.throws(() => validate({ status: 'ask', box: [] })); // still needs something to say
  assert.throws(() => validate({ status: 'guide', box: [1, 2, 3, 4], say: 'x' })); // a pointer still needs its label
});

test('a repeat is free, so it is still answered after the budget is reached', () => {
  const last = { imageKey: 'a', goal: 'reset button', lang: 'hi', status: 'guide' };
  assert.equal(r('reset button', { last, spentUsd: BUDGET_USD }), 'reuse');
  assert.equal(r('wan port', { last, spentUsd: BUDGET_USD }), 'ask');
});

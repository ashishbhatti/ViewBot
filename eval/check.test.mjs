// Offline contract tests. Only in-memory fixtures, no API calls or public files.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare, validateSuite } from '../eval.mjs';

const box = [400, 300, 500, 400];
const hit = { status: 'guide', box };
const ask = { status: 'ask', box: [] };
const miss = { status: 'guide', box: [10, 10, 20, 20] };
const invalid = { status: 'guide', box: [900, 100, 50, 200] };
function fixture(goal, lang = 'en', absent = false) {
  return { id: goal + '-' + lang, image: 'open.jpg', lang, goal, expect: absent ? { absent } : { accept: box } };
}

function mocks(answers) {
  const calls = [];
  return {
    calls,
    route({goal}) { return { route: goal.includes('second') ? 'strong' : 'cheap' }; },
    validate(reply) {
      if (reply.status === 'guide' && reply.box[0] >= reply.box[2]) throw Error('bad box');
      return reply;
    },
    score(reply, expect) {
      if (reply.status === 'ask') return expect.absent ? 'refused' : 'missed';
      return reply.box === expect.accept ? 'correct' : 'wrong';
    },
    cost(tier) { return tier === 'strong' ? 0.003 : 0.001; },
    async callModel(tier, input) {
      calls.push(tier);
      assert.deepEqual(Object.keys(input).sort(), ['goal','jpegBase64','lang']);
      const reply = answers[input.goal][tier === 'strong' ? 1 : 0];
      if (reply instanceof Error) throw reply;
      return { reply, usage: reply.noUsage ? null : { inTokens: 100, outTokens: 10 }, ms: 45 };
    }
  };
}

const images = { 'open.jpg': 'dGVzdA==' };
test('one pair per case, language totals, a refusal, a billed retry and a wrong valid answer', async () => {
  const deps = mocks({ wan: [invalid,hit], second: [miss,hit], usb: [ask,miss], reset: [miss,hit] });
  const cases = [fixture('wan','hi'), fixture('second','hi'), fixture('usb','en',true), fixture('reset','hinglish')];
  const r = await compare(cases, images, deps);
  assert.equal(deps.calls.length, 8);
  assert.equal(r.policies.strong.calls, 4);
  assert.equal(r.policies.cheap.calls, 4);
  assert.equal(r.policies.cheap.missed, 1);
  assert.equal(r.policies.router.calls, 5);
  assert.equal(r.policies.router.correct, 2);
  assert.equal(r.policies.router.refused, 1);
  assert.equal(r.policies.router.wrong, 1);
  assert.equal(r.byLanguage.hi.router.correct, 2);
  assert.equal(r.byLanguage.hinglish.router.wrong, 1);
  assert.equal(r.byLanguage.en.router.refused, 1);
  assert.equal(r.byLanguage.en.router.perCorrectUsd, null);
  assert.ok(Math.abs(r.policies.router.costUsd - 0.009) < 1e-10);
  assert.ok(Math.abs(r.policies.router.perCorrectUsd - 0.0045) < 1e-10);
});
test('unmetered calls and failures leave cost unknown without erasing known retry charges', async () => {
  const deps = mocks({ bad: [{...invalid, noUsage:true},hit], unavailable: [Error('secret'),hit], wan: [hit,hit] });
  const r = await compare(['bad','unavailable','wan'].map(g => fixture(g)), images, deps);
  assert.equal(r.policies.cheap.unknownCalls, 2);
  assert.equal(r.policies.router.unknownCalls, 2);
  assert.equal(r.policies.router.costUsd, null);
  assert.equal(r.policies.router.perCorrectUsd, null);
  assert.equal(r.policies.router.knownSpentUsd, 0.004);
  assert.equal(r.policies.router.calls, 4);
  assert.equal(r.policies.router.missed, 1);
  assert.equal(r.policies.strong.unknownCalls, 0);
  assert.doesNotMatch(JSON.stringify(r), /secret|dGVzdA==/);
});
test('validate frozen cases before opening a network connection', () => {
  const cases = Array.from({length:6}, (_, idx) => ['en','hi','hinglish'].map(lang => {
    const c = fixture('topic'+idx, lang, idx===5);
    if (idx < 5) c.expect.accept = [20 + 100 * idx, 10, 60 + 100 * idx, 30];
    return c;
  })).flat();
  assert.doesNotThrow(() => validateSuite(cases));
  assert.throws(() => validateSuite(cases.slice(1)));
  assert.throws(() => validateSuite([...cases.slice(1), cases[1]]));
  assert.throws(() => validateSuite([{...cases[0], image: '../private.jpg'},...cases.slice(1)]));
  assert.throws(() => validateSuite([{...cases[0], expect:{ accept:[0,0,10,1500]}},...cases.slice(1)]));
});

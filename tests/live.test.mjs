import test from 'node:test';
import assert from 'node:assert/strict';
import { diff, decide, MOVED, MIN_GAP_MS, MAX_CALLS } from '../public/live-logic.mjs';

const flat = (v) => new Uint8Array(256).fill(v);
const half = (a, b) => Uint8Array.from({ length: 256 }, (_, i) => (i % 16 < 8 ? a : b)); // left half a, right half b
const base = { thumb: half(40, 200), answeredThumb: half(40, 200), goal: 'wan port', answeredGoal: 'wan port', inFlight: false, sinceCallMs: 10_000, calls: 1 };

test('diff ignores overall brightness and sees a moved view', () => {
  assert.equal(diff(half(40, 200), half(40, 200)), 0);
  assert.ok(diff(half(40, 200), half(60, 220)) < 1); // same view, brighter exposure
  assert.ok(diff(half(40, 200), half(44, 196)) < MOVED); // sensor noise
  assert.ok(diff(half(40, 200), half(200, 40)) > MOVED); // the view flipped
  assert.equal(diff(null, flat(0)), 255); // nothing answered yet
});

test('decide: a still view is free, a moved view or a new goal is asked once', () => {
  assert.equal(decide(base), 'keep');
  assert.equal(decide({ ...base, thumb: half(200, 40) }), 'ask'); // view moved
  assert.equal(decide({ ...base, goal: 'reset button' }), 'ask'); // goal changed
  assert.equal(decide({ ...base, answeredThumb: null, answeredGoal: null }), 'ask'); // first frame
  assert.equal(decide({ ...base, thumb: half(200, 40), inFlight: true }), 'hide'); // one call at a time
  assert.equal(decide({ ...base, thumb: half(200, 40), sinceCallMs: MIN_GAP_MS - 1 }), 'hide');
  assert.equal(decide({ ...base, goal: 'x' }), 'hide'); // nothing to ask yet
  assert.equal(decide({ ...base, thumb: half(200, 40), calls: MAX_CALLS }), 'stop');
  assert.equal(decide({ ...base, calls: MAX_CALLS }), 'keep'); // at the cap a still view keeps its answer
});

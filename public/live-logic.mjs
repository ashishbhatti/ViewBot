// Decisions for Live mode. No DOM here, so node can test it.

export const MOVED = 12; // mean grey-level change (0..255) between thumbnails that counts as "the view moved"
export const MIN_GAP_MS = 1500; // paid calls never start closer together than this
export const MAX_CALLS = 40; // Live mode stops itself after this many requests

// Mean absolute difference between two grey thumbnails, after removing each one's
// average brightness so a change in camera exposure is not mistaken for movement.
export function diff(a, b) {
  if (!a || !b || a.length !== b.length) return 255;
  let ma = 0, mb = 0, sum = 0;
  for (let i = 0; i < a.length; i++) { ma += a[i]; mb += b[i]; }
  ma /= a.length; mb /= b.length;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - ma - (b[i] - mb));
  return sum / a.length;
}

// What to do with the current frame:
// 'keep' the view and goal are unchanged, so the answer still holds and nothing is sent
// 'ask'  send this frame
// 'hide' the answer is stale but a call is running, too recent, or there is no goal yet
// 'stop' the request cap is reached
export function decide({ thumb, answeredThumb, goal, answeredGoal, inFlight, sinceCallMs, calls }) {
  if (goal === answeredGoal && diff(thumb, answeredThumb) <= MOVED) return 'keep';
  if (!goal || goal.trim().length < 3) return 'hide';
  if (calls >= MAX_CALLS) return 'stop';
  if (inFlight || sinceCallMs < MIN_GAP_MS) return 'hide';
  return 'ask';
}

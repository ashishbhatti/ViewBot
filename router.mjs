// Routing, reply checks, cost and scoring for ViewBot. Pure functions, no I/O.

// USD per million tokens, Google's standard paid tier as listed on 19 Dec 2026. Output includes thinking tokens.
// Measured 19 Dec: at default thinking the cheaper model spent ~900 thinking tokens on one pointer and cost
// more per call than the stronger one, so it runs at low thinking.
export const MODELS = {
  cheap: { id: process.env.VIEWBOT_CHEAP || 'gemini-helium', inUsd: 1.5, outUsd: 7.5, thinking: 'low' },
  strong: { id: process.env.VIEWBOT_STRONG || 'gemini-4-carbon', inUsd: 4, outUsd: 20 },
};
export const BUDGET_USD = 0.5;

// Heuristic: position and order words mean the goal needs spatial reasoning. A printed number ("LAN 2") does not.
const LATIN = /\b(left|right|top|bottom|upper|lower|first|second|third|fourth|last|middle|between|beside|next to|ba{1,2}yen?|da{1,2}yen?|upar|n(ee|i)che|pehl[aie]|d(oo|u)sr[aie]|t(ee|i)sr[aie]|chauth[aie]|beech|bagal)\b/i;
const DEVANAGARI = ['बाएँ', 'बाएं', 'बायाँ', 'बायां', 'बाईं', 'दाएँ', 'दाएं', 'दायाँ', 'दायां', 'दाईं', 'ऊपर', 'नीचे', 'पहला', 'पहली', 'पहले', 'दूसर', 'तीसर', 'चौथ', 'बीच', 'बगल', 'आखिर', 'आख़िर'];

export const isSpatial = (goal) => LATIN.test(goal) || DEVANAGARI.some((w) => goal.includes(w));

// last = { imageKey, goal, lang, status } of the previous answer in this session.
export function route({ goal = '', lang, imageKey, last, spentUsd = 0 }) {
  const g = goal.trim();
  if (g.length < 3) return { route: 'ask', reason: 'No goal given' };
  if (last?.status === 'guide' && last.imageKey === imageKey && last.goal === g && last.lang === lang)
    return { route: 'reuse', reason: 'Same photo, same goal' }; // free, so it comes before the budget check
  if (spentUsd >= BUDGET_USD) return { route: 'ask', reason: 'Budget reached' };
  if (isSpatial(g)) return { route: 'strong', reason: 'Goal depends on position or order' };
  return { route: 'cheap', reason: 'Goal names something visible' };
}

// Returns a clean reply or throws. Box is [top, left, bottom, right], integers 0..1000.
export function validate(reply) {
  const bad = (why) => { throw new Error(why); };
  if (!reply || !['guide', 'ask', 'done'].includes(reply.status)) bad('Unclear reply');
  const { status, box, label, say } = reply;
  if (typeof say !== 'string' || say.length > 300) bad('Unclear reply');
  // "Not visible" has nothing to label, so a missing label must not turn an honest answer into a failed check.
  if (status !== 'guide') return { status, box: [], label: typeof label === 'string' ? label.slice(0, 60) : '', say };
  if (typeof label !== 'string' || label.length > 60) bad('Unclear reply');
  const ok = Array.isArray(box) && box.length === 4 && box.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000);
  if (!ok || box[2] <= box[0] || box[3] <= box[1]) bad('Invalid geometry');
  return { status, box, label, say };
}

// null means unknown. Never treat unknown as zero.
export function cost(tier, usage) {
  const { inTokens, outTokens } = usage || {};
  if (!Number.isFinite(inTokens) || !Number.isFinite(outTokens)) return null;
  return (inTokens * MODELS[tier].inUsd + outTokens * MODELS[tier].outUsd) / 1e6;
}
export const addCost = (a, b) => (a == null || b == null ? null : a + b);

// reply is a validated reply, or null for a failed call or a reply that failed validate.
// expect is { accept: [top, left, bottom, right] } or { absent: true }.
export function score(reply, expect) {
  if (!reply) return 'error';
  const pointed = reply.status === 'guide';
  if (expect.absent) return pointed ? 'wrong' : 'refused';
  if (!pointed) return 'missed';
  const [t, l, b, r] = reply.box, [at, al, ab, ar] = expect.accept;
  const cy = (t + b) / 2, cx = (l + r) / 2;
  return cy >= at && cy <= ab && cx >= al && cx <= ar ? 'correct' : 'wrong';
}

// record = { goal, cheap: { outcome, costUsd, valid }, strong: { outcome, costUsd } }.
// cheap.valid is false only when the cheaper model answered and the answer failed validate.
const pick = ({ outcome, costUsd }) => ({ outcome, costUsd });
export function policyResult(record, policy) {
  const { cheap, strong } = record;
  if (policy !== 'router') return pick(record[policy]);
  if (isSpatial(record.goal)) return pick(strong);
  if (cheap.valid) return pick(cheap);
  return { outcome: strong.outcome, costUsd: addCost(cheap.costUsd, strong.costUsd) }; // escalated once: both calls are paid
}

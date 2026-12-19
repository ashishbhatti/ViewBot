// node eval.mjs --check  validates fixtures without contacting a provider.
// node --env-file=../viewbot.env eval.mjs  makes 36 billable calls.
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const tiers = ['cheap', 'strong'];
const languages = ['en', 'hi', 'hinglish'];
const file = name => new URL(name, import.meta.url);
const tokens = n => Number.isSafeInteger(n) && n >= 0;

function validBox(b) {
  return Array.isArray(b) && b.length === 4 && b.every(n => tokens(n) && n <= 1000)
    && b[0] < b[2] && b[1] < b[3];
}

export function validateSuite(cases) {
  if (!Array.isArray(cases) || cases.length !== 18) throw Error('Expected 18 cases.');
  const ids = new Set(), targets = new Map();
  for (const {id, image, lang, goal, expect} of cases) {
    if (typeof id !== 'string' || !id || ids.has(id) || !languages.includes(lang)
      || !['open.jpg','wan.jpg','lan.jpg'].includes(image) || typeof goal !== 'string' || !goal.trim()
      || !(expect?.absent === true ? !expect.accept : validBox(expect?.accept))) {
      throw Error('Check the frozen case IDs, languages, images and target regions.');
    }
    ids.add(id);
    const key = image + ':' + (expect.accept?.join(',') ?? 'absent');
    if (!targets.has(key)) targets.set(key, new Set());
    targets.get(key).add(lang);
  }
  if (targets.size !== 6 || [...targets.values()].some(set => set.size !== 3)) {
    throw Error('Each of six targets must have one prompt per language.');
  }
}

async function loadSuite() {
  const raw = await readFile(file('eval/cases.json'));
  const cases = JSON.parse(raw);
  validateSuite(cases);
  const digest = createHash('sha256').update(raw);
  const images = {};
  for (const image of new Set(cases.map(row => row.image))) {
    const data = await readFile(file('assets/' + image));
    if (data[0] !== 255 || data[1] !== 216) throw Error('Expected a JPEG for ' + image);
    images[image] = data.toString('base64');
    digest.update(image).update(data);
  }
  return {cases, images, suiteHash: digest.digest('hex')};
}

// Only the goal, language and test picture go to the provider. An unavailable
// response is a miss, including on an absent-target trial. Never log raw errors.
async function measure(tier, row, jpegBase64, deps) {
  const {goal, lang, expect} = row;
  let result, failed = false;
  try {
    result = await deps.callModel(tier, {goal, lang, jpegBase64});
  } catch (err) {
    failed = true;
    result = {usage: err?.usage};
  }
  const {usage, reply} = result ?? {};
  const metered = tokens(usage?.inTokens) && tokens(usage?.outTokens);
  const price = metered ? deps.cost(tier, usage) : null;
  const trial = {
    outcome: 'missed', status: failed ? 'failed' : 'invalid',
    inTokens: metered ? usage.inTokens : null, outTokens: metered ? usage.outTokens : null,
    costUsd: Number.isFinite(price) && price >= 0 ? price : null
  };
  if (failed || !reply) return trial;
  try {
    deps.validate(reply);
  } catch {
    if (reply.status === 'guide' && !validBox(reply.box)) trial.status = 'bad-box';
    return trial;
  }
  trial.status = reply.status;
  if (reply.status === 'guide') trial.box = reply.box;
  if (reply.status === 'guide' || reply.status === 'ask') trial.outcome = deps.score(reply, expect);
  return trial;
}

function aggregate(rows) {
  const policies = {};
  for (const name of [...tiers, 'router']) {
    const totals = {
      correct: 0, wrong: 0, missed: 0, refused: 0, calls: 0,
      knownSpentUsd: 0, unknownCalls: 0, costUsd: null, perCorrectUsd: null
    };
    for (const row of rows) {
      const used = name === 'router' ? row.route : [name];
      totals[row[used.at(-1)].outcome]++;
      for (const tier of used) {
        totals.calls++;
        const value = row[tier].costUsd;
        if (value == null) totals.unknownCalls++;
        else totals.knownSpentUsd += value;
      }
    }
    if (totals.unknownCalls === 0) {
      totals.costUsd = totals.knownSpentUsd;
      if (totals.correct) totals.perCorrectUsd = totals.costUsd / totals.correct;
    }
    policies[name] = totals;
  }
  return policies;
}

// Preselect all routes before collecting outcomes. Each frozen question starts
// a fresh session. Router cost is a replay of these same two sets of calls.
export async function compare(cases, images, deps, concurrency = 6) {
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 6) {
    throw Error('Choose EVAL_CONCURRENCY between 1 and 6.');
  }
  const rows = cases.map(({id, goal, lang}) => {
    const choice = deps.route({ goal, lang, spentUsd: 0, last: null });
    if (!tiers.includes(choice.route)) throw Error('Unexpected initial route for ' + id);
    return {id, lang, route: [choice.route]};
  });
  const jobs = cases.flatMap((c, i) => tiers.map(tier => async () => {
    rows[i][tier] = await measure(tier, c, images[c.image], deps);
  }));
  for (let i = 0; i < jobs.length; i += concurrency) {
    await Promise.all(jobs.slice(i, i + concurrency).map(job => job()));
  }
  for (const row of rows) {
    if (row.route[0] === 'cheap' && row.cheap.status === 'bad-box') row.route.push('strong');
  }
  const policies = aggregate(rows);
  const byLanguage = Object.fromEntries(languages.map(lang =>
    [lang, aggregate(rows.filter(row => row.lang === lang))]));
  return {
    ranAt: new Date().toISOString(), cases: rows.length, policies, byLanguage,
    method: 'Paired calls with offline policy replay on synthetic router photos',
    modelCalls: jobs.length, rows
  };
}

async function main() {
  const {cases, images, suiteHash} = await loadSuite();
  console.log('Validated %d cases. Fixture SHA-256: %s', cases.length, suiteHash);
  if (process.argv.includes('--check')) return;
  if (process.argv.length > 2) throw Error('Usage: node eval.mjs [--check]');
  if (!process.env.GEMINI_API_KEY) throw Error('Set GEMINI_API_KEY or load a private env file first.');
  const router = await import('./router.mjs');
  const {callModel} = await import('./model.mjs');
  const deps = {...router, callModel};
  for (const key of ['callModel', 'route', 'score', 'cost', 'validate']) {
    if (typeof deps[key] !== 'function') throw Error('Missing integration function: ' + key);
  }
  console.log('Running %d provider calls with no application retries.', cases.length * 2);
  const report = await compare(cases, images, deps, Number(process.env.EVAL_CONCURRENCY ?? 6));
  report.suiteHash = suiteHash;
  report.models = Object.fromEntries(tiers.map(t => [t, router.MODELS?.[t]?.id ?? null]));
  console.table(report.policies);
  if (tiers.some(t => !report.rows.some(row => row[t].status === 'guide'))) {
    throw Error('Both tiers need a valid guide response. No new comparison published.');
  }
  if (tiers.some(t => report.policies[t].unknownCalls)) {
    console.warn('Some usage is unknown. Do not claim savings.');
  }
  // Atomic replacement prevents the demo from reading half a benchmark.
  await mkdir(file('public/'), {recursive:true});
  const temp = file('public/eval-' + process.pid + '.tmp');
  await writeFile(temp, JSON.stringify(report, null, 2) + '\n');
  await rename(temp, file('public/eval.json'));
  console.log('Saved public/eval.json');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(err => {
    console.error('Benchmark stopped:', err.message);
    process.exitCode = 1;
  });
}

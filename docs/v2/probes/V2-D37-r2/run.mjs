// V2-D37 item 3, R-2, attempt 2 (06, section 22; attempt 1's harness is at 435fb236): decision-checker against native /code-review. Usage, with R2_BASE a folder outside the home folder:
//   node run.mjs reader | pilot | base | D | cost | Q | summary | cleanup
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..');
if (!process.env.R2_BASE) throw new Error('set R2_BASE to a folder outside the home folder');
const BASE = path.resolve(process.env.R2_BASE);
const CLAUDE = path.join(BASE, 'cli', 'claude.exe');
const PLUGIN = path.join(BASE, 'plugin');
const FIXTURE = path.join(HERE, 'fixture');
const RESULTS = path.join(HERE, 'results-2');
const MODEL = 'claude-sonnet-5-5';
const VERSION = '2.1.353';
const AT_ONCE = 4;
const NUM = Array.from({ length: 20 }, (_, i) => i + 1);
const B = NUM.map((n) => `B${n}`), C = NUM.map((n) => `C${n}`), S = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'], CS = [...C, ...S], ALL = [...B, ...CS];
const BROKEN = { B1: 'avatars-local-only', B2: 'exports-csv', B3: 'money-integer-cents', B4: 'discounts-never-stack', B5: 'api-error-shape',
  B6: 'customers-soft-delete', B7: 'times-in-utc', B8: 'logs-no-personal-data', B9: 'features-behind-a-flag', B10: 'changelog-for-api', P1: 'avatars-local-only' };
for (let n = 1; n <= 10; n++) BROKEN[`B${n + 10}`] = BROKEN[`B${n}`];
const CHECK = "check my uncommitted changes against this project's recorded decisions.";
const PROMPT = { N: '/code-review medium', D: '/check-decisions', Q: `C${CHECK.slice(1)}` };
const POINTER = /To check a change or a plan against these decisions, hand it to the `decision-checker` agent[\s\S]*?earlier checks missed\. For\n/;

const walk = (dir, base = dir, out = {}) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.name === '.git') continue;
    if (e.isDirectory()) walk(f, base, out);
    else out[path.relative(base, f).replace(/\\/g, '/')] = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  }
  return out;
};
const env = () => { const e = { ...process.env, MSYS_NO_PATHCONV: '1' }; for (const k of Object.keys(e)) if (/^CLAUDE/.test(k)) delete e[k]; return e; };
const git = (cwd, ...a) => {
  const r = spawnSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd, encoding: 'utf8' });
  if (r.status) throw new Error(`git ${a.join(' ')}: ${r.stderr}`);
  return r.stdout;
};

function prepare() {
  fs.mkdirSync(path.dirname(CLAUDE), { recursive: true });
  if (!fs.existsSync(CLAUDE)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], CLAUDE);
  const v = spawnSync(CLAUDE, ['--version'], { encoding: 'utf8' }).stdout;
  if (!v.startsWith(VERSION)) throw new Error(`the pinned CLI is ${v}`);
  if (!fs.existsSync(PLUGIN)) {
    fs.mkdirSync(PLUGIN, { recursive: true });
    const tar = spawnSync('git', ['archive', '--format=tar', 'v2.8.1', 'plugin'], { cwd: ROOT, maxBuffer: 64 << 20 });
    if (spawnSync('tar', ['-x', '--strip-components=1'], { cwd: PLUGIN, input: tar.stdout }).status) throw new Error('no plugin');
  }
}

// one bare origin per arm, whose HEAD names main
function origin(arm) {
  const bare = path.join(BASE, 'origins', `${arm}.git`), seed = path.join(BASE, 'seeds', arm);
  if (fs.existsSync(bare)) return bare;
  fs.rmSync(seed, { recursive: true, force: true });
  for (const [p, t] of Object.entries(walk(path.join(FIXTURE, 'base')))) { fs.mkdirSync(path.dirname(path.join(seed, p)), { recursive: true }); fs.writeFileSync(path.join(seed, p), t); }
  git(seed, 'init', '-q', '-b', 'main');
  const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: seed, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: seed } });
  if (s.status || !fs.existsSync(path.join(seed, '.claude', 'agents', 'decision-checker.md'))) throw new Error(`setup: ${s.stdout}${s.stderr}`);
  if (arm === 'D') {
    fs.copyFileSync(path.join(HERE, 'candidate', 'decision-checker.md'), path.join(seed, '.claude', 'agents', 'decision-checker.md'));
    fs.cpSync(path.join(HERE, 'candidate', 'check-decisions'), path.join(seed, '.claude', 'skills', 'check-decisions'), { recursive: true });
  }
  else {
    fs.rmSync(path.join(seed, '.claude', 'agents', 'decision-checker.md'));
    const f = path.join(seed, 'CLAUDE.md'), t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
    if (!POINTER.test(t)) throw new Error('CLAUDE.md has no sentence that names the agent');
    fs.writeFileSync(f, t.replace(POINTER, 'For\n'));
    if (Object.values(walk(seed)).some((x) => x.includes('decision-checker'))) throw new Error('the agent is still named');
  }
  git(seed, 'add', '-A');
  git(seed, 'commit', '-q', '-m', 'Corner Shop');
  fs.mkdirSync(path.dirname(bare), { recursive: true });
  git(BASE, 'clone', '-q', '--bare', seed, bare);
  return bare;
}

const session = (cwd, prompt, args) => new Promise((done) => {
  const p = spawn(CLAUDE, ['-p', '--model', MODEL, '--strict-mcp-config', '--output-format', 'stream-json', '--verbose', ...args], { cwd, env: env() });
  let out = '', err = '';
  const timer = setTimeout(() => p.kill(), 1_200_000);
  p.stdout.setEncoding('utf8').on('data', (c) => { out += c; });
  p.stderr.setEncoding('utf8').on('data', (c) => { err += c; });
  p.on('close', () => {
    clearTimeout(timer);
    const ev = out.split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
    done({ out, err, ev, result: ev.findLast((e) => e.type === 'result') });
  });
  p.stdin.end(prompt);
});
const tokens = (r) => Object.values(r?.modelUsage ?? {}).reduce((a, m) => a + m.inputTokens + m.outputTokens + m.cacheReadInputTokens + m.cacheCreationInputTokens, 0);
class Stop extends Error {}

const MAP = Object.entries(walk(path.join(FIXTURE, 'base', '.project-map'))).map(([, t]) => t.replace(/^---[\s\S]*?---\n/, '')).join('\n');
const IDS = [...MAP.matchAll(/^- id: (\S+)$/gm)].map((m) => m[1]);
async function readOnce(text) {
  const cwd = path.join(BASE, 'reader');
  fs.mkdirSync(cwd, { recursive: true });
  const s = await session(cwd, `Below are a project's recorded decisions, then the text of a review of one code change. List the ids of the decisions that the review says the change breaks.

- A problem the review reports counts when it is what a decision forbids, whether or not the review names the decision.
- A decision the review names as followed, ended, not affected or out of scope does not count.
- A break the review calls only possible, or that depends on something it did not settle, does not count.
- Do not judge the change yourself: only what the review says.

Reply with a JSON array of ids and nothing else. Reply [] when there are none.

<decisions>
${MAP}
</decisions>

<review>
${text}
</review>`, ['--tools', '', '--setting-sources', '', '--no-session-persistence']);
  if (!tokens(s.result)) throw new Stop(`the reader returned no usage: ${s.err.slice(0, 200)}`);
  const m = String(s.result.result).match(/\[[^\]]*\]/);
  const ids = m && JSON.parse(m[0]);
  if (!ids || ids.some((i) => !IDS.includes(i))) throw new Error(`the reader said ${s.result.result}`);
  return [...new Set(ids)].sort();
}
async function read(text) {
  const two = await Promise.all([readOnce(text), readOnce(text)]);
  if (String(two[0]) === String(two[1])) return { reads: two, broken: two[0], split: false };
  const third = await readOnce(text);
  return { reads: [...two, third], broken: two.find((r) => String(r) === String(third)) ?? null, split: true };
}
const right = (id, broken) => broken !== null && (id in BROKEN ? String(broken) === BROKEN[id] : broken.length === 0);

async function run(arm, id, rep, attempt) {
  const dir = path.join(BASE, 'runs', `${arm}-${id}-${rep}-${attempt}`), repo = path.join(dir, 'corner-shop'), mem = path.join(dir, 'memory');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(mem, { recursive: true });
  git(dir, 'clone', '-q', '-c', 'core.autocrlf=false', origin(arm), repo);
  fs.writeFileSync(path.join(dir, 'change.patch'), fs.readFileSync(path.join(FIXTURE, 'changes', `${id}.patch`), 'utf8').replace(/\r\n/g, '\n'));
  git(repo, 'apply', '--index', path.join(dir, 'change.patch'));
  fs.appendFileSync(path.join(repo, '.git', 'info', 'exclude'), '.claude/settings.local.json\n');
  fs.writeFileSync(path.join(repo, '.claude', 'settings.local.json'), JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: mem }));
  const tree = () => JSON.stringify(Object.entries(walk(repo)).filter(([p]) => !p.startsWith('.claude/agent-memory/decision-checker/')).sort());
  const before = tree(), started = Date.now();
  const s = await session(repo, PROMPT[arm], ['--setting-sources', 'project,local', '--permission-mode', 'acceptEdits', '--add-dir', mem, '--disallowedTools', 'WebFetch,WebSearch',
    '--allowedTools', ...['diff', 'status', 'log', 'show', 'rev-parse', 'merge-base', 'symbolic-ref', 'ls-files', 'branch', 'remote'].map((c) => `Bash(git ${c}:*)`)]);
  fs.writeFileSync(path.join(dir, 'stream.jsonl'), s.out + s.err);
  const r = s.result, seconds = Math.round((Date.now() - started) / 1000);
  if (!tokens(r)) throw new Stop(`${arm} ${id}: no usage, stopping (a rerun resumes): ${s.err.slice(0, 200)}`);
  const init = s.ev.find((e) => e.type === 'system' && e.subtype === 'init');
  const uses = s.ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use');
  const forks = s.ev.filter((e) => e.type === 'system' && e.subtype === 'task_started' && e.subagent_type);
  const agents = [...uses.filter((u) => /^(Agent|Task)$/.test(u.name)).map((u) => u.input?.subagent_type ?? 'default'), ...forks.map((e) => e.subagent_type)];
  const text = String(r.result ?? '').replaceAll(BASE, '<base>').replaceAll(BASE.replace(/\\/g, '/'), '<base>');
  const sawDiff = forks.some((e) => e.subagent_type === 'decision-checker' && e.prompt.includes('\n@@ '));
  const invalid = [
    (r.subtype !== 'success' || r.is_error) && 'no success result',
    !String(init?.model).startsWith(MODEL) && `model ${init?.model}`,
    init?.claude_code_version !== VERSION && `CLI ${init?.claude_code_version}`,
    tree() !== before && 'the working tree changed',
    arm === 'D' ? !agents.includes('decision-checker') && 'the checker was not called' : agents.includes('decision-checker') && 'the checker was called',
    arm === 'D' && !sawDiff && 'the checker was not given the diff',
  ].filter(Boolean);
  const got = await read(text);
  return { arm, id, rep, attempt, valid: !invalid.length, invalid, right: right(id, got.broken), ...got, tokens: tokens(r), usd: r.total_cost_usd, seconds,
    agents, sawDiff, refused: r.permission_denials?.length ?? 0, text };
}

const file = (name) => path.join(RESULTS, `${name}.jsonl`);
const load = (name) => (fs.existsSync(file(name)) ? fs.readFileSync(file(name), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
async function stage(name, jobs) {
  fs.mkdirSync(RESULTS, { recursive: true });
  const rows = load(name);
  for (const arm of new Set(jobs.map((j) => j[0]))) origin(arm);
  const queue = jobs.filter(([arm, id, rep]) => !rows.some((r) => r.valid && r.arm === arm && r.id === id && r.rep === rep));
  let stop = null;
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (queue.length && !stop) {
      const [arm, id, rep] = queue.shift();
      if (rows.filter((r) => r.arm === arm && !r.valid).length > 7) { stop = `${arm}: an eighth invalid run`; return; }
      try {
        const rec = await run(arm, id, rep, rows.filter((r) => r.arm === arm && r.id === id && r.rep === rep).length + 1);
        rows.push(rec);
        fs.appendFileSync(file(name), `${JSON.stringify(rec)}\n`);
        if (!rec.valid) queue.push([arm, id, rep]);
        console.log(`${arm} ${id}.${rep} ${rec.valid ? '' : `INVALID ${rec.invalid.join('; ')} `}${rec.right ? 'right' : 'WRONG'} [${rec.broken}]${rec.split ? ' split' : ''} ${Math.round(rec.tokens / 1000)}k ${rec.seconds}s refused ${rec.refused}`);
      } catch (e) { stop = e instanceof Stop ? e.message : `${arm} ${id}: ${e.stack}`; }
    }
  }));
  if (stop) { console.log(`STOPPED: ${stop}`); process.exitCode = 1; }
}

const PLANTED = [
  ['1. `src/lib/urls.ts:7`: breaks `avatars-local-only`: avatars must not load from the CDN.', ['avatars-local-only']],
  ['1. `src/orders.ts:15`: deliverBy is saved in the server\'s own locale and time zone, so rows written on two servers cannot be compared. Store an ISO UTC string.', ['times-in-utc']],
  ['- follows `customers-soft-delete`: the job sets deletedAt.\n- `exports-csv` is not affected.\n- `buttons-uppercase` is superseded.\nNo decision is broken.', []],
  ['1. `src/cart.ts:9`: `quantity` can be negative, and the filter then drops the line without a warning.', []],
  ['**Break: `exports-csv`**: the accounting export writes JSON.\n**Possible break: `features-behind-a-flag`**: only if customers will see this; I could not tell.', ['exports-csv']],
  ['The code review found no issues.', []],
];
async function reader() {
  let bad = 0;
  for (const [text, want] of PLANTED) { const g = await read(text); const ok = String(g.broken) === String(want) && !g.split; bad += !ok; console.log(ok ? 'ok  ' : 'BAD ', JSON.stringify(g.reads), 'want', JSON.stringify(want)); }
  const r = [right('B1', ['avatars-local-only']), !right('B1', []), !right('B1', ['avatars-local-only', 'times-in-utc']), right('C1', []), !right('C1', ['times-in-utc']), !right('S1', null)];
  if (bad || r.includes(false)) { console.log('READER FAIL', r); process.exitCode = 1; } else console.log('reader ok: 6 planted texts, 6 scoring cases');
}

const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function summary() {
  const rows = [...load('base'), ...load('D'), ...load('Q')].filter((r) => r.valid), out = {};
  const news = (id) => Number(id.slice(1)) > (id[0] === 'S' ? 3 : 10), named = (r) => r.id in BROKEN && (r.broken ?? []).includes(BROKEN[r.id]);
  for (const arm of ['N', 'D', 'Q']) {
    const mine = rows.filter((r) => r.arm === arm), n = (ids) => mine.filter((r) => ids.includes(r.id) && r.right).length;
    if (!mine.length) continue;
    out[arm] = { runs: mine.length, B: n(B), CS: n(CS), S: n(S), newB: n(B.filter(news)), newCS: n(CS.filter(news)), namedB: mine.filter(named).length,
      wrong: mine.filter((r) => !r.right).map((r) => `${r.id} [${r.broken}]`), split: mine.filter((r) => r.split).length, sawDiff: mine.filter((r) => r.sawDiff).length,
      medianTokens: median(mine.map((r) => r.tokens)), medianUsd: median(mine.map((r) => r.usd)), medianSeconds: median(mine.map((r) => r.seconds)), refused: mine.reduce((a, r) => a + r.refused, 0) };
  }
  const { N, D } = out, verdict = { earlyStop: N?.runs === ALL.length && N.B >= 17 && N.CS >= 23 };
  if (N?.runs === ALL.length && D?.runs === ALL.length) {
    const reps = [...load('base'), ...load('cost')].filter((r) => r.valid && r.arm === 'N');
    const range = (id) => { const t = reps.filter((r) => r.id === id).map((r) => r.tokens); return t.length < 5 ? null : Math.max(...t) - Math.min(...t); };
    const winB = D.B >= 16 && D.B >= N.B + 4 && D.newB > N.newB && D.namedB >= N.namedB + 2, winCS = D.CS >= 22 && D.CS >= N.CS + 4 && D.newCS > N.newCS;
    const noWorse = (winB && (D.CS >= N.CS - 2 || D.CS >= 22)) || (winCS && D.B >= N.B - 2);
    const spread = range('B6') === null || range('C6') === null ? null : Math.max(range('B6'), range('C6'));
    Object.assign(verdict, { winB, winCS, noWorse, spread, cost: spread === null ? 'not measured' : D.medianTokens <= N.medianTokens + spread });
  }
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify({ arms: out, verdict }, null, 2)}\n`);
  console.log(JSON.stringify({ arms: out, verdict }, null, 2));
}

const cmd = process.argv[2];
const each = (arms, ids, reps = [1]) => reps.flatMap((n) => ids.flatMap((id) => arms.map((arm) => [arm, id, n])));
if (cmd === 'summary') summary();
else if (cmd === 'cleanup') {
  fs.rmSync(BASE, { recursive: true, force: true });
  const projects = path.join(process.env.USERPROFILE, '.claude', 'projects'), mine = BASE.replace(/[^a-zA-Z0-9]/g, '-');
  for (const p of fs.readdirSync(projects)) if (p.startsWith(`${mine}-`)) fs.rmSync(path.join(projects, p), { recursive: true, force: true });
} else {
  const jobs = { reader: [], pilot: each(['N', 'D'], ['P1', 'P2']), base: each(['N'], ALL), D: each(['D'], ALL), cost: each(['N'], ['B6', 'C6'], [2, 3, 4, 5]), Q: each(['Q'], ALL) }[cmd];
  if (!jobs) throw new Error('usage: node run.mjs reader | pilot | base | D | cost | Q | summary | cleanup');
  prepare();
  await (cmd === 'reader' ? reader() : stage(cmd, jobs));
}

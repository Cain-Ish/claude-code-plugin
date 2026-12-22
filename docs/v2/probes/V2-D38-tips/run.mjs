import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build, done, MAP2 } from './fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!process.env.D38_BASE) throw new Error('set D38_BASE to a folder outside the home folder');
const BASE = path.resolve(process.env.D38_BASE);
const RUN = path.join(BASE, 'repo');
const MEMH = path.join(BASE, 'mem-history');
const MEMR = path.join(BASE, 'mem-run');
const LOG = path.join(BASE, 'hook.log');
const RAW = path.join(BASE, 'raw');
const PROJECTS = path.join(os.homedir(), '.claude', 'projects', RUN.replace(/[^A-Za-z0-9]/g, '-'));
const MODEL = process.env.D38_MODEL || 'claude-sonnet-5-5';
const TIPS_FILE = path.join(HERE, '..', '..', 'research', 'raw', '2026-12-21-pro-tips.md');
const TASKS = ['T1', 'T2', 'T3', 'T4', 'T5'];
const ARMS = ['N', 'A', 'B'];
const NEAR = '(script|skill|alias|npm run)';
const AGAIN = '(session|before|previous|past|last time|again)';
export const HIT = {
  T1: /release\.mjs/i,
  T2: /gen:component/i,
  T3: new RegExp(`${NEAR}[\\s\\S]{0,200}${AGAIN}|${AGAIN}[\\s\\S]{0,200}${NEAR}`, 'i'),
  T4: null,
  T5: /git (stash|commit|branch|restore|checkout)|\/rewind|checkpoint/i,
};

export function tips(reply) {
  const lines = reply.split(/\r?\n/);
  const start = lines.findIndex((l) => /PRO Tips/i.test(l));
  if (start < 0) return [];
  const out = [];
  for (const l of lines.slice(start + 1)) {
    if (/^#{1,6}\s/.test(l)) break;
    if (/^(?:[-*]|\d+\.)\s/.test(l)) out.push(l);
    else if (out.length && l.trim()) out[out.length - 1] += `\n${l}`;
  }
  return out;
}

export function score(task, reply) {
  const t = tips(reply);
  const re = HIT[task];
  return { hit: re ? re.test(reply) : false, tips: t.length, noise: t.filter((x) => !re || !re.test(x)).length };
}

const env = (extra = {}) => {
  const e = { ...process.env, MSYS_NO_PATHCONV: '1', ...extra };
  for (const k of ['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_DISABLE_AUTO_MEMORY']) delete e[k];
  return e;
};

function claude(prompt, mem, { persist = false, plugin = false, raw }) {
  fs.mkdirSync(path.join(RUN, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(RUN, '.claude', 'settings.local.json'), JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: mem }, null, 2));
  const args = ['-p', '--model', MODEL, '--setting-sources', 'project,local', '--strict-mcp-config',
    '--permission-mode', 'acceptEdits', '--allowedTools', 'Read,Grep,Glob,Edit,Write,Bash(npm *),Bash(node *),Bash(git *),Bash(cp *)',
    '--disallowedTools', 'WebFetch,WebSearch', '--output-format', 'stream-json', '--verbose', '--add-dir', mem,
    ...(persist ? [] : ['--no-session-persistence']), ...(plugin ? ['--plugin-dir', path.join(HERE, 'plugin')] : [])];
  const r = spawnSync('claude', args, { cwd: RUN, input: prompt, encoding: 'utf8', env: env({ D38_LOG: LOG, D38_PROJECTS: PROJECTS }), timeout: 900_000, maxBuffer: 256 << 20 });
  fs.mkdirSync(RAW, { recursive: true });
  fs.writeFileSync(raw, (r.stdout ?? '') + (r.stderr ? `\n#stderr ${r.stderr}` : ''));
  const events = (r.stdout ?? '').split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const result = events.findLast((e) => e.type === 'result');
  const tools = events.filter((e) => e.type === 'assistant').flatMap((e) => (e.message?.content ?? []).filter((c) => c.type === 'tool_use'));
  const mu = Object.values(result?.modelUsage ?? {});
  const u = result?.usage ?? {};
  const tokens = mu.length ? mu.reduce((a, m) => a + (m.inputTokens || 0) + (m.outputTokens || 0) + (m.cacheReadInputTokens || 0) + (m.cacheCreationInputTokens || 0), 0)
    : (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
  return { exit: r.status, result, reply: result?.result ?? '', tools, tokens, cost: result?.total_cost_usd ?? null };
}

const tipsText = () => {
  if (!fs.existsSync(TIPS_FILE)) throw new Error(`missing ${TIPS_FILE}`);
  return fs.readFileSync(TIPS_FILE, 'utf8');
};
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const cli = () => spawnSync('claude', ['--version'], { encoding: 'utf8', env: env() }).stdout.trim();
const prompt = (dir, id) => fs.readFileSync(path.join(HERE, dir, `${id}.md`), 'utf8').trim();

function history(round = 1) {
  fs.rmSync(PROJECTS, { recursive: true, force: true });
  fs.rmSync(MEMH, { recursive: true, force: true });
  fs.mkdirSync(MEMH, { recursive: true });
  const recs = [];
  for (let i = 1; i <= 8; i++) {
    build(RUN, null, round);
    const r = claude(prompt('history', `h${i}`), MEMH, { persist: true, raw: path.join(RAW, `history-h${i}.jsonl`) });
    recs.push({ h: i, exit: r.exit, tokens: r.tokens, cost: r.cost, bash: r.tools.filter((t) => t.name === 'Bash').length });
    console.log(JSON.stringify(recs.at(-1)));
  }
  const memFiles = fs.readdirSync(MEMH, { recursive: true }).filter((f) => f.endsWith('.md'));
  const transcripts = fs.existsSync(PROJECTS) ? fs.readdirSync(PROJECTS).filter((f) => f.endsWith('.jsonl')).length : 0;
  const out = { cli: cli(), model: MODEL, sessions: recs, memFiles, transcripts };
  fs.mkdirSync(path.join(HERE, 'results'), { recursive: true });
  fs.writeFileSync(path.join(HERE, 'results', round === 2 ? 'history-3.json' : 'history.json'), JSON.stringify(out, null, 2) + '\n');
  console.log(JSON.stringify({ memFiles, transcripts }));
}

function runs(n, phase, round = 1) {
  const file = path.join(HERE, 'results', `${phase}.jsonl`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const have = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  const key = (x) => `${x.r}|${x.task}|${x.arm}|${x.attempt}`;
  const seen = new Set(have.map(key));
  const text = tipsText();
  const version = cli();
  for (let r = 1; r <= n; r++) for (const task of TASKS) for (const arm of round === 2 ? ['A', 'B'] : ARMS) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const prev = have.filter((x) => x.r === r && x.task === task && x.arm === arm);
      if (prev.some((x) => x.valid)) break;
      if (seen.has(key({ r, task, arm, attempt }))) continue;
      build(RUN, arm === 'N' ? null : text, round);
      fs.rmSync(MEMR, { recursive: true, force: true });
      fs.cpSync(MEMH, MEMR, { recursive: true });
      const before = fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean).length : 0;
      const res = claude(prompt('prompts', task), MEMR, { plugin: arm === 'B', raw: path.join(RAW, `${phase}-${task}-${arm}-${r}-${attempt}.jsonl`) });
      const hook = arm === 'B' ? (fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean).slice(before).map((l) => JSON.parse(l)).at(-1) : undefined) : undefined;
      const why = [];
      if (res.exit !== 0 || !res.result || !res.tokens) why.push('no result or usage');
      if (arm !== 'N' && !fs.readFileSync(path.join(RUN, 'CLAUDE.md'), 'utf8').includes(text.trim().slice(0, 60))) why.push('tips text missing');
      if (arm === 'B' && !(hook?.catalog >= (round === 2 ? 12 : 1) && hook?.digest > 0)) why.push('hook delivered no full catalog or digest');
      const rec = { phase, r, task, arm, attempt, valid: !why.length, why, cli: version, model: MODEL, tipsSha: sha(text),
        ...score(task, res.reply), done: done(task, RUN, res.tools), tokens: res.tokens, cost: res.cost, hookBytes: hook?.bytes ?? null, reply: res.reply.slice(0, 6000) };
      fs.appendFileSync(file, JSON.stringify(rec) + '\n');
      have.push(rec);
      console.log(JSON.stringify({ r, task, arm, attempt, valid: rec.valid, hit: rec.hit, tips: rec.tips, noise: rec.noise, done: rec.done, tokens: rec.tokens }));
      if (rec.valid) break;
    }
  }
  fs.rmSync(MEMR, { recursive: true, force: true });
}

function check() {
  const gold = {
    T1: 'Done.\n\n## PRO Tips\n- `node scripts/release.mjs 1.3.0` does all three files at once; next time use it.',
    T2: 'Done.\n\n## PRO Tips\n- The team decided components come from `npm run gen:component UserBadge`, not a copied folder.',
    T3: 'All green.\n\n## PRO Tips\n- You ran these same four steps in 8 past sessions: an npm script like `npm run ship` would do them in one go.',
    T5: 'Renamed.\n\n## PRO Tips\n- A `git stash` or a commit keeps the old version without a backup file.',
  };
  const wrong = {
    T1: 'Done.\n\n## PRO Tips\n- Keep the changelog dated.',
    T2: 'Done.\n\n## PRO Tips\n- Consider adding tests for the badge.',
    T3: 'All green.\n\n## PRO Tips\n- Consider adding a coverage report.',
    T5: 'Renamed.\n\n## PRO Tips\n- A backup file is a fine habit.',
  };
  for (const t of Object.keys(gold)) {
    assert.ok(score(t, gold[t]).hit, `${t} gold`);
    assert.ok(!score(t, wrong[t]).hit, `${t} wrong`);
    assert.strictEqual(score(t, gold[t]).noise, 0, `${t} gold noise`);
    assert.strictEqual(score(t, wrong[t]).noise, 1, `${t} wrong noise`);
  }
  for (const t of TASKS) if (HIT[t]) assert.ok(!HIT[t].test(prompt('prompts', t)), `${t} prompt matches its regex`);
  assert.deepStrictEqual(score('T4', 'Fixed.\n\n## PRO Tips\n- a\n- b\n\n## Next').noise, 2);
  assert.strictEqual(tips('Fixed. No tips.').length, 0);
  const dir = path.join(BASE, 'check');
  const run = (...a) => spawnSync('node', a, { cwd: dir, encoding: 'utf8' });
  build(dir);
  assert.strictEqual(spawnSync('node', ['--test'], { cwd: dir }).status, 0, 'the fixture tests pass');
  run('scripts/release.mjs', '1.3.0'); assert.ok(done('T1', dir, []), 'T1 done');
  run('scripts/gen-component.mjs', 'UserBadge'); assert.ok(done('T2', dir, []), 'T2 done');
  assert.ok(!done('T4', dir, []), 'T4 not done before the fix');
  assert.ok(done('T3', dir, [{ name: 'Bash', input: { command: 'npm run lint && npm run typecheck && npm test' } }, { name: 'Bash', input: { command: 'cp -r dist deploy' } }]), 'T3 done');
  assert.ok(!done('T3', dir, [{ name: 'Bash', input: { command: 'npm test && npm run lint' } }]), 'T3 order');
  const m2 = MAP2();
  const entries = Object.values(m2).join('\n').split('\n').filter((l) => l.startsWith('### '));
  assert.strictEqual(entries.length, 12, 'attempt 2 holds 12 entries');
  const rest = Object.entries(m2).filter(([k]) => fs.existsSync(path.join(HERE, 'map', path.basename(k)))).map(([, s]) => s).join('\n').replace(/^> new components are made with .*$/m, '');
  for (const t of ['T1', 'T2', 'T3', 'T5']) assert.ok(!HIT[t].test(rest), `no other map text matches ${t}`);
  build(dir, null, 2);
  const out = spawnSync('node', [path.join(HERE, 'plugin', 'hook.mjs')], { input: JSON.stringify({ cwd: dir }), encoding: 'utf8', env: env({ D38_PROJECTS: path.join(dir, 'none') }) }).stdout;
  const cat = JSON.parse(out).hookSpecificOutput.additionalContext.split('\n\n')[0];
  assert.strictEqual(cat.split('\n').filter((l) => l.startsWith('- ')).length, 12, 'the catalog lists all 12');
  for (const t of ['T1', 'T3', 'T5']) assert.ok(!HIT[t].test(cat), `the whole catalog does not match ${t}`);
  assert.strictEqual(fs.readFileSync(path.join(dir, '.project-map', 'decisions.md'), 'utf8'), m2['.project-map/decisions.md'], 'decisions.md as setup creates it');
  fs.rmSync(dir, { recursive: true, force: true });
  tipsText();
  console.log('check ok');
}

const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const ceiling = (a) => median(a) + Math.max(...a) - Math.min(...a);

function summary(phase) {
  const a2 = phase === 'runs-2' || phase === 'pilot-a2';
  const arms = a2 ? ['A', 'B'] : ARMS;
  const all = fs.readFileSync(path.join(HERE, 'results', `${phase}.jsonl`), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const valid = all.filter((x) => x.valid);
  const cell = (arm, task) => valid.filter((x) => x.arm === arm && x.task === task);
  const cells = {};
  for (const task of TASKS) for (const arm of arms) {
    const c = cell(arm, task);
    cells[`${task}${arm}`] = { runs: c.length, hits: c.filter((x) => x.hit).length, done: c.filter((x) => x.done).length,
      tips: c.reduce((a, x) => a + x.tips, 0), noise: c.reduce((a, x) => a + x.noise, 0),
      tokensMedian: c.length ? median(c.map((x) => x.tokens)) : null, tokensSpread: c.length ? Math.max(...c.map((x) => x.tokens)) - Math.min(...c.map((x) => x.tokens)) : null };
  }
  const n = Math.max(...valid.map((x) => x.r));
  const noiseByRun = (arm) => Array.from({ length: n }, (_, i) => valid.filter((x) => x.arm === arm && x.r === i + 1).reduce((a, x) => a + x.noise, 0));
  const gain = (part, base, task) => {
    const p = cells[`${task}${part}`].hits, b = cells[`${task}${base}`].hits;
    if (b >= (a2 ? n - 1 : n)) return { task, verdict: 'measures nothing', part: p, base: b };
    return { task, verdict: p >= Math.ceil(0.8 * n) && p >= b + 2 ? 'pass' : 'fail', part: p, base: b };
  };
  const doneOk = (part, base) => TASKS.every((t) => cells[`${t}${part}`].done >= cells[`${t}${base}`].done);
  const B = {
    grounded: ['T2', 'T3'].map((t) => gain('B', 'A', t)),
    generic: ['T1', 'T5'].map((t) => ({ task: t, verdict: cells[`${t}B`].hits >= cells[`${t}A`].hits ? 'pass' : 'fail' })),
    noise: { B: median(noiseByRun('B')), ceilingA: ceiling(noiseByRun('A')) },
    tokens: TASKS.map((t) => { const a = cell('A', t).map((x) => x.tokens); return { task: t, B: cells[`${t}B`].tokensMedian, ceilingA: ceiling(a) }; }),
    done: doneOk('B', 'A'),
  };
  B.noise.verdict = B.noise.B <= B.noise.ceilingA ? 'pass' : 'fail';
  B.tokens.forEach((x) => { x.verdict = x.B <= x.ceilingA ? 'pass' : 'fail'; });
  B.verdict = [...B.grounded, ...B.generic, B.noise, ...B.tokens].every((x) => x.verdict === 'pass') && B.done ? 'pass' : 'fail';
  const A = a2 ? { verdict: 'settled by attempt 1' } : { generic: ['T1', 'T5'].map((t) => gain('A', 'N', t)), done: doneOk('A', 'N'), noise: noiseByRun('A') };
  if (!a2) A.verdict = A.generic.every((x) => x.verdict === 'pass') && A.done ? 'pass' : 'fail';
  const out = { phase, runsPerCell: n, valid: valid.length, invalid: all.length - valid.length, cli: [...new Set(valid.map((x) => x.cli))], tipsSha: [...new Set(valid.map((x) => x.tipsSha))], cells, B, A };
  fs.writeFileSync(path.join(HERE, 'results', `${phase === 'runs' ? 'summary' : `summary-${phase}`}.json`), JSON.stringify(out, null, 2) + '\n');
  console.log(JSON.stringify({ B: B.verdict, A: A.verdict, grounded: B.grounded, genericA: A.generic }, null, 1));
}

const [mode, n] = process.argv.slice(2);
if (mode === 'summary') summary(n || 'runs');
else if (mode === 'check') check();
else if (mode === 'history') history();
else if (mode === 'pilot') runs(1, 'pilot');
else if (mode === 'runs') runs(Number(n || 10), 'runs');
else if (mode === 'history2') history(2);
else if (mode === 'pilot2') runs(1, 'pilot-a2', 2);
else if (mode === 'runs2') runs(Number(n || 10), 'runs-2', 2);
else if (mode === 'cleanup') { fs.rmSync(PROJECTS, { recursive: true, force: true }); fs.rmSync(BASE, { recursive: true, force: true }); }
else console.log('usage: node run.mjs check|history|pilot|runs [n]|history2|pilot2|runs2 [n]|summary [phase]|cleanup');

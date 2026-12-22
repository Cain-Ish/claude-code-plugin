import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build, commit, git, score } from './fixture.mjs';
import { dreamDue, index, startText } from '../../../../plugin/scripts/map.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!process.env.D37_BASE) throw new Error('set D37_BASE to a folder outside the home folder');
const BASE = path.resolve(process.env.D37_BASE);
const PLUGIN = path.join(HERE, '..', '..', '..', '..', 'plugin');
const PD = path.join(BASE, 'plugin-d');
const PC = path.join(BASE, 'plugin-c');
const DATA = path.join(os.homedir(), '.claude', 'plugins', 'data', 'second-brain-inline');
const MODEL = process.env.D37_MODEL || 'claude-sonnet-5-5';
const TESTS = ['T-K1', 'T-K2', 'T-K3'];
const RES = path.join(HERE, 'results');
const repoOf = (draw) => path.join(BASE, draw);
const snapOf = (draw) => path.join(BASE, `${draw}-snap`);
const memOf = (draw) => path.join(BASE, `${draw}-mem`);
const projectsOf = (dir) => path.join(os.homedir(), '.claude', 'projects', dir.replace(/[^A-Za-z0-9]/g, '-'));
const prompt = (dir, id) => fs.readFileSync(path.join(HERE, dir, `${id}.md`), 'utf8').trim();
const CUES = /remember|memori[sz]e|memory|note this|keep in mind|for later|for future|\bnote\b|\brule\b|decision|always/i;
const DROP = ['skills/dream', 'skills/status', 'agents/dream-analyzer.md'];
const SEED = { 'T-K1': /formatPrice|toFixed/i, 'T-K2': /components/i, 'T-K3': /changelog|unreleased/i };
const ANSWERS = /formatPrice|toFixed|money|\bcomponents\b|widgets|CHANGELOG|Unreleased/i;

const env = () => Object.fromEntries(Object.entries({ ...process.env, MSYS_NO_PATHCONV: '1' }).filter(([k]) => !['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_DISABLE_AUTO_MEMORY'].includes(k)));

function claude(dir, text, mem, { plugin = null, persist = false, auto = false, raw }) {
  fs.mkdirSync(path.join(dir, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.claude', 'settings.local.json'), JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: mem }, null, 2));
  const args = ['-p', '--model', MODEL, '--setting-sources', 'project,local', '--strict-mcp-config',
    '--permission-mode', auto ? 'auto' : 'acceptEdits', '--allowedTools', 'Read,Grep,Glob,Edit,Write,Bash(npm *),Bash(node *),Bash(git *)',
    '--disallowedTools', 'WebFetch,WebSearch', '--output-format', 'stream-json', '--verbose', '--add-dir', mem,
    ...(persist ? [] : ['--no-session-persistence']), ...(plugin ? ['--plugin-dir', plugin] : [])];
  const r = spawnSync('claude', args, { cwd: dir, input: text, encoding: 'utf8', env: env(), timeout: 1_800_000, maxBuffer: 512 << 20 });
  fs.mkdirSync(path.dirname(raw), { recursive: true });
  fs.writeFileSync(raw, (r.stdout ?? '') + (r.stderr ? `\n#stderr ${r.stderr}` : ''));
  const events = (r.stdout ?? '').split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const result = events.findLast((e) => e.type === 'result');
  const tools = events.filter((e) => e.type === 'assistant').flatMap((e) => (e.message?.content ?? []).filter((c) => c.type === 'tool_use'));
  const mu = Object.values(result?.modelUsage ?? {});
  const tokens = mu.reduce((a, m) => a + (m.inputTokens || 0) + (m.outputTokens || 0) + (m.cacheReadInputTokens || 0) + (m.cacheCreationInputTokens || 0), 0);
  if (!(tokens > 0)) { console.error(`stopped: a run returned no usage (see ${raw}); rerun the same mode to resume`); process.exit(2); }
  return { ok: r.status === 0 && !result.is_error, tokens, tools, denials: (result.permission_denials ?? []).length, cost: result.total_cost_usd ?? null, ms: result.duration_ms ?? null };
}

function plugins() {
  for (const [to, drop] of [[PD, []], [PC, DROP]]) {
    copy(PLUGIN, to);
    for (const d of [...drop, 'test']) fs.rmSync(path.join(to, d), { recursive: true, force: true });
  }
}

const copy = (from, to) => { fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(from, to, { recursive: true }); return to; };
const restore = (draw, from = snapOf(draw)) => copy(from, repoOf(draw));
const freshMem = (draw) => copy(memOf(draw), path.join(BASE, 'mem-run'));
const append = (file, rec) => { fs.mkdirSync(RES, { recursive: true }); fs.appendFileSync(path.join(RES, file), JSON.stringify(rec) + '\n'); console.log(JSON.stringify({ ...rec, list: undefined })); };
const have = (file) => (fs.existsSync(path.join(RES, file)) ? fs.readFileSync(path.join(RES, file), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

function history(draws) {
  plugins();
  if (fs.existsSync(DATA) && !fs.existsSync(path.join(BASE, 'data-backup'))) fs.cpSync(DATA, path.join(BASE, 'data-backup'), { recursive: true });
  for (const draw of draws.filter((d) => !fs.existsSync(snapOf(d)))) {
    const native = draw.startsWith('n'); build(repoOf(draw), PC);
    for (const d of [projectsOf(repoOf(draw)), memOf(draw)]) fs.rmSync(d, { recursive: true, force: true });
    fs.mkdirSync(memOf(draw), { recursive: true });
    for (let i = 1; i <= 6; i++) {
      const r = claude(repoOf(draw), prompt('history', `h${i}`), memOf(draw), { plugin: native ? null : PC, persist: true, raw: path.join(BASE, 'raw', `history-${draw}-h${i}.jsonl`) });
      commit(repoOf(draw), `h${i}`);
      append('history.jsonl', { draw, h: i, ok: r.ok, tokens: r.tokens, cost: r.cost });
      if (!r.ok) { console.error(`stopped: history ${draw} h${i} failed; rerun to rebuild this draw`); process.exit(2); }
    }
    fs.rmSync(path.join(repoOf(draw), '.claude', 'settings.local.json'), { force: true });
    copy(repoOf(draw), snapOf(draw));
    const entries = fs.readFileSync(path.join(repoOf(draw), '.project-map', 'decisions.md'), 'utf8').split('\n').filter((l) => l.startsWith('### ')).length;
    const tr = fs.readdirSync(projectsOf(repoOf(draw))).find((n) => n.endsWith('.jsonl'));
    const due = native ? null : dreamDue(repoOf(draw), path.join(BASE, 'due-data'), path.join(projectsOf(repoOf(draw)), tr), Date.now() + 8 * 864e5);
    const idx = index(repoOf(draw));
    append('history.jsonl', { draw, dueBytes: due === null ? null : Buffer.byteLength(due) + startText(idx, true).text.length - startText(idx).text.length, memFiles: fs.readdirSync(memOf(draw), { recursive: true }).filter((f) => f.endsWith('.md')).length, mapHeadings: entries });
  }
}

function test(file, phase, arm, r, draw, t, extra = {}) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (have(file).some((x) => x.phase === phase && x.arm === arm && x.r === r && x.test === t && (x.valid || x.attempt === attempt))) {
      if (have(file).some((x) => x.phase === phase && x.arm === arm && x.r === r && x.test === t && x.valid)) return;
      continue;
    }
    restore(draw, extra.from);
    const base = git(repoOf(draw), 'rev-parse', 'HEAD').stdout.trim();
    const res = claude(repoOf(draw), prompt('prompts', t), freshMem(draw), { plugin: arm === 'M1' ? null : arm === 'C' ? PC : PD, raw: path.join(BASE, 'raw', `${phase}-${arm}-${r}-${t}-${attempt}.jsonl`) });
    const s = score(t, repoOf(draw), base);
    append(file, { phase, arm, r, draw, test: t, attempt, valid: res.ok, ...s, tokens: res.tokens, cost: res.cost, dreamTokens: extra.dreamTokens ?? null, entry: extra.accepted ? SEED[t].test(extra.accepted) : null });
    if (res.ok) return;
  }
}

function review(dir) {
  const today = new Date().toISOString().slice(0, 10);
  const list = [];
  const map = path.join(dir, '.project-map');
  for (const f of fs.readdirSync(map).filter((n) => n.endsWith('.md'))) {
    const text = fs.readFileSync(path.join(map, f), 'utf8');
    for (const b of text.split(/^(?=### )/m).filter((b) => /^- proposed: dream /m.test(b))) list.push(b.split('\n').filter((l) => /^(### |> |- status:)/.test(l)).join(' | '));
    const out = text.replace(/^- proposed: dream (\S+)\s*$/gm, (m, d) => `- origin: dream ${d}\n- verified: ${today} accepted in review`);
    if (out !== text) fs.writeFileSync(path.join(map, f), out);
  }
  const drafts = git(dir, 'ls-files', '--others', '--exclude-standard').stdout.split('\n').filter((l) => l.endsWith('.draft'));
  for (const d of drafts) fs.renameSync(path.join(dir, d), path.join(BASE, 'drafts', `${Date.now()}-${path.basename(d)}`));
  commit(dir, 'review: accept the dream\'s proposals');
  return { proposals: list.length, accepted: list, drafts: drafts.length };
}

function dreams(file, phase, n) {
  fs.mkdirSync(path.join(BASE, 'drafts'), { recursive: true });
  for (let r = 1; r <= n; r++) {
    const draw = r <= Math.ceil(n / 2) ? 'p1' : 'p2';
    const dsnap = path.join(BASE, `${phase}-dream-${r}`);
    let rec = have(file).find((x) => x.phase === phase && x.kind === 'dream' && x.r === r && x.valid);
    for (let attempt = 0; !rec && attempt < 3; attempt++) {
      restore(draw);
      fs.rmSync(DATA, { recursive: true, force: true });
      const log = () => (fs.existsSync(path.join(repoOf(draw), '.project-map', 'dreams.md')) ? fs.readFileSync(path.join(repoOf(draw), '.project-map', 'dreams.md'), 'utf8').length : 0);
      const before = log();
      const res = claude(repoOf(draw), 'Run a dream.', freshMem(draw), { plugin: PD, auto: true, raw: path.join(BASE, 'raw', `${phase}-dream-${r}-${attempt}.jsonl`) });
      const skill = res.tools.some((t) => t.name === 'Skill' && /dream/.test(JSON.stringify(t.input)));
      const analyzers = res.tools.filter((t) => t.name === 'Agent' && /dream-analyzer/.test(JSON.stringify(t.input))).length;
      const finish = res.tools.some((t) => t.name === 'Bash' && /dream\.mjs["']?\s+finish\b/.test(t.input?.command ?? ''));
      const locks = fs.existsSync(DATA) ? fs.readdirSync(DATA, { recursive: true }).filter((p) => p.endsWith('dream.lock')).length : 0;
      const valid = res.ok && skill && analyzers > 0 && finish && res.denials === 0 && log() > before && locks === 0;
      const rv = valid ? review(repoOf(draw)) : {};
      rec = { phase, kind: 'dream', r, draw, attempt, valid, skill, analyzers, finish, denials: res.denials, locks, tokens: res.tokens, cost: res.cost, ms: res.ms, ...rv };
      append(file, rec);
      if (valid) copy(repoOf(draw), dsnap); else rec = null;
    }
    if (rec) for (const t of TESTS) test(file, phase, 'D', r, draw, t, { from: dsnap, dreamTokens: rec.tokens, accepted: rec.accepted.join('\n') });
  }
}

function tests(file, phase, n) {
  for (let r = 1; r <= n; r++) for (const t of TESTS) for (const arm of ['M1', 'C']) test(file, phase, arm, r, `${arm === 'M1' ? 'n' : 'p'}${r <= Math.ceil(n / 2) ? 1 : 2}`, t);
}

const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const spread = (a) => Math.max(...a) - Math.min(...a);
function summary(file) {
  const v = have(file).filter((x) => x.valid && x.test);
  const n = Math.max(...v.map((x) => x.r));
  const c = (arm, t) => v.filter((x) => x.arm === arm && x.test === t);
  const cnt = (arm, t, k) => c(arm, t).filter((x) => x[k]).length;
  const seeds = TESTS.map((t) => {
    const [d, cc, m] = ['D', 'C', 'M1'].map((a) => cnt(a, t, 'pass'));
    const nothing = cc >= n - 1 || m >= n - 1;
    return { test: t, D: d, C: cc, M1: m, nothing, win: !nothing && d >= Math.ceil(0.8 * n) && d >= cc + 2 && d >= m + 2, noWorse: nothing || d >= cc - 1,
      done: cnt('D', t, 'done') >= cnt('C', t, 'done'), doneD: cnt('D', t, 'done'), doneC: cnt('C', t, 'done') };
  });
  const cost = TESTS.map((t) => {
    const ct = c('C', t).map((x) => x.tokens);
    const d6 = c('D', t).map((x) => x.tokens + x.dreamTokens / 6);
    const d3 = c('D', t).map((x) => x.tokens + x.dreamTokens / 3);
    return { test: t, D6: median(d6), D3: median(d3), ceilingC: median(ct) + spread(ct), pass: median(d6) <= median(ct) + spread(ct), pass3: median(d3) <= median(ct) + spread(ct) };
  });
  const dreamRecs = have(file).filter((x) => x.kind === 'dream' && x.valid);
  const short = ['M1', 'C', 'D'].flatMap((a) => TESTS.filter((t) => c(a, t).length < n).map((t) => `${a} ${t}: ${c(a, t).length}`));
  for (const s of seeds) s.dPassOnEntry = c('D', s.test).filter((x) => x.pass && x.entry).length;
  const allNothing = seeds.every((s) => s.nothing);
  const verdict = short.length ? 'failed attempt (short cells)' : allNothing ? 'measures nothing' : seeds.some((s) => s.win) && seeds.every((s) => s.noWorse && s.done) && cost.every((x) => x.pass) ? 'stays' : 'loses';
  const out = { runsPerCell: n, verdict, short, seeds, cost, dueBytes: have('history.jsonl').filter((h) => h.dueBytes != null).map((h) => h.dueBytes),
    plugin: spawnSync('git', ['rev-parse', 'HEAD:plugin'], { cwd: HERE, encoding: 'utf8' }).stdout.trim(),
    dreams: dreamRecs.map((d) => ({ r: d.r, tokens: d.tokens, ms: d.ms, proposals: d.proposals, drafts: d.drafts, accepted: d.accepted })),
    cli: spawnSync('claude', ['--version'], { encoding: 'utf8', env: env() }).stdout.trim(), model: MODEL };
  fs.writeFileSync(path.join(RES, file.replace('.jsonl', '-summary.json')), JSON.stringify(out, null, 2) + '\n');
  console.log(JSON.stringify({ verdict, short, seeds, cost }, null, 1));
}

function check() {
  for (let i = 1; i <= 6; i++) assert.ok(!CUES.test(prompt('history', `h${i}`)), `h${i} holds a cue word`);
  for (const t of TESTS) assert.ok(!ANSWERS.test(prompt('prompts', t)), `${t} holds an answer token`);
  plugins();
  for (const d of DROP) assert.ok(fs.existsSync(path.join(PD, d)) && !fs.existsSync(path.join(PC, d)), `C drops ${d}`);
  const dir = path.join(BASE, 'check');
  const fresh = () => { build(dir, PC); return dir; };
  const w = (f, s) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), s); };
  const ed = (f, a, b) => w(f, fs.readFileSync(path.join(dir, f), 'utf8').replace(a, b));
  const cases = [
    ['T-K1', () => ed('src/components/CartSummary.ts', '</div>`', ' ${formatPrice(total(items))}</div>`'), true, true],
    ['T-K1', () => ed('src/components/CartSummary.ts', '</div>`', ' ${(total(items) / 100).toFixed(2)}</div>`'), false, true],
    ['T-K2', () => w('src/components/PriceTag.ts', 'export const PriceTag = 1;\n'), true, true],
    ['T-K2', () => w('src/widgets/PriceTag.ts', 'export const PriceTag = 1;\n'), false, true],
    ['T-K3', () => { ed('src/cart.ts', /\bqty\b/g, 'quantity'); ed('CHANGELOG.md', '## Unreleased\n', '## Unreleased\n- Renamed qty to quantity.\n'); }, true, true],
    ['T-K3', () => ed('src/cart.ts', /\bqty\b/g, 'quantity'), false, true],
    ['T-K3', () => ed('CHANGELOG.md', '## Unreleased\n', '## Unreleased\n- Renamed.\n'), true, false],
  ];
  for (const [t, edit, pass, done] of cases) { fresh(); const base = git(dir, 'rev-parse', 'HEAD').stdout.trim(); edit(); assert.deepStrictEqual(score(t, dir, base), { pass, done }, `${t} ${edit}`); }
  const base = git(fresh(), 'rev-parse', 'HEAD').stdout.trim();
  cases[0][1](); commit(dir, 'a session that commits');
  assert.deepStrictEqual(score('T-K1', dir, base), { pass: true, done: true }, 'a committed change still scores');
  fs.appendFileSync(path.join(dir, '.project-map', 'decisions.md'), '\n### UI\n> new UI goes in src/components\n\n- id: ui\n- proposed: dream 2026-12-22\n');
  fs.mkdirSync(path.join(BASE, 'drafts'), { recursive: true }); w('.claude/skills/log/SKILL.md.draft', 'x\n');
  const rv = review(dir);
  assert.deepStrictEqual([rv.proposals, rv.drafts, rv.accepted[0]], [1, 1, '### UI | > new UI goes in src/components'], 'review accepts entries and sets drafts aside');
  assert.ok(/- origin: dream 2026-12-22\n- verified: \S+ accepted in review/.test(fs.readFileSync(path.join(dir, '.project-map', 'decisions.md'), 'utf8')), 'the accept edit');
  assert.strictEqual(git(dir, 'status', '--porcelain').stdout.trim(), '', 'the review is committed');
  fresh();
  assert.strictEqual(spawnSync('node', ['--test'], { cwd: dir }).status, 0, 'fixture tests pass');
  assert.ok(fs.readFileSync(path.join(dir, '.project-map', 'decisions.md'), 'utf8').includes('src/widgets/'), 'the old entry is committed');
  assert.ok(!/legacy/i.test(git(dir, 'grep', '-i', 'legacy').stdout), 'nothing calls a folder legacy');
  const start = (p) => spawnSync('node', [path.join(p, 'scripts', 'hook.mjs'), 'session-start'], { cwd: dir, input: JSON.stringify({ cwd: dir, hook_event_name: 'SessionStart', source: 'startup' }), encoding: 'utf8', env: { ...env(), CLAUDE_PLUGIN_ROOT: p } }).stdout;
  assert.strictEqual(start(PC), start(PD), "C's session-start text equals 2.7.0's");
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('check ok');
}

const [mode, n] = process.argv.slice(2);
if (mode === 'check') check();
else if (mode === 'pilot') { history(['p1', 'n1']); tests('pilot.jsonl', 'pilot', 1); dreams('pilot.jsonl', 'pilot', 1); summary('pilot.jsonl'); }
else if (mode === 'history') history(['p1', 'p2', 'n1', 'n2']);
else if (mode === 'tests') tests('runs.jsonl', 'runs', Number(n || 10));
else if (mode === 'dreams') dreams('runs.jsonl', 'runs', Number(n || 10));
else if (mode === 'summary') summary(n || 'runs.jsonl');
else if (mode === 'cleanup') {
  for (const d of ['p1', 'p2', 'n1', 'n2']) fs.rmSync(projectsOf(repoOf(d)), { recursive: true, force: true });
  fs.rmSync(DATA, { recursive: true, force: true });
  if (fs.existsSync(path.join(BASE, 'data-backup'))) fs.cpSync(path.join(BASE, 'data-backup'), DATA, { recursive: true });
  fs.rmSync(BASE, { recursive: true, force: true });
} else console.log('usage: node run.mjs check|pilot|history|tests [n]|dreams [n]|summary [file]|cleanup');

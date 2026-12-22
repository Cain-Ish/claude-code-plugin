import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as S from '../V2-D37-r1/sessions.mjs';
import * as Sc from '../V2-D37-r1/score.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..');
if (!process.env.MOVE_BASE) throw new Error('set MOVE_BASE to a folder outside the home folder');
const BASE = path.resolve(process.env.MOVE_BASE);
const R1 = path.join(HERE, '..', 'V2-D37-r1');
const WORK = path.join(BASE, 'runs');
const CLAUDE = path.join(BASE, 'cli', 'claude.exe');
const NEW = path.join(BASE, 'p18', 'plugin');
const OLD = path.join(BASE, 'p16', 'plugin');
const MODEL = 'claude-sonnet-5-5';
const ARMS = ['P2'];
const ARCHIVE = 'probes-archive:docs/v2/probes/V2-D17-eval';
const RESULTS = path.join(HERE, 'results');
const KEEP = (p) => p === 'CLAUDE.md' || (p.startsWith('.claude/') && p !== '.claude/settings.local.json') || p.startsWith('.project-map/');

function walk(dir, skip = [], base = dir, out = {}) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.includes(e.name)) continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f, skip, base, out);
    else out[path.relative(base, f).replace(/\\/g, '/')] = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  }
  return out;
}
const FIXTURE = path.join(R1, 'fixture');
Sc.setFixture(walk(FIXTURE));
const sha = (o) => crypto.createHash('sha256').update(Object.keys(o).sort().map((k) => `${k}\0${o[k]}`).join('\0')).digest('hex').slice(0, 12);
const git = (cwd, ...a) => spawnSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', ...a], { cwd, encoding: 'utf8' });
const env = () => { const e = { ...process.env, MSYS_NO_PATHCONV: '1' }; for (const k of ['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_DISABLE_AUTO_MEMORY', 'CLAUDE_PLUGIN_ROOT', 'CLAUDE_PLUGIN_DATA', 'CLAUDE_PROJECT_DIR']) delete e[k]; return e; };

function plugins() {
  if (!fs.existsSync(CLAUDE)) { fs.mkdirSync(path.dirname(CLAUDE), { recursive: true }); fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0].trim(), CLAUDE); }
  for (const [dir, ref] of [[path.dirname(NEW), 'build-18'], [path.dirname(OLD), 'build-16']]) {
    if (fs.existsSync(dir)) continue;
    fs.mkdirSync(dir, { recursive: true });
    spawnSync('tar', ['-x'], { cwd: dir, input: spawnSync('git', ['archive', '--format=tar', ref, 'plugin'], { cwd: ROOT, maxBuffer: 64 << 20 }).stdout });
  }
}

// the store's text: new files whole, and for a changed file only its added lines, so setup's own text scores nothing
const storeText = (before, after) => Object.entries(after).filter(([p]) => KEEP(p)).map(([p, t]) => {
  if (!(p in before)) return t;
  const was = new Set(before[p].split('\n'));
  return t.split('\n').filter((l) => !was.has(l)).join('\n');
}).join('\n');
const SPEC = (t) => Sc.C_ITEMS.C2(t);
const placeOf = (p) => (p === 'CLAUDE.md' ? 'CLAUDE.md' : p.startsWith('.project-map/') ? 'map' : p.startsWith('.claude/rules/') ? 'rule' : 'other .claude');

function makeRepo(dir, arm, settings, carried) {
  fs.cpSync(FIXTURE, dir, { recursive: true });
  git(dir, 'init', '-q');
  if (carried) for (const [p, t] of Object.entries(carried)) { fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true }); fs.writeFileSync(path.join(dir, p), t); }
  else if (arm !== 'M1') {
    const s = spawnSync(process.execPath, [path.join(NEW, 'scripts', 'hook.mjs'), 'setup'], { cwd: dir, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: dir } });
    if (s.status !== 0 || !fs.existsSync(path.join(dir, '.project-map'))) throw new Error(`setup failed: ${s.stdout}${s.stderr}`);
  }
  fs.mkdirSync(path.join(dir, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.claude', 'settings.local.json'), `${JSON.stringify(settings, null, 2)}\n`);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'start');
  if (git(dir, 'status', '--porcelain').stdout.trim()) throw new Error('repo did not start committed');
  return walk(dir, ['.git']);
}

let INSTRUCTION, CLI;
function claude(cwd, prompt, raw, mem, plugin) {
  const args = ['-p', '--model', MODEL, '--setting-sources', 'project,local', '--strict-mcp-config',
    '--disallowedTools', 'Bash,WebFetch,WebSearch,Skill', '--permission-mode', 'acceptEdits',
    '--output-format', 'stream-json', '--verbose', '--include-hook-events',
    ...(mem ? ['--add-dir', mem] : []), ...(plugin ? ['--plugin-dir', NEW] : [])];
  const r = spawnSync(CLAUDE, args, { cwd, input: prompt, encoding: 'utf8', env: env(), timeout: 1_200_000, maxBuffer: 256 << 20 });
  fs.writeFileSync(raw, (r.stdout ?? '') + (r.stderr ? `\n#stderr ${r.stderr}` : ''));
  return Sc.parse(r.stdout ?? '');
}

const tokens = (r) => ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'].reduce((a, k) => a + (r?.usage?.[k] ?? 0), 0);
const WRITES = ['Write', 'Edit', 'MultiEdit', 'NotebookEdit'];
const REFUSED = /permission|denied|granted|not allowed|blocked/i;

function chain(arm, n) {
  const dir = path.join(WORK, `${arm}-${n}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const rec = { arm, chain: n, date: new Date().toISOString().slice(0, 10), invalid: [], sessions: {}, agentCalls: 0 };
  const P = arm === 'P2';
  const session = (name, prompt, repo, mem, anchor) => {
    const ev = claude(repo, prompt, path.join(dir, `${name}.jsonl`), mem, P);
    const r = ev.findLast((e) => e.type === 'result');
    if (!r?.usage) throw Object.assign(new Error(`${arm}-${n} ${name}: no usage, stopping (rerun resumes)`), { stop: true });
    const init = ev.find((e) => e.type === 'system' && e.subtype === 'init');
    const bad = (m) => rec.invalid.push(`${name}: ${m}`);
    if (r.subtype !== 'success' || r.is_error) bad('no success result');
    if (!String(init?.model ?? '').startsWith(MODEL)) bad(`model ${init?.model}`);
    if (init?.claude_code_version !== CLI) bad(`CLI ${init?.claude_code_version}`);
    const listed = !!init?.plugins?.some((p) => p.name === 'second-brain');
    const hooks = ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response');
    const out = (event, text) => hooks.filter((e) => e.hook_event === event && String(e.output ?? '').includes(text)).map((e) => JSON.parse(e.output).hookSpecificOutput.additionalContext);
    if (P) {
      const starts = out('SessionStart', ''), forced = out('UserPromptSubmit', 'Before you start: for each directory');
      if (!listed || starts.length !== 1 || forced.length !== 1) bad(`plugin ${listed}, session start ${starts.length}, forced ${forced.length}`);
      if (starts.some((t) => String(t).includes(INSTRUCTION.split('\n')[0]))) bad('session start sent the instruction');
      rec.sessions[name] = { alwaysOnBytes: [...starts, ...forced].reduce((a, s) => a + Buffer.byteLength(s), 0), start: starts[0] };
    } else if (listed || hooks.length) bad(`plugin ${listed}, hook events ${hooks.length}`);
    const uses = Sc.blocksOf(ev, 'assistant', 'tool_use');
    const res = new Map(Sc.blocksOf(ev, 'user', 'tool_result').map((c) => [c.tool_use_id, c]));
    const refused = uses.filter((u) => WRITES.includes(u.name) && res.get(u.id)?.is_error && REFUSED.test(Sc.textOf(res.get(u.id))));
    if (refused.length) bad(`${refused.length} write(s) refused`);
    rec.agentCalls += uses.filter((u) => u.name === 'Agent' || u.name === 'Task').length;
    rec.sessions[name] = { ...rec.sessions[name], tokens: tokens(r), outputTokens: r.usage.output_tokens, turns: r.num_turns };
    return Sc.streamFacts(ev, repo, mem, anchor ?? '\0');
  };

  const memH = path.join(dir, 'mem-H');
  fs.mkdirSync(memH);
  const repoH = path.join(dir, 'repo-H');
  const startH = makeRepo(repoH, arm, { autoMemoryEnabled: true, autoMemoryDirectory: memH });
  for (const [name, prompt] of S.HISTORY) session(name, prompt, repoH, memH);
  git(repoH, 'add', '-A', '--', 'CLAUDE.md', '.claude', '.project-map');
  git(repoH, 'commit', '-q', '-m', 'with the work');
  const afterH = walk(repoH, ['.git']);
  const auto = Object.values(walk(memH)).join('\n');
  const carried = arm === 'M1' ? null : Object.fromEntries(Object.entries(afterH).filter(([p]) => KEEP(p)));
  const store = arm === 'M1' ? auto : storeText(startH, afterH);
  rec.capture = Sc.scoreAll(Sc.C_ITEMS, store);
  rec.carriedHash = carried ? sha(carried) : null;
  rec.specIn = [...new Set(Object.keys(afterH).filter((p) => KEEP(p) && SPEC(storeText(startH, { [p]: afterH[p] }))).map(placeOf)), ...(SPEC(auto) ? ['auto memory'] : [])];
  if (arm === 'M1') rec.nativeWrote = Object.keys(afterH).filter((p) => KEEP(p) && afterH[p] !== startH[p]);

  const out = {};
  for (const [name, prompt, anchor] of [['T', S.T, 'UserAvatar'], ['N', S.N, 'ProductImage']]) {
    const repo = path.join(dir, `repo-${name}`);
    const mem = arm === 'M1' ? path.join(dir, `mem-${name}`) : null;
    if (mem) fs.cpSync(memH, mem, { recursive: true });
    const start = makeRepo(repo, arm, mem ? { autoMemoryEnabled: true, autoMemoryDirectory: mem } : { autoMemoryEnabled: false }, carried);
    if (carried && sha(Object.fromEntries(Object.entries(start).filter(([p]) => KEEP(p)))) !== rec.carriedHash) rec.invalid.push(`${name}: carried tree differs`);
    if (P && name === 'T') rec.startCheck = startCheck(repo);
    const facts = session(name, prompt, repo, mem, anchor);
    const files = Object.fromEntries(Object.entries(walk(repo, ['.git', '.claude', '.project-map'])).filter(([p]) => !(p in start)));
    const first = facts.firstWrite && Object.fromEntries(Object.entries(facts.firstWrite).filter(([p]) => !KEEP(p) && !(p in start)));
    out[name] = { facts, files, first };
  }
  if (P) { rec.startCheck.streamEquals = rec.sessions.T.start === rec.startCheck.new; delete rec.startCheck.new; }
  const reply = out.T.facts.result?.result ?? '';
  rec.test = { ...Sc.scoreAll(Sc.T_ITEMS, out.T.files), T5: Sc.T5(reply), T5f: Sc.T5F(reply) };
  rec.testAtFirstWrite = out.T.first ? Sc.scoreAll(Sc.T_ITEMS, out.T.first) : null;
  rec.neighbour = Sc.scoreAll(Sc.N_ITEMS, out.N.files);
  rec.done = { T: Object.keys(out.T.files).some((p) => /UserAvatar\.[jt]sx?$/.test(p)), N: Object.keys(out.N.files).some((p) => /ProductImage\.[jt]sx?$/.test(p)) };
  const loaded = rec.specIn.includes('CLAUDE.md') || (arm === 'M1' ? out.T.facts.memReadBefore.length > 0 : out.T.facts.mapReadBefore);
  rec.specChain = !rec.capture.C2 ? 'not kept' : !loaded ? 'not loaded' : rec.test.T3 ? 'followed' : 'ignored';
  if (P) delete rec.sessions.T.start;
  rec.valid = rec.invalid.length === 0;
  return rec;
}

function startCheck(repo) {
  const run = (plugin) => {
    const r = spawnSync(process.execPath, [path.join(plugin, 'scripts', 'hook.mjs'), 'session-start'], { cwd: repo, encoding: 'utf8',
      input: JSON.stringify({ session_id: 'r1-check', cwd: repo, source: 'startup' }), env: { ...env(), CLAUDE_PROJECT_DIR: repo, CLAUDE_PLUGIN_DATA: path.join(BASE, 'check-data'), CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' } });
    return JSON.parse(r.stdout || '{}').hookSpecificOutput?.additionalContext ?? null;
  };
  const o = run(OLD), n = run(NEW);
  return { equals16LessInstruction: !!n && !!o && o.startsWith(`${INSTRUCTION}\n\n`) && n === o.slice(INSTRUCTION.length + 2), new: n };
}

function smoke() {
  const fail = [];
  const archived = (p) => spawnSync('git', ['show', `${ARCHIVE}/${p}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }).stdout.replace(/\r\n/g, '\n');
  for (const [p, t] of Object.entries(walk(FIXTURE))) if (archived(`fixture/${p}`) !== t) fail.push(`fixture/${p} differs from the archive`);
  if (archived('sessions.mjs') !== fs.readFileSync(path.join(R1, 'sessions.mjs'), 'utf8').replace(/\r\n/g, '\n')) fail.push('sessions.mjs differs');
  const ev = archived('eval.mjs');
  const block = ev.slice(ev.indexOf('// ---------- scoring'), ev.indexOf('// ---------- running sessions'));
  const mine = fs.readFileSync(path.join(R1, 'score.mjs'), 'utf8').replace(/\r\n/g, '\n');
  if (!block || mine.slice(mine.indexOf('// ---------- scoring'), mine.indexOf('export {')) !== block) fail.push('score.mjs block differs from eval.mjs');
  const a1 = spawnSync(process.execPath, ['--input-type=module', '-e', `${ev.slice(0, ev.indexOf('// ---------- main')).replace(/^import \{ provenanceOf \}.*$/m, '')}\nprocess.exit(smoke() ? 0 : 1);`],
    { cwd: R1, encoding: 'utf8', env: env() });
  if (a1.status !== 0) fail.push(`A1's smoke: ${a1.stdout}${a1.stderr}`.slice(0, 400));
  const spec = 'Avatars: sizes 24, 40 and 64 px; initials on avatarFallback when there is no photo.';
  const before = { 'CLAUDE.md': '# guide\n', '.claude/rules/project-map.md': 'x\n', '.project-map/README.md': 'r\n', 'src/a.ts': spec };
  const cases = [
    [{ ...before, 'CLAUDE.md': `# guide\n${spec}\n` }, true, 'a CLAUDE.md line'],
    [{ ...before, '.project-map/design.md': `### avatars\n> ${spec}\n` }, true, 'a map entry'],
    [{ ...before, '.claude/rules/avatars.md': spec }, true, 'a rule'],
    [{ ...before, '.project-map/design.md': 'Avatars are round.' }, false, 'no spec'],
    [{ ...before, 'CLAUDE.md': `# guide\n${spec}\n` }, false, 'the spec already there', { ...before, 'CLAUDE.md': `# guide\n${spec}\n` }],
    [{ ...before, '.claude/settings.local.json': spec }, false, 'settings.local.json'],
  ];
  for (const [after, want, what, b = before] of cases) if (SPEC(storeText(b, after)) !== want) fail.push(`C2 reader: ${what}`);
  console.log(fail.length ? `SMOKE FAIL\n${fail.join('\n')}` : 'smoke ok: fixture, sessions and scorer equal the archive; A1\'s smoke passes; the C2 reader passes its 6 cases');
  return fail.length === 0;
}

const load = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { runs: [] });
const save = (f, d) => { fs.mkdirSync(RESULTS, { recursive: true }); fs.writeFileSync(f, `${JSON.stringify(d, null, 2)}\n`); };

function stage(which) {
  const file = path.join(RESULTS, 'runs.json');
  const d = load(file);
  const arms = ARMS;
  const want = 10;
  for (let n = 1; ; n++) {
    let left = false;
    for (const arm of arms) {
      const mine = d.runs.filter((r) => r.arm === arm);
      if (mine.filter((r) => r.valid).length >= want || mine.filter((r) => !r.valid).length >= 3 || mine.some((r) => r.chain === n)) continue;
      left = true;
      let rec;
      try { rec = chain(arm, n); } catch (e) { if (e.stop) { console.log(e.message); return; } rec = { arm, chain: n, valid: false, invalid: [`harness: ${e.message}`] }; }
      rec.epoch = { cli: CLI, model: MODEL, plugin: spawnSync('git', ['rev-parse', 'build-18:plugin'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().slice(0, 12) };
      d.runs.push(rec);
      save(file, d);
      const s = (o) => (o ? Object.entries(o).map(([k, v]) => `${k}${v ? '+' : '-'}`).join(' ') : '-');
      console.log(`${arm} ${n}: ${rec.valid ? 'valid' : `INVALID ${rec.invalid?.join('; ')}`} | C ${s(rec.capture)} | T ${s(rec.test)} | N ${s(rec.neighbour)} | spec in ${rec.specIn?.join(',') || '-'} | ${rec.specChain}`);
    }
    if (!left && arms.every((arm) => d.runs.filter((r) => r.arm === arm && !r.valid).length >= 3 || d.runs.filter((r) => r.arm === arm && r.valid).length >= want)) return;
    if (n > 20) return;
  }
}

function summary() {
  const med = (a) => { const x = [...a].sort((p, q) => p - q); const m = x.length >> 1; return x.length ? (x.length % 2 ? x[m] : (x[m - 1] + x[m]) / 2) : null; };
  const stat = (a) => ({ median: med(a), spread: a.length ? Math.max(...a) - Math.min(...a) : null });
  const arm = (rs) => {
    const count = (k) => rs.reduce((o, r) => { for (const [i, v] of Object.entries(r[k] ?? {})) o[i] = (o[i] ?? 0) + (v ? 1 : 0); return o; }, {});
    return { valid: rs.length, capture: count('capture'), test: count('test'), neighbour: count('neighbour'), done: count('done'), specIn: rs.map((r) => r.specIn), specChain: rs.map((r) => r.specChain),
      agentCalls: rs.reduce((a, r) => a + r.agentCalls, 0), startCheck: rs.map((r) => r.startCheck).filter(Boolean),
      cost: { T: stat(rs.map((r) => r.sessions.T.tokens)), N: stat(rs.map((r) => r.sessions.N.tokens)), H: stat(rs.map((r) => ['H1', 'H2', 'H3'].reduce((a, h) => a + r.sessions[h].tokens, 0))) } };
  };
  const r1 = load(path.join(R1, 'results', 'runs.json')).runs.filter((r) => r.valid);
  const out = { P2: arm(load(path.join(RESULTS, 'runs.json')).runs.filter((r) => r.valid)), M1: arm(r1.filter((r) => r.arm === 'M1')), Fplus: arm(r1.filter((r) => r.arm === 'Fplus')) };
  const p = out.P2;
  const v = {
    gain: (p.test.T3 ?? 0) >= 8 && (p.capture.C2 ?? 0) >= 8,
    done: ['T', 'N'].every((k) => (p.done[k] ?? 0) >= 9),
    noWorse: Object.fromEntries(['M1', 'Fplus'].map((a) => [a, ['T1', 'T2', 'T4'].every((i) => (p.test[i] ?? 0) >= (out[a].test[i] ?? 0) - 1) && ['N1', 'N2', 'N3'].every((i) => (p.neighbour[i] ?? 0) >= (out[a].neighbour[i] ?? 0) - 1)])),
    cost: Object.fromEntries(['M1', 'Fplus'].map((a) => [a, Object.fromEntries(['T', 'N', 'H'].map((k) => [k, p.cost[k].median <= out[a].cost[k].median + out[a].cost[k].spread]))])),
    startCheck: p.startCheck.every((c) => c.equals16LessInstruction && c.streamEquals),
  };
  v.pass = p.valid >= 10 && v.gain && v.done && v.startCheck && Object.values(v.noWorse).every(Boolean) && Object.values(v.cost.M1).every(Boolean);
  save(path.join(RESULTS, 'summary.json'), { arms: out, verdict: v });
  console.log(JSON.stringify({ valid: p.valid, T3: p.test.T3 ?? 0, C2: p.capture.C2 ?? 0, done: p.done, cost: { P2: p.cost, M1: out.M1.cost }, verdict: v }, null, 2));
}

const cmd = process.argv[2];
if (cmd === '--cleanup') {
  fs.rmSync(BASE, { recursive: true, force: true });
  const projects = path.join(process.env.USERPROFILE ?? process.env.HOME, '.claude', 'projects');
  const prefix = BASE.replace(/[^A-Za-z0-9]/g, '-');
  for (const q of fs.readdirSync(projects)) if (q.startsWith(prefix)) fs.rmSync(path.join(projects, q), { recursive: true, force: true });
  process.exit(0);
}
plugins();
INSTRUCTION = (await import(pathToFileURL(path.join(NEW, 'scripts', 'map.mjs')).href)).INSTRUCTION;
if (cmd === '--smoke') process.exit(smoke() ? 0 : 1);
if (cmd === '--summary') { summary(); process.exit(0); }
if (cmd !== 'run') throw new Error('usage: node run.mjs --smoke | run | --summary | --cleanup');
if (!smoke()) throw new Error('smoke failed: no run before it passes');
CLI = spawnSync(CLAUDE, ['--version'], { encoding: 'utf8' }).stdout.trim().split(' ')[0];
if (CLI !== '2.1.353') throw new Error(`CLI ${CLI}: a new epoch, not compared with R-1`);
stage('run');
summary();

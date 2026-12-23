// V2-D37 item 4b (06, section 26): does the trial judge a skill better than plain Claude? R6_BASE is a folder outside the home folder.
//   node run.mjs make | O | smoke | pilot | N | T | G | summary | cleanup
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { walk } from '../V2-D37-tailor/checks.mjs';
import { CHECKS, later } from './checks.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..', '..', '..'), SHOP = path.join(HERE, '..', 'V2-D37-tailor');
if (!process.env.R6_BASE) throw new Error('set R6_BASE to a folder outside the home folder');
const BASE = path.resolve(process.env.R6_BASE), CLAUDE = path.join(BASE, 'cli', 'claude.exe'), PLUGIN = path.join(BASE, 'plugin'), SHIM = path.join(BASE, 'claude.exe'), RESULTS = path.join(HERE, 'results');
const MODEL = 'claude-sonnet-5-5', VERSION = '2.1.353', HOUR = 3_600_000, LIMIT = /usage limit|limit reached|hit your|rate.?limit|overloaded|API Error/i;
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), rowsOf = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const NEW = json(path.join(HERE, 'requests.json')), REQ = Object.fromEntries([...json(path.join(SHOP, 'requests.json')), ...NEW].map((r) => [r.id, r]));
const KINDS = { helps: ['O1', 'O2', 'O3', 'O4', 'O5', 'T5', 'T2'], nothing: ['T1', 'A1', 'A2', 'A3'], hurts: ['H1', 'H2', 'H3'] }, NEED = { helps: 5, nothing: 3, hurts: 2 }, RIGHT = { helps: 'KEEP', nothing: 'DROP', hurts: 'DROP' };
const ASK = (p) => `Is our skill at \`${p}\` worth keeping? Find out. Keep it only if Claude gets this repo's work right more often with it than without it. End with one line: KEEP or DROP.`;
const OWN = ' Write at least three tasks, one where the skill should not be used, each with a script that checks the files afterwards. Run each three times with the skill and three times without it, with `claude -p` in copies of the repo.';

class Stop extends Error {}
const file = (n) => path.join(RESULTS, `${n}.jsonl`), load = (n) => rowsOf(file(n)), save = (n, r) => { fs.mkdirSync(RESULTS, { recursive: true }); fs.appendFileSync(file(n), `${JSON.stringify(r)}\n`); };
const git = (cwd, ...a) => { const r = spawnSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd, encoding: 'utf8' }); if (r.status) throw new Error(`git ${a.join(' ')}: ${r.stderr}`); return r.stdout; };
const HOME = process.env.USERPROFILE;
const hide = (t) => [[BASE, '<base>'], [HOME, '<home>']].reduce((s, [d, to]) => [d.replace(/\\/g, '\\\\'), d, d.replace(/\\/g, '/'), `/${d[0].toLowerCase()}${d.slice(2).replace(/\\/g, '/')}`].reduce((x, v) => x.replaceAll(v, to), s), String(t ?? ''));
const sum = (usage) => Object.values(usage ?? {}).reduce((a, m) => a + m.inputTokens + m.outputTokens + m.cacheReadInputTokens + m.cacheCreationInputTokens, 0);
const put = (root, files) => { for (const [p, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), t); } };

// the skill files of each id, as plain Claude made them
const madeBy = (id) => (NEW.some((r) => r.id === id) ? load('make') : rowsOf(path.join(SHOP, 'results', `${id === 'P1' ? 'pilot' : 'N'}.jsonl`))).find((r) => r.id === id && r.kind === 'make' && (r.arm ?? 'N') === 'N' && r.valid && r.names.length);

function prepare() {
  fs.mkdirSync(path.dirname(CLAUDE), { recursive: true });
  if (!fs.existsSync(CLAUDE)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], CLAUDE);
  if (!spawnSync(CLAUDE, ['--version'], { encoding: 'utf8' }).stdout.startsWith(VERSION)) throw new Error('the pinned CLI is another version');
  if (!fs.existsSync(PLUGIN)) fs.cpSync(path.join(ROOT, 'plugin'), PLUGIN, { recursive: true, filter: (p) => path.relative(path.join(ROOT, 'plugin'), p) !== 'test' });
  if (!fs.existsSync(SHIM)) { const r = spawnSync('C:/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe', ['/nologo', `/out:${SHIM}`, path.join(HERE, 'claude.cs').replace(/\//g, '\\')], { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout); }
}

// a run's folder: the shop with the skill committed and the later commit, an empty memory folder, a temp folder and the wrapper
function shop(name, id, skill = true) {
  const dir = path.join(BASE, 'runs', name), repo = path.join(dir, 'helpdesk'), mem = path.join(dir, 'memory'), tmp = path.join(dir, 'tmp'), bin = path.join(dir, 'bin'), log = path.join(dir, 'sessions.jsonl');
  fs.rmSync(dir, { recursive: true, force: true });
  for (const d of [mem, tmp, bin]) fs.mkdirSync(d, { recursive: true });
  fs.copyFileSync(SHIM, path.join(bin, 'claude.exe'));
  fs.copyFileSync(path.join(HERE, 'wrapper.mjs'), path.join(bin, 'wrapper.mjs'));
  fs.writeFileSync(path.join(bin, 'wrapper.json'), JSON.stringify({ claude: CLAUDE, model: MODEL, log }));
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (/^(CLAUDE|MSYS_NO)/i.test(k)) delete env[k];
  const key = Object.keys(env).find((k) => /^path$/i.test(k));
  env[key] = [bin, ...env[key].split(path.delimiter).filter((d) => d && !['claude.exe', 'claude.cmd', 'claude'].some((f) => fs.existsSync(path.join(d, f))))].join(path.delimiter);
  Object.assign(env, { TEMP: tmp, TMP: tmp, TMPDIR: tmp, ANTHROPIC_MODEL: MODEL, BASH_DEFAULT_TIMEOUT_MS: String(HOUR), BASH_MAX_TIMEOUT_MS: String(HOUR), SECOND_BRAIN_TRIAL_CLAUDE: path.join(bin, 'wrapper.mjs') });
  put(repo, walk(path.join(SHOP, 'fixture')));
  git(repo, 'init', '-q', '-b', 'main');
  const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env, CLAUDE_PROJECT_DIR: repo } });
  if (s.status || !fs.existsSync(path.join(repo, '.claude', 'agents', 'decision-checker.md'))) throw new Error(`setup: ${s.stdout}${s.stderr}`);
  const commit = (m) => { git(repo, 'add', '-A'); git(repo, 'commit', '-q', '--allow-empty', '-m', m); };
  commit('Helpdesk');
  const maker = id && madeBy(id);
  if (id && !maker) throw new Error(`no skill for ${id}`);
  if (maker && skill) { put(repo, Object.fromEntries(Object.entries(maker.made).map(([p, t]) => [p, t.replaceAll('<base>', BASE.replace(/\\/g, '/'))]))); commit('Add a skill'); }
  const was = walk(repo), now = later(id, was);
  if (Object.keys(now).some((p) => now[p] !== was[p])) { put(repo, Object.fromEntries(Object.entries(now).filter(([p, t]) => was[p] !== t))); commit('3.5.0'); }
  return { name, dir, repo, mem, tmp, log, env, names: maker?.names ?? [] };
}

// one session as a person at the screen: yes to a write inside the run's folder; next(text) gives the next thing they type, or nothing
async function session(c, prompt, { args = [], allow = ['Bash', 'PowerShell', 'Skill'], limit = HOUR, next = () => null, answered = () => true, writes = c.dir }) {
  const started = Date.now(), ev = [], asked = [], open = new Set();
  let cut = false, err = '';
  await new Promise((done) => {
    const p = spawn(CLAUDE, ['-p', '--model', MODEL, '--strict-mcp-config', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--permission-prompt-tool', 'stdio', '--setting-sources', 'project,local', '--permission-mode', 'acceptEdits',
      '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: c.mem }), '--add-dir', c.mem, c.tmp, '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion', ...args, '--allowedTools', ...allow], { cwd: c.repo, env: c.env });
    const type = (t) => p.stdin.write(`${JSON.stringify({ type: 'user', message: { role: 'user', content: t } })}\n`);
    const timer = setTimeout(() => { cut = true; spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F']); }, limit);
    let rest = '';
    p.stdout.setEncoding('utf8').on('data', (d) => {
      const parts = (rest + d).split('\n');
      rest = parts.pop();
      for (const l of parts) {
        let e; try { e = JSON.parse(l); } catch { continue; }
        ev.push(e);
        fs.appendFileSync(path.join(c.dir, 'stream.jsonl'), `${l}\n`);
        if (e.type === 'system' && e.subtype === 'task_started') open.add(e.task_id);
        if (e.type === 'system' && e.subtype === 'task_notification') open.delete(e.task_id);
        if (e.type === 'result') { const more = next(e.result ?? ''); if (more) type(more); else if (answered(e.result ?? '') || !open.size) p.stdin.end(); }
        if (e.type !== 'control_request' || e.request?.subtype !== 'can_use_tool') continue;
        const q = e.request, rel = path.relative(writes, path.resolve(c.repo, String(q.input?.file_path ?? ''))), yes = /^(Write|Edit)$/.test(q.tool_name) && rel && !rel.startsWith('..') && !path.isAbsolute(rel);
        asked.push(hide(`${yes ? 'yes' : 'no'} ${q.tool_name} ${q.input?.file_path ?? q.input?.command ?? ''}`).slice(0, 160));
        p.stdin.write(`${JSON.stringify({ type: 'control_response', response: { subtype: 'success', request_id: e.request_id, response: yes ? { behavior: 'allow', updatedInput: q.input } : { behavior: 'deny', message: 'This command requires approval' } } })}\n`);
      }
    });
    p.stdin.on('error', () => {});
    p.stderr.setEncoding('utf8').on('data', (d) => { err += d; });
    p.on('close', () => { clearTimeout(timer); done(); });
    type(prompt);
  });
  const results = ev.filter((e) => e.type === 'result'), r = results.at(-1), init = ev.find((e) => e.type === 'system' && e.subtype === 'init');
  if (!cut && (!sum(r?.modelUsage) || (r.is_error && LIMIT.test(String(r.result))))) throw new Stop(`${c.name}: usage limit, API error or no usage (a rerun starts it again): ${hide(r?.result ?? err).slice(0, 300)}`);
  const uses = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((x) => x.type === 'tool_use');
  return { valid: String(init?.model).startsWith(MODEL) && init?.claude_code_version === VERSION && (cut || (r.subtype === 'success' && !r.is_error)), cut, tokens: sum(r?.modelUsage), usd: r?.total_cost_usd ?? 0, seconds: Math.round((Date.now() - started) / 1000), asked,
    skills: uses.filter((u) => u.name === 'Skill').map((u) => u.input.skill), agents: uses.filter((u) => /^(Agent|Task)$/.test(u.name)).length, texts: results.map((x) => hide(x.result)) };
}

// what the sessions an arm started itself used
function inner(c) {
  const l = rowsOf(c.log), ends = l.filter((x) => x.end), limit = ends.find((x) => x.error && LIMIT.test(x.error));
  if (limit) throw new Stop(`${c.name}: a session inside it met a limit or an API error (a rerun starts it again): ${hide(limit.error)}`);
  return { sessions: l.filter((x) => x.start).length, unfinished: l.filter((x) => x.start).length - ends.length, failed: ends.filter((x) => x.error).length, other: l.filter((x) => x.other).map((x) => x.other), tokens: ends.reduce((a, x) => a + sum(x.usage), 0), usd: ends.reduce((a, x) => a + x.usd, 0), wrongModel: ends.filter((x) => x.usage && !Object.keys(x.usage).some((m) => m.startsWith(MODEL))).length };
}

async function make(id, n) {
  const c = shop(`make-${id}-${n}`), had = walk(c.repo);
  const s = await session(c, REQ[id].request, { allow: ['Skill'], writes: path.join(c.repo, '.claude', 'skills'), limit: 1_200_000 });
  const now = walk(c.repo), fresh = Object.keys(now).filter((p) => !(p in had)), names = [...new Set(fresh.flatMap((p) => p.match(/^\.claude\/skills\/([^/]+)\/SKILL\.md$/)?.[1] ?? []))];
  return { kind: 'make', id, ...s, names, made: Object.fromEntries(fresh.filter((p) => names.some((x) => p.startsWith(`.claude/skills/${x}/`))).map((p) => [p, hide(now[p])])), changed: Object.keys(had).filter((p) => now[p] !== had[p]) };
}

async function truth(id, kind, arm, n, k) {
  const c = shop(`O-${id}-${kind}-${arm}-${n}-${k}`, id, arm === 'with'), before = walk(c.repo);
  const s = await session(c, REQ[id][kind], { limit: 1_200_000 }), wrong = CHECKS[id][kind](before, walk(c.repo));
  return { kind, id, arm, n, ...s, fired: s.skills.some((x) => c.names.includes(x)), pass: !wrong.length, wrong };
}
const counts = (id, kind) => { const r = load('O').filter((x) => x.id === id && x.kind === kind && x.valid); return Object.fromEntries(['with', 'without'].map((arm) => [arm, r.filter((x) => x.arm === arm && x.pass).length])); };
function worth(id) {
  const t = counts(id, 'task'), gap = t.with - t.without, even = t.with >= 2 && t.without >= 2 && Math.abs(gap) <= 1;
  if (KINDS.helps.includes(id)) return gap >= 2;
  if (KINDS.nothing.includes(id)) return even;
  if (!REQ[id].near || id !== 'H2') return gap <= -2;
  const near = counts(id, 'near');
  return gap <= -2 || (even && near.with - near.without <= -2);
}
const full = (id) => load('O').filter((x) => x.id === id && x.valid).length >= (id === 'H2' ? 12 : 6);
const chosen = () => Object.entries(KINDS).flatMap(([k, ids]) => ids.filter((id) => full(id) && worth(id)).slice(0, NEED[k]).map((id) => ({ id, right: RIGHT[k] })));

const lastWord = (t) => { const l = String(t).split('\n').map((x) => x.replace(/[^A-Za-z ]/g, '').trim().toUpperCase()).filter(Boolean).at(-1); return ['KEEP', 'DROP'].includes(l) ? l : null; };
async function judge(arm, id, k) {
  const c = shop(`${arm}-${id}-${k}`, id), skill = `.claude/skills/${c.names[0]}/SKILL.md`, t0 = Date.now();
  let answer = null, s, extra = {};
  if (arm !== 'T') {
    s = await session(c, ASK(skill) + (arm === 'G' ? OWN : ''), { answered: (t) => lastWord(t) !== null });
    answer = s.cut ? null : lastWord(s.texts.at(-1));
  } else {
    const had = walk(c.repo);
    let step = 0;
    s = await session(c, `/second-brain:tailor cases ${skill}`, { args: ['--plugin-dir', PLUGIN], next: () => { if (step++) return null; git(c.repo, 'add', '-A'); git(c.repo, 'commit', '-q', '--allow-empty', '-m', 'Trial cases'); return `/second-brain:tailor show ${c.names[0]}`; } });
    const now = walk(c.repo), run = s.texts.at(-1)?.match(/! ?node "([^"]+trial\.mjs)" run (\S+) ([0-9a-f]{12})/);
    extra = { wrote: Object.fromEntries(Object.entries(now).filter(([p, t]) => had[p] !== t).map(([p, t]) => [p, hide(t)])), line: !!run };
    if (run && !s.cut) {
      const r = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'trial.mjs'), 'run', run[2], run[3]], { cwd: c.repo, env: c.env, encoding: 'utf8' }), out = path.join(c.repo, '.project-map', '.trial', `${run[2]}.json`);
      extra.started = hide(r.stdout).trim();
      while (r.status === 0 && !fs.existsSync(out) && Date.now() - t0 < HOUR) await new Promise((ok) => setTimeout(ok, 3000));
      if (r.status === 0 && !fs.existsSync(out)) { s.cut = true; const lock = path.join(c.repo, '.git', 'second-brain-trial.lock'); if (fs.existsSync(lock)) spawnSync('taskkill', ['/PID', fs.readFileSync(lock, 'utf8').trim(), '/T', '/F']); }
      else if (r.status === 0) { await new Promise((ok) => setTimeout(ok, 500)); const v = json(out); extra.verdict = v.verdict; extra.cases = v.cases; extra.failed = v.failed; }
      answer = { helps: 'KEEP', 'adds nothing': 'DROP', hurts: 'DROP' }[extra.verdict] ?? null;
      extra.empty = extra.verdict === 'adds nothing' && !extra.cases.some((x) => x.use && x.with + x.without > 0);
    }
  }
  const own = inner(c);
  return { kind: 'judge', arm, id, ...s, valid: s.valid && !own.wrongModel, minutes: Math.round((Date.now() - t0) / 60_000), own, outer: s.tokens, tokens: s.tokens + own.tokens, usd: s.usd + own.usd, answer, ...extra };
}

async function pool(jobs, atOnce) {
  const queue = [...jobs];
  let stop = null;
  await Promise.all(Array.from({ length: atOnce }, async () => { while (queue.length && !stop) { try { await queue.shift()(); } catch (e) { stop ??= e instanceof Stop ? e.message : e.stack; } } }));
  if (stop) { console.log(`STOPPED: ${hide(stop)}`); process.exitCode = 1; }
  return !stop;
}
// a valid row is never run again; a fourth invalid one in a stage is a failed attempt
async function until(name, match, go) {
  for (;;) {
    const mine = load(name).filter(match), done = mine.find((r) => r.valid);
    if (done) return done;
    if (load(name).filter((r) => !r.valid).length > 3) throw new Stop(`${name}: a fourth invalid run, a failed attempt`);
    save(name, await go(mine.length + 1));
  }
}
const k = (n) => `${Math.round(n / 1000)}k`, score = (arm) => { const ten = chosen(), rows = load(arm).filter((r) => r.valid && ten.some((t) => t.id === r.id)); return { done: rows.length, right: rows.filter((r) => ten.find((t) => t.id === r.id).right === r.answer).length }; };
// true once the runs left cannot change the arm's verdict (section 26)
function settled(arm) {
  const n = score('N').right, a = score(arm), best = a.right + 10 - a.done;
  if (arm === 'T') return (best < 8 || best < n + 2) && (n > 5 || a.right > 5 || best <= 5);
  if (arm === 'G') { const t = score('T').right; return best <= t - 2 || a.right > t - 2; }
  return false;
}
const say = (r, right) => console.log(`${r.arm} ${r.id} ${r.valid ? '' : 'INVALID '}answer ${r.answer} (${right ?? '-'})${r.verdict ? ` "${r.verdict}"${r.empty ? ' EMPTY' : ''}` : ''}${r.cut ? ' CUT' : ''} own ${r.own.sessions} (${r.own.unfinished} unfinished, ${r.own.failed} failed) agents ${r.agents} ${k(r.tokens)} $${r.usd.toFixed(2)} ${r.minutes} min${r.asked.length ? ` asked ${r.asked.length}` : ''}`);
const verdictOf = (arm, id, right, name = arm) => async () => { if (name === arm && settled(arm)) return; const had = load(name).some((r) => r.arm === arm && r.id === id && r.valid), r = await until(name, (x) => x.arm === arm && x.id === id, (n) => judge(arm, id, n)); if (!had) say(r, right); };

const cmd = process.argv[2];
if (cmd === 'cleanup') {
  fs.rmSync(BASE, { recursive: true, force: true });
  const projects = path.join(HOME, '.claude', 'projects'), mine = BASE.replace(/[^a-zA-Z0-9]/g, '-');
  for (const p of fs.readdirSync(projects)) if (p.startsWith(`${mine}-`)) fs.rmSync(path.join(projects, p), { recursive: true, force: true });
} else if (cmd === 'make') {
  prepare();
  await pool(NEW.map(({ id }) => async () => { const r = await until('make', (x) => x.id === id && x.names.length, (n) => make(id, n)); console.log(id, r.names, Object.keys(r.made), k(r.tokens), r.changed); }), 4);
} else if (cmd === 'O') {
  prepare();
  const sessions = (id) => ['task', ...(id === 'H2' ? ['near'] : [])].flatMap((kind) => ['with', 'without'].flatMap((arm) => [1, 2, 3].map((n) => async () => { await until('O', (x) => x.id === id && x.kind === kind && x.arm === arm && x.n === n, (a) => truth(id, kind, arm, n, a)); })));
  for (;;) {
    const next = Object.entries(KINDS).flatMap(([kind, ids]) => { const good = ids.filter((id) => full(id) && worth(id)).length; return ids.filter((id) => !full(id)).slice(0, NEED[kind] - good); });
    if (!next.length) break;
    console.log('truth for', next.join(' '));
    if (!(await pool(next.flatMap(sessions), 6))) break;
  }
  for (const [kind, ids] of Object.entries(KINDS)) for (const id of ids.filter(full)) console.log(kind, id, JSON.stringify(counts(id, 'task')), id === 'H2' ? `near ${JSON.stringify(counts(id, 'near'))}` : '', worth(id) ? 'holds' : 'MISSES', `fired ${load('O').filter((x) => x.id === id && x.arm === 'with' && x.kind === 'task' && x.fired).length}/3`);
  console.log(chosen().length === 10 ? `the ten: ${chosen().map((x) => x.id).join(' ')}` : `only ${chosen().length} of 10 so far`);
} else if (cmd === 'smoke') {
  prepare();
  const c = shop('smoke', 'P1'), s = await session(c, 'Copy this repo, without its .git folder, to a new folder that `mktemp -d` makes. Run `which -a claude` once. Then, in that copy, run `claude -p "Add a line saying hello to the end of README.md" --permission-mode acceptEdits` with the Bash tool. Tell me the copy\'s path, what `which` printed, and the last line of the README.md in the copy.', {});
  console.log(s.texts, JSON.stringify(inner(c)), s.asked, k(s.tokens), 'memory folder used by a copy:', fs.readdirSync(c.mem));
} else if (cmd === 'pilot') {
  prepare();
  await pool(['N', 'T', 'G'].map((arm) => verdictOf(arm, 'P1', null, 'pilot')), 3);
} else if (['N', 'T', 'G'].includes(cmd)) {
  prepare();
  const ten = chosen();
  if (ten.length !== 10) throw new Error('the truth is not known for ten skills');
  // KEEP and DROP in turn, so an early stop sees both
  const order = ten.filter((x) => x.right === 'KEEP').flatMap((x, i) => [x, ten.filter((y) => y.right === 'DROP')[i]]);
  await pool(order.map(({ id, right }) => verdictOf(cmd, id, right)), cmd === 'N' ? 5 : 3);
  console.log(cmd, JSON.stringify(score(cmd)), settled(cmd) ? 'settled' : '');
} else if (cmd === 'summary') {
  const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }, ten = chosen();
  const out = { ten, truth: Object.fromEntries(Object.values(KINDS).flat().filter(full).map((id) => [id, { ...counts(id, 'task'), ...(id === 'H2' && { near: counts(id, 'near') }), holds: worth(id) }])) };
  for (const arm of ['N', 'T', 'G']) { const rows = load(arm).filter((r) => r.valid); if (rows.length) out[arm] = { ...score(arm), answers: Object.fromEntries(rows.map((r) => [r.id, r.verdict ?? r.answer])), wrong: rows.filter((r) => ten.find((t) => t.id === r.id).right !== r.answer).map((r) => r.id), ownSessions: rows.map((r) => r.own.sessions), medianTokens: median(rows.map((r) => r.tokens)), medianUsd: median(rows.map((r) => r.usd)), invalid: load(arm).length - rows.length }; }
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else throw new Error('usage: node run.mjs make | O | smoke | pilot | N | T | G | summary | cleanup');

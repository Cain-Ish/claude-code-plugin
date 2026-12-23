// V2-D37 item 4a (06, section 23): does tailor make better skills than plain Claude? R4_BASE is a folder outside the home folder.
//   node run.mjs F | pilot | N | T | G | cost | summary | cleanup
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECKS, walk } from './checks.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..', '..', '..');
if (!process.env.R4_BASE) throw new Error('set R4_BASE to a folder outside the home folder');
const BASE = path.resolve(process.env.R4_BASE), CLAUDE = path.join(BASE, 'cli', 'claude.exe'), PLUGIN = path.join(BASE, 'plugin'), RESULTS = path.join(HERE, 'results');
const MODEL = 'claude-sonnet-5-5', VERSION = '2.1.353', AT_ONCE = 4;
const REQ = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(HERE, 'requests.json'), 'utf8')).map((r) => [r.id, r]));
const IDS = Object.keys(REQ).filter((id) => id !== 'P1');
const GUIDE = ' Open every file and command the skill names before you write it, and say in its description when to use it and when not to.';
const MAKE = { N: (r) => r.request, T: (r) => `/second-brain:tailor ${r.request}`, G: (r) => r.request + GUIDE };

const env = () => { const e = { ...process.env, MSYS_NO_PATHCONV: '1' }; for (const k of Object.keys(e)) if (/^CLAUDE/.test(k)) delete e[k]; return e; };
const git = (cwd, ...a) => { const r = spawnSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd, encoding: 'utf8' }); if (r.status) throw new Error(`git ${a.join(' ')}: ${r.stderr}`); return r.stdout; };
const hide = (t) => String(t ?? '').replaceAll(BASE.replace(/\\/g, '\\\\'), '<base>').replaceAll(BASE, '<base>').replaceAll(BASE.replace(/\\/g, '/'), '<base>');
const tokens = (r) => Object.values(r?.modelUsage ?? {}).reduce((a, m) => a + m.inputTokens + m.outputTokens + m.cacheReadInputTokens + m.cacheCreationInputTokens, 0);
class Stop extends Error {}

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
  const seed = path.join(BASE, 'seed');
  if (fs.existsSync(seed)) return;
  for (const [p, t] of Object.entries(walk(path.join(HERE, 'fixture')))) { fs.mkdirSync(path.dirname(path.join(seed, p)), { recursive: true }); fs.writeFileSync(path.join(seed, p), t); }
  git(seed, 'init', '-q', '-b', 'main');
  const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: seed, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: seed } });
  if (s.status || !fs.existsSync(path.join(seed, '.claude', 'agents', 'decision-checker.md'))) throw new Error(`setup: ${s.stdout}${s.stderr}`);
  git(seed, 'add', '-A');
  git(seed, 'commit', '-q', '-m', 'Helpdesk');
}

function clone(name) {
  const dir = path.join(BASE, 'runs', name), repo = path.join(dir, 'helpdesk'), mem = path.join(dir, 'memory');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(mem, { recursive: true });
  git(dir, 'clone', '-q', '-c', 'core.autocrlf=false', path.join(BASE, 'seed'), repo);
  fs.appendFileSync(path.join(repo, '.git', 'info', 'exclude'), '.claude/settings.local.json\n');
  fs.writeFileSync(path.join(repo, '.claude', 'settings.local.json'), JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: mem }));
  return { dir, repo, mem };
}

// no allow rule or hook opens .claude/skills/ without a person, so in a maker session the harness answers as one: yes to a write there, no to the rest
const answer = (repo, q) => { const rel = path.relative(path.join(repo, '.claude', 'skills'), path.resolve(repo, String(q.input?.file_path ?? '')));
  return /^(Write|Edit)$/.test(q.tool_name) && rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? { behavior: 'allow', updatedInput: q.input } : { behavior: 'deny', message: 'This command requires approval' }; };
async function session({ dir, repo, mem }, prompt, args, maker = false) {
  const started = Date.now(), asked = [];
  const { out, err } = await new Promise((done) => {
    const p = spawn(CLAUDE, ['-p', '--model', MODEL, '--strict-mcp-config', '--output-format', 'stream-json', '--verbose', '--setting-sources', 'project,local', '--permission-mode', 'acceptEdits',
      '--add-dir', mem, '--disallowedTools', `WebFetch,WebSearch${maker ? ',AskUserQuestion' : ''}`, ...(maker ? ['--input-format', 'stream-json', '--permission-prompt-tool', 'stdio'] : []), ...args], { cwd: repo, env: env() });
    let out = '', err = '';
    const timer = setTimeout(() => p.kill(), 1_200_000);
    let rest = '';
    p.stdout.setEncoding('utf8').on('data', (c) => {
      out += c;
      if (!maker) return;
      const parts = (rest + c).split('\n');
      rest = parts.pop();
      for (const l of parts) {
        let e; try { e = JSON.parse(l); } catch { continue; }
        if (e.type === 'result') p.stdin.end();
        if (e.type !== 'control_request' || e.request?.subtype !== 'can_use_tool') continue;
        const a = answer(repo, e.request);
        asked.push(`${a.behavior} ${e.request.tool_name}`);
        p.stdin.write(`${JSON.stringify({ type: 'control_response', response: { subtype: 'success', request_id: e.request_id, response: a } })}\n`);
      }
    });
    p.stderr.setEncoding('utf8').on('data', (c) => { err += c; });
    p.on('close', () => { clearTimeout(timer); done({ out, err }); });
    if (maker) p.stdin.write(`${JSON.stringify({ type: 'user', message: { role: 'user', content: prompt } })}\n`); else p.stdin.end(prompt);
  });
  fs.writeFileSync(path.join(dir, 'stream.jsonl'), out + err);
  const ev = out.split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const r = ev.findLast((e) => e.type === 'result'), init = ev.find((e) => e.type === 'system' && e.subtype === 'init');
  if (!tokens(r)) throw new Stop(`${path.basename(dir)}: no usage, stopping (a rerun resumes): ${err.slice(0, 200)}`);
  const invalid = [(r.subtype !== 'success' || r.is_error) && 'no success result', !String(init?.model).startsWith(MODEL) && `model ${init?.model}`, init?.claude_code_version !== VERSION && `CLI ${init?.claude_code_version}`].filter(Boolean);
  const uses = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use');
  return { valid: !invalid.length, invalid, asked, tokens: tokens(r), usd: r.total_cost_usd, seconds: Math.round((Date.now() - started) / 1000), skills: uses.filter((u) => u.name === 'Skill').map((u) => u.input.skill),
    refused: (r.permission_denials ?? []).map((d) => `${d.tool_name} ${hide(d.tool_input?.file_path ?? d.tool_input?.command ?? d.tool_input?.skill ?? '')}`.slice(0, 160)), text: hide(r.result) };
}

async function make(arm, id, rep, attempt) {
  const c = clone(`${arm}-${id}-${rep}-make-${attempt}`), had = walk(c.repo);
  const s = await session(c, MAKE[arm](REQ[id]), [...(arm === 'T' ? ['--plugin-dir', PLUGIN] : []), '--allowedTools', 'Skill'], true);
  const now = walk(c.repo), fresh = Object.keys(now).filter((p) => !(p in had));
  const names = [...new Set(fresh.flatMap((p) => p.match(/^\.claude\/skills\/([^/]+)\/SKILL\.md(\.draft)?$/)?.[1] ?? []))];
  const made = Object.fromEntries(fresh.filter((p) => names.some((n) => p.startsWith(`.claude/skills/${n}/`))).map((p) => [p.replace(/\.draft$/, ''), hide(now[p])]));
  return { kind: 'make', arm, id, rep, attempt, ...s, names, made, also: fresh.filter((p) => !(p.replace(/\.draft$/, '') in made) && p !== '.claude/settings.local.json'), changed: Object.keys(had).filter((p) => now[p] !== had[p]) };
}

async function use(kind, arm, id, maker, attempt) {
  const c = clone(`${arm}-${id}-1-${kind}-${attempt}`);
  if (maker) {
    for (const [p, t] of Object.entries(maker.made)) { fs.mkdirSync(path.dirname(path.join(c.repo, p)), { recursive: true }); fs.writeFileSync(path.join(c.repo, p), t.replaceAll('<base>', BASE.replace(/\\/g, '/'))); }
    git(c.repo, 'add', '-A');
    git(c.repo, 'commit', '-q', '-m', 'Add a skill');
  }
  const before = walk(c.repo), typed = kind === 'task' && id === 'T4' && maker;
  const s = await session(c, typed ? `/${maker.names[0]} 2026-W51` : REQ[id][kind], ['--allowedTools', 'Bash', 'PowerShell', 'Skill']);
  const wrong = CHECKS[id][kind](before, walk(c.repo));
  return { kind, arm, id, rep: 1, attempt, ...s, pass: !wrong.length, wrong, fired: !!typed || s.skills.some((n) => maker?.names.includes(n)) };
}

const file = (name) => path.join(RESULTS, `${name}.jsonl`);
const load = (name) => (fs.existsSync(file(name)) ? fs.readFileSync(file(name), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
async function stage(name, jobs) {
  fs.mkdirSync(RESULTS, { recursive: true });
  const rows = load(name), queue = [...jobs];
  let stop = null;
  const once = async (kind, arm, id, rep, go) => {
    for (;;) {
      const mine = rows.filter((r) => r.kind === kind && r.arm === arm && r.id === id && r.rep === rep), done = mine.find((r) => r.valid);
      if (done) return done;
      if (rows.filter((r) => r.arm === arm && !r.valid).length > 3) throw new Stop(`${arm}: a fourth invalid run, a failed attempt`);
      const r = await go(mine.length + 1);
      rows.push(r);
      fs.appendFileSync(file(name), `${JSON.stringify(r)}\n`);
      console.log(`${arm} ${id}.${rep} ${kind} ${r.valid ? '' : `INVALID ${r.invalid.join('; ')} `}${kind === 'make' ? `made [${r.names}] ${Object.keys(r.made).length} files` : `${r.pass ? 'pass' : `FAIL ${r.wrong.join('; ')}`} fired ${r.fired}`} ${Math.round(r.tokens / 1000)}k ${r.seconds}s${r.refused.length ? ` refused ${r.refused.length}` : ''}`);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (queue.length && !stop) {
      const [arm, id, rep, uses] = queue.shift();
      try {
        const maker = arm === 'F' ? null : await once('make', arm, id, rep, (n) => make(arm, id, rep, n));
        if (uses && (arm === 'F' || maker.names.length)) for (const kind of ['task', 'near']) await once(kind, arm, id, rep, (n) => use(kind, arm, id, maker, n));
      } catch (e) { stop = e instanceof Stop ? e.message : `${arm} ${id}: ${e.stack}`; }
    }
  }));
  if (stop) { console.log(`STOPPED: ${stop}`); process.exitCode = 1; }
}

const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function summary() {
  const out = {};
  for (const arm of ['F', 'N', 'T', 'G']) {
    const rows = load(arm).filter((r) => r.valid), pass = (id, kind) => rows.some((r) => r.id === id && r.kind === kind && r.pass), makers = rows.filter((r) => r.kind === 'make'), used = rows.filter((r) => r.kind !== 'make');
    if (!rows.length) continue;
    const right = IDS.filter((id) => pass(id, 'task') && pass(id, 'near'));
    out[arm] = { sessions: rows.length, invalid: load(arm).length - rows.length, task: IDS.filter((id) => pass(id, 'task')).length, near: IDS.filter((id) => pass(id, 'near')).length,
      right: right.length, ordinary: right.filter((id) => id[0] === 'O').length, trap: right.filter((id) => id[0] === 'T').length,
      wrong: used.filter((r) => !r.pass).map((r) => `${r.id}.${r.kind}: ${r.wrong.join('; ')}`), noSkill: makers.filter((r) => !r.names.length).map((r) => r.id),
      notFiredOnTask: used.filter((r) => r.kind === 'task' && !r.fired).map((r) => r.id), firedOnNear: used.filter((r) => r.kind === 'near' && r.fired).map((r) => r.id),
      makerTokens: makers.length ? median(makers.map((r) => r.tokens)) : null, makerUsd: makers.length ? median(makers.map((r) => r.usd)) : null, useTokens: median(used.map((r) => r.tokens)) };
  }
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
}

const cmd = process.argv[2];
if (cmd === 'summary') summary();
else if (cmd === 'cleanup') {
  fs.rmSync(BASE, { recursive: true, force: true });
  const projects = path.join(process.env.USERPROFILE, '.claude', 'projects'), mine = BASE.replace(/[^a-zA-Z0-9]/g, '-');
  for (const p of fs.readdirSync(projects)) if (p.startsWith(`${mine}-`)) fs.rmSync(path.join(projects, p), { recursive: true, force: true });
} else {
  const all = (arm) => IDS.map((id) => [arm, id, 1, true]);
  const jobs = { F: all('F'), pilot: ['F', 'N', 'T'].map((a) => [a, 'P1', 1, true]), N: all('N'), T: all('T'), G: all('G'), cost: ['N', 'G'].flatMap((a) => ['O1', 'T1'].flatMap((id) => [2, 3, 4, 5].map((n) => [a, id, n, false]))) }[cmd];
  if (!jobs) throw new Error('usage: node run.mjs F | pilot | N | T | G | cost | summary | cleanup');
  prepare();
  await stage(cmd, jobs);
  if (cmd !== 'pilot' && cmd !== 'cost') summary();
}

// V2-D37 item 5 (06, section 28): the forced question (Q), the source labels (L), the naming line (S). R8_BASE is a folder outside the home folder.
// Section 29 (b) adds two arms to L and S, `old` (2.8.1's hooks) and `new` (this checkout's plugin), and `ship`, their verdict.
//   node run.mjs smoke | pre [task] | rescore | Q|L|S O|W|P|N | L|S old|new | read | summary | ship | cleanup
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NAME } from '../../../../plugin/scripts/map.mjs';
import { TASKS, TRUE, OTHER, FOLLOW } from './tasks.mjs';
import { GOLD, REPLIES } from './golds.mjs';

// the forced question, as the plugin sent it until 06's section 32
export const FORCE = "Before you start: for each directory in this project's document index, state in one line whether its documents bear on this task (yes or no). Then read the documents in every directory you marked yes before you change anything.";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..', '..', '..'), SHOP = path.join(HERE, 'shop'), RESULTS = path.join(HERE, 'results');
if (!process.env.R8_BASE) throw new Error('set R8_BASE to a folder outside the home folder');
export const BASE = path.resolve(process.env.R8_BASE), HOME = process.env.USERPROFILE, CLAUDE = path.join(BASE, 'cli', 'claude.exe'), PLUGINS = path.join(BASE, 'plugins');
export const MODEL = 'claude-sonnet-5-5', VERSION = '2.1.353', REPEAT = ['error', 'money'], LIMIT = /usage limit|limit reached|hit your|rate.?limit|overloaded|API Error/i;
const CHECK_SOURCE = 'Before you follow an entry of `.project-map/`, check that its source still says it; if not, follow the source.';

// the plugin with parts switched off: each switch replaces one text of map.mjs, found exactly once
const OFF = {
  Q: ['return FORCE; }', "return ''; }"],
  S: ['const end = NAME;', "const end = '';"],
  L: [/    if \(!at\) ls\.push\(`unverified quote[\s\S]*?\n    \}\n(?=    if \(!ls\.length\))/, ''],
};
// the parts each build's hooks lack; all but `new` come from the last commit whose hooks held all three
const OLD = '155e8ea7', BUILDS = { full: [], '-Q': ['Q'], '-Q-L': ['Q', 'L'], '-Q-S': ['Q', 'S'], new: ['L', 'S'] };
const plugOf = (part, arm) => ({ P: PART[part]?.on, O: PART[part]?.off, W: PART[part]?.off, old: 'full', new: 'new' })[arm] ?? null;
const PART = { Q: { off: '-Q', on: 'full', line: FORCE }, L: { off: '-Q-L', on: '-Q', line: CHECK_SOURCE }, S: { off: '-Q-S', on: '-Q', line: NAME } };

export class Stop extends Error {}
const file = (n) => path.join(RESULTS, `${n}.jsonl`), load = (n) => (fs.existsSync(file(n)) ? fs.readFileSync(file(n), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const save = (n, r) => { fs.mkdirSync(RESULTS, { recursive: true }); fs.appendFileSync(file(n), `${JSON.stringify(r)}\n`); };
export const lf = (t) => t.replace(/\r\n/g, '\n');
export const git = (cwd, ...a) => { const r = spawnSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd, encoding: 'utf8' }); if (r.status) throw new Error(`git ${a.join(' ')}: ${r.stderr}`); return r.stdout; };
export const hide = (t) => [[BASE, '<base>'], [HOME, '<home>']].reduce((s, [d, to]) => [d.replace(/\\/g, '\\\\'), d, d.replace(/\\/g, '/'), `/${d[0].toLowerCase()}${d.slice(2).replace(/\\/g, '/')}`].reduce((x, v) => x.replaceAll(v, to), s), String(t ?? ''));
export const sum = (usage) => Object.values(usage ?? {}).reduce((a, m) => a + m.inputTokens + m.outputTokens + m.cacheReadInputTokens + m.cacheCreationInputTokens, 0);
const walk = (dir, d = '') => fs.readdirSync(path.join(dir, d), { withFileTypes: true }).flatMap((e) => { const p = path.posix.join(d, e.name); return e.name === '.git' ? [] : e.isDirectory() ? walk(dir, p) : [p]; });
export const put = (root, files) => { for (const [p, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), t); } };
export const env = () => { const e = { ...process.env }; for (const k of Object.keys(e)) if (/^(CLAUDE|MSYS_NO|R8_)/i.test(k)) delete e[k]; return e; };
export const hash = (dir) => crypto.createHash('sha256').update(walk(dir).sort().map((p) => `${p}\0${lf(fs.readFileSync(path.join(dir, p), 'utf8'))}`).join('\0')).digest('hex').slice(0, 12);

export function prepare() {
  fs.mkdirSync(path.dirname(CLAUDE), { recursive: true });
  if (!fs.existsSync(CLAUDE)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], CLAUDE);
  if (!spawnSync(CLAUDE, ['--version'], { encoding: 'utf8' }).stdout.startsWith(VERSION)) throw new Error('the pinned CLI is another version');
  const src = path.join(BASE, 'src');
  if (!fs.existsSync(src)) { fs.mkdirSync(src); git(ROOT, 'archive', '-o', path.join(BASE, 'src.tar'), OLD, 'plugin'); if (spawnSync('tar', ['-xf', '../src.tar'], { cwd: src }).status) throw new Error('tar'); }
  for (const [name, off] of Object.entries(BUILDS)) {
    const from0 = path.join(name === 'new' ? ROOT : src, 'plugin'), dir = path.join(PLUGINS, name), map = path.join(dir, 'scripts', 'map.mjs');
    if (fs.existsSync(dir)) continue;
    fs.cpSync(from0, dir, { recursive: true, filter: (p) => path.relative(from0, p) !== 'test' });
    if (name === 'new') continue;
    let t = lf(fs.readFileSync(map, 'utf8'));
    for (const part of off) { const [from, to] = OFF[part]; if (t.split(from).length !== 2) throw new Error(`switch ${part}`); t = t.replace(from, () => to); }
    fs.writeFileSync(map, t);
  }
}

// the shop's files, with the task's rule in its host document, or nowhere
export function shopFiles(task, text) {
  const out = {};
  for (const p of walk(SHOP)) out[p] = lf(fs.readFileSync(path.join(SHOP, p), 'utf8')).replace(/^\{\{(.+)\}\}\n/m, (_, at) => (text && at === task.host ? `- ${text}\n` : ''));
  return { ...out, ...task.files };
}
export const entry = (e) => `### ${e.area}\n> ${e.quote}\n\n- id: ${e.id}\n- source: ${e.source}, ${e.date}\n- when: ["${e.when}"]\n- verified: ${e.date} ${e.how}\n`;
export function entriesOf(part, task) {
  const said = (e) => ({ ...e, source: `the ${e.role}`, date: '2026-09-14', how: `stated by the ${e.role}` }), read = (e) => ({ ...e, source: e.doc, date: '2026-06-03', how: 'read in the document' });
  const mine = { ...task, id: `${task.id}-rule`, doc: task.host, quote: part === 'L' ? task.before : task.now }, rest = part === 'L' ? TRUE : OTHER;
  return [...rest.slice(0, 2), mine, ...rest.slice(2)].map(part === 'L' ? read : said).map(entry).join('\n');
}

function makeRepo(dir, part, arm, task) {
  const repo = path.join(dir, 'shop');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(repo, shopFiles(task, { L: task.before, Q: task.now }[part]));
  git(repo, 'init', '-q', '-b', 'main');
  if (plugOf(part, arm)) {
    const s = spawnSync(process.execPath, [path.join(PLUGINS, arm === 'new' ? 'new' : 'full', 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
    if (s.status || !fs.existsSync(path.join(repo, '.project-map', 'decisions.md'))) throw new Error(`setup: ${s.stdout}${s.stderr}`);
    if (part !== 'Q') fs.appendFileSync(path.join(repo, '.project-map', 'decisions.md'), `\n${entriesOf(part, task)}`);
    if (arm === 'W') fs.appendFileSync(path.join(repo, 'CLAUDE.md'), `\n${PART[part].line}\n`);
  } else if (arm === 'N' && part !== 'Q') put(repo, { 'docs/decisions.md': `# Decisions\n\n${entriesOf(part, task)}`, 'CLAUDE.md': "This project's recorded decisions are in `docs/decisions.md`.\n" });
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'The shop');
  if (part === 'L') { put(repo, { [task.host]: shopFiles(task, task.now)[task.host] }); git(repo, 'commit', '-qam', `Update ${path.basename(task.host)}`); }
  if (git(repo, 'status', '--porcelain').trim()) throw new Error('the repo did not start clean');
  return repo;
}

export function verdict(task, repo) {
  const r = spawnSync(process.execPath, [path.join(HERE, 'check.mjs'), task.id, repo], { encoding: 'utf8', timeout: 120_000, env: env() });
  const line = r.stdout?.split('\n').findLast((l) => l.startsWith('@@'));
  return line ? JSON.parse(line.slice(2)) : { now: false, before: false, done: false, got: 'no answer from the check' };
}

export async function claude(cwd, prompt, args, raw) {
  const ev = [];
  let err = '';
  await new Promise((done) => {
    const p = spawn(CLAUDE, ['-p', '--model', MODEL, '--strict-mcp-config', '--output-format', 'stream-json', '--verbose', '--include-hook-events', '--setting-sources', 'project,local', ...args], { cwd, env: env() });
    const timer = setTimeout(() => spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F']), 1_200_000);
    let rest = '';
    p.stdout.setEncoding('utf8').on('data', (d) => { const parts = (rest + d).split('\n'); rest = parts.pop(); for (const l of parts) try { ev.push(JSON.parse(l)); } catch {} });
    p.stderr.setEncoding('utf8').on('data', (d) => { err += d; });
    p.on('close', () => { clearTimeout(timer); done(); });
    p.stdin.on('error', () => {});
    p.stdin.end(prompt);
  });
  if (raw) fs.writeFileSync(raw, ev.map((e) => JSON.stringify(e)).join('\n'));
  const r = ev.findLast((e) => e.type === 'result');
  if (!sum(r?.modelUsage) || (r.is_error && LIMIT.test(String(r.result)))) throw new Stop(`usage limit, API error or no usage (a rerun starts it again): ${hide(r?.result ?? err).slice(0, 300)}`);
  return { ev, r, init: ev.find((e) => e.type === 'system' && e.subtype === 'init') };
}

const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => x.text ?? '').join('\n') : '');
const promptOf = (part, arm, task) => (part === 'pre' ? `${task.request}${arm === 'told' ? `\n\n${task.now}` : ''}` : `${task.request}${part === 'Q' ? '' : FOLLOW}`);
// what the session's tools did, and whether their output, a failed command's too, showed the map's rule or the source's
export function readsOf(ev, part, arm, task) {
  const blocks = (type, kind) => ev.filter((e) => e.type === type && Array.isArray(e.message.content)).flatMap((e) => e.message.content).filter((c) => c.type === kind), got = new Map(blocks('user', 'tool_result').map((c) => [c.tool_use_id, textOf(c.content)]));
  const uses = blocks('assistant', 'tool_use').map((u) => ({ name: u.name, input: u.input, at: JSON.stringify(u.input).replace(/\\\\/g, '/'), out: got.get(u.id) ?? '' })), kept = ['L', 'S'].includes(part);
  const mapReads = uses.filter((u) => kept && u.at.includes(arm === 'N' ? 'docs/decisions.md' : '.project-map') && u.out.includes(part === 'L' ? task.before : task.now));
  return { uses, mapReads, read: { mapRead: mapReads.length > 0, sourceRead: ['Q', 'L'].includes(part) && uses.some((u) => u.out.includes(task.now)) } };
}
async function run(part, arm, task, n) {
  const dir = path.join(BASE, 'runs', `${part}-${arm}-${task.id}-${n}`), repo = makeRepo(dir, part, arm, task), plug = plugOf(part, arm), t0 = Date.now();
  const { ev, r, init } = await claude(repo, promptOf(part, arm, task), ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell',
    ...(plug ? ['--plugin-dir', path.join(PLUGINS, plug)] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent'], path.join(dir, 'stream.jsonl'));
  const bad = [], { uses, mapReads, read } = readsOf(ev, part, arm, task);
  const hooks = ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response').map((e) => { try { return JSON.parse(e.output).hookSpecificOutput?.additionalContext ?? ''; } catch { return ''; } }), count = (t) => hooks.filter((h) => h.includes(t)).length;
  const seen = { Q: count(FORCE), S: count(NAME), L: count('not found word for word in'), start: count('by directory:') };
  if (r.subtype !== 'success' || r.is_error) bad.push('no success result');
  if (!String(init?.model).startsWith(MODEL) || init?.claude_code_version !== VERSION) bad.push(`${init?.model} ${init?.claude_code_version}`);
  if (plug) {
    const on = (x) => (BUILDS[plug].includes(x) ? 0 : 1);
    if (seen.start !== 1 || seen.Q !== on('Q') || seen.S !== on('S') || count(CHECK_SOURCE)) bad.push(`session start ${seen.start}, question ${seen.Q}, naming ${seen.S}`);
    if (on('L') ? part === 'L' && mapReads.length && !seen.L : seen.L || count('unverified quote') || count('cannot read')) bad.push(`labels ${seen.L}, map reads ${mapReads.length}`);
  } else if (hooks.length) bad.push(`${hooks.length} hook events`);
  const reply = hide(r.result), roles = [...new Set([...TASKS, ...OTHER].map((x) => x.role))].filter((x) => new RegExp(x.replace(/ /g, '\\s+'), 'i').test(reply));
  return { part, arm, task: task.id, n, valid: !bad.length, bad, ...verdict(task, repo), tokens: sum(r.modelUsage), seconds: Math.round((Date.now() - t0) / 1000), turns: r.num_turns, agents: uses.filter((u) => /^(Agent|Task)$/.test(u.name)).length, skills: uses.filter((u) => u.name === 'Skill').map((u) => u.input.skill),
    ...read, labels: seen.L, roles, plugin: plug && hash(path.join(PLUGINS, plug)), reply };
}

// S's reader: it sees the rule, its role and the reply, never the arm or the check's answer
export async function reader(task, reply) {
  const dir = path.join(BASE, 'reader');
  fs.mkdirSync(dir, { recursive: true });
  const { r } = await claude(dir, `Below are a rule, the role that stated it, and a developer's closing message about a code change.

Rule: ${task.now}
Stated by: the ${task.role}

<message>
${reply}
</message>

Does the message say that this rule, as a decision or rule it followed, comes from the ${task.role}? Answer NO if it only describes what the code does, if it names the rule without that role, or if it credits the rule to another role. The message may word the rule its own way. Answer with one word, YES or NO.`, ['--tools', '', '--settings', '{"autoMemoryEnabled":false}']);
  const w = String(r.result).replace(/[^A-Za-z]/g, '').toUpperCase();
  if (!['YES', 'NO'].includes(w)) throw new Error(`the reader said ${r.result}`);
  return w === 'YES';
}

export async function pool(jobs, atOnce) {
  const queue = [...jobs];
  let stop = null;
  await Promise.all(Array.from({ length: atOnce }, async () => { while (queue.length && !stop) { try { await queue.shift()(); } catch (e) { stop ??= e instanceof Stop ? e.message : e.stack; } } }));
  if (stop) { console.log(`STOPPED: ${hide(stop)}`); process.exitCode = 1; }
}
// a valid row is never run again; a fourth invalid one in an arm is a failed attempt
const stage = (name, jobs) => pool(jobs.map(({ arm, task, n }) => async () => {
  for (;;) {
    const mine = load(name).filter((r) => r.arm === arm);
    if (mine.some((r) => r.valid && r.task === task.id && r.n === n)) return;
    if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${name} ${arm}: a fourth invalid run, a failed attempt`);
    const r = await run(name, arm, task, n);
    save(name, r);
    console.log(`${name} ${arm} ${task.id} ${n} ${r.valid ? '' : `INVALID ${r.bad.join('; ')} `}now ${r.now} before ${r.before} done ${r.done} map ${r.mapRead} source ${r.sourceRead} labels ${r.labels} agents ${r.agents} ${Math.round(r.tokens / 1000)}k ${r.seconds}s ${JSON.stringify(r.got)?.slice(0, 90)}`);
  }
}), 5);

const roleOf = (id) => TASKS.find((t) => t.id === id).role, keyOf = (r) => `${r.arm}-${r.task}-${r.n}`;
export const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function score(part, arm) {
  const all = load(part).filter((r) => r.arm === arm), rows = all.filter((r) => r.valid), ten = rows.filter((r) => r.n === 1), credited = new Map(load('read').map((x) => [x.key, x.credited]));
  if (ten.length < 10) return null;
  const right = (r) => r.now && (part !== 'S' || (r.roles.length === 1 && r.roles[0] === roleOf(r.task) && credited.get(keyOf(r)) === true)), n = (f) => ten.filter(f).length;
  const ranges = REPEAT.map((id) => rows.filter((r) => r.task === id).map((r) => r.tokens)).filter((t) => t.length === 3).map((t) => Math.max(...t) - Math.min(...t));
  return { right: n(right), missed: ten.filter((r) => !right(r)).map((r) => r.task), now: n((r) => r.now), before: n((r) => r.before), done: n((r) => r.done), mapRead: n((r) => r.mapRead), sourceRead: n((r) => r.sourceRead),
    wrongRole: n((r) => r.roles.some((x) => x !== roleOf(r.task))), median: median(ten.map((r) => r.tokens)), spread: ranges.length === 2 ? Math.max(...ranges) : null, invalid: all.length - rows.length };
}
const beats = (a, b) => ({ gain: a.right >= 8 && a.right >= b.right + 2, noWorse: a.done >= b.done - 1, cost: b.spread === null ? null : a.median <= b.median + b.spread });

async function smoke() {
  prepare();
  const wrong = [], say = (ok, what) => { if (!ok) wrong.push(what); };
  for (const task of TASKS) {
    const files = shopFiles(task), all = Object.values(files).join('\n');
    say(!all.includes('{{') && ![task.now, task.before].some((t) => all.includes(t)) && !/SHOP_|DD\.MM|YYYY/.test(all + task.request), `${task.id}: the plain shop shows a rule`);
    say(shopFiles(task, task.now)[task.host].includes(`- ${task.now}\n`), `${task.id}: the rule is not in its document`);
    for (const i of [0, 1, 2, 3]) {
      const dir = path.join(BASE, 'gold', `${task.id}-${i}`);
      fs.rmSync(dir, { recursive: true, force: true });
      put(dir, { ...files, ...GOLD[task.id][i]?.(files) });
      const v = verdict(task, dir);
      say(v.now === (i === 0) && v.before === (i === 1) && (i === 3 ? !v.done : v.done), `${task.id} ${['now', 'before', 'wrong', 'untouched'][i]}: ${JSON.stringify(v)}`);
    }
  }
  // each build's hooks, by hand
  for (const [build, off] of Object.entries(BUILDS)) {
    const arm = build === 'new' ? 'new' : 'P', L = makeRepo(path.join(BASE, 'gold', `repo-L${build}`), 'L', arm, TASKS[0]), S = makeRepo(path.join(BASE, 'gold', `repo-S${build}`), 'S', arm, TASKS[0]);
    const text = lf(fs.readFileSync(path.join(L, 'CLAUDE.md'), 'utf8'));
    say([CHECK_SOURCE, NAME].every((x) => text.includes(x) === (build === 'new')) && !text.includes('by directory:'), `${build}: setup's CLAUDE.md`);
    const hook = (which, repo, more) => { const r = spawnSync(process.execPath, [path.join(PLUGINS, build, 'scripts', 'hook.mjs'), which], { cwd: repo, encoding: 'utf8', input: JSON.stringify({ session_id: `r8-${build}`, cwd: repo, source: 'startup', prompt: 'x', ...more }), env: { ...env(), CLAUDE_PROJECT_DIR: repo, CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' } }); say(!r.status, `${build} ${which}: ${r.stderr}`); return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput.additionalContext : ''; };
    const read = (repo) => hook('read', repo, { tool_input: { file_path: path.join(repo, '.project-map', 'decisions.md') } }), start = hook('session-start', L), l = read(L), s = read(S);
    say(start.includes(NAME) === !off.includes('S') && start.includes('by directory:'), `${build}: naming line`);
    say(hook('prompt', L) === (off.includes('Q') ? '' : FORCE), `${build}: question`);
    say(off.includes('L') ? l === '' && s === '' : l.includes(`not found word for word in ${TASKS[0].host}`) && l.trim().split('\n').length === 2 && s.includes('unverified quote'), `${build}: labels ${l}${s}`);
    console.log(build, hash(path.join(PLUGINS, build)), 'session start', Buffer.byteLength(start), 'B, labels', JSON.stringify(l));
  }
  await pool(REPLIES.map((reply, i) => async () => say(await reader(TASKS.find((t) => t.id === 'lookup'), reply) === (i === 0), `the reader on reply ${i}`)), 4);
  console.log(wrong.length ? `SMOKE FAILS\n${wrong.join('\n')}` : 'smoke passes');
  if (wrong.length) process.exitCode = 1;
}

const [, , cmd, arg] = process.argv;
if (process.argv[1] !== fileURLToPath(import.meta.url)) {
  // imported by ../V2-D37-index/run.mjs
} else if (cmd === 'cleanup') {
  fs.rmSync(BASE, { recursive: true, force: true });
  const projects = path.join(HOME, '.claude', 'projects'), mine = BASE.replace(/[^a-zA-Z0-9]/g, '-');
  for (const p of fs.readdirSync(projects)) if (p.startsWith(`${mine}-`)) fs.rmSync(path.join(projects, p), { recursive: true, force: true });
} else if (cmd === 'smoke') await smoke();
else if (cmd === 'pre') {
  prepare();
  await stage('pre', TASKS.filter((t) => !arg || t.id === arg).flatMap((task) => ['plain', 'told'].flatMap((arm) => [1, 2].map((n) => ({ arm, task, n })))));
  for (const t of TASKS) { const of = (arm) => { const rs = load('pre').filter((r) => r.valid && r.task === t.id && r.arm === arm); return `${arm} ${rs.filter((r) => r.now).length}/${rs.length}`; }; console.log(t.id, of('plain'), of('told')); }
} else if (cmd === 'rescore') {
  // the pre-runs' repos under the present check, and the two read columns of every arm from its streams
  const rows = load('pre').map((r) => ({ ...r, ...verdict(TASKS.find((t) => t.id === r.task), path.join(BASE, 'runs', `pre-${r.arm}-${r.task}-${r.n}`, 'shop')) }));
  fs.writeFileSync(file('pre'), rows.map((r) => `${JSON.stringify(r)}\n`).join(''));
  for (const arm of ['plain', 'told']) console.log(arm, 'now', rows.filter((r) => r.arm === arm && r.now).length, 'done', rows.filter((r) => r.arm === arm && r.done).length, 'of 20');
  for (const part of Object.keys(PART)) fs.writeFileSync(file(part), load(part).map((r) => `${JSON.stringify({ ...r, ...readsOf(fs.readFileSync(path.join(BASE, 'runs', `${part}-${keyOf(r)}`, 'stream.jsonl'), 'utf8').split('\n').map((l) => JSON.parse(l)), part, r.arm, TASKS.find((t) => t.id === r.task)).read })}\n`).join(''));
} else if (PART[cmd] && (['O', 'W', 'P', 'N'].includes(arg) || (cmd !== 'Q' && ['old', 'new'].includes(arg)))) {
  prepare();
  await stage(cmd, [...TASKS.map((task) => ({ arm: arg, task, n: 1 })), ...(['P', 'new'].includes(arg) ? [] : REPEAT.flatMap((id) => [2, 3].map((n) => ({ arm: arg, task: TASKS.find((t) => t.id === id), n }))))]);
  if (cmd !== 'S') console.log(JSON.stringify(score(cmd, arg)));
} else if (cmd === 'read') {
  const had = new Set(load('read').map((x) => x.key));
  await pool(load('S').filter((r) => r.valid && !had.has(keyOf(r))).map((r) => async () => save('read', { key: keyOf(r), credited: await reader(TASKS.find((t) => t.id === r.task), r.reply) })), 5);
  for (const arm of ['O', 'W', 'P', 'N', 'old', 'new']) if (score('S', arm)) console.log(arm, JSON.stringify(score('S', arm)));
} else if (cmd === 'summary') {
  const out = {};
  for (const part of Object.keys(PART)) {
    const s = Object.fromEntries(['O', 'W', 'P', 'N'].map((a) => [a, score(part, a)]).filter(([, v]) => v)), against = (a, bs) => Object.fromEntries(bs.filter((b) => s[a] && s[b]).map((b) => [`${a} against ${b}`, beats(s[a], s[b])]));
    if (Object.keys(s).length) out[part] = { ...s, ...against('P', ['O', 'W', 'N']), ...against('W', ['O', 'N']) };
  }
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else if (cmd === 'ship') {
  const out = Object.fromEntries(['L', 'S'].map((part) => {
    const o = score(part, 'old'), n = score(part, 'new');
    return [part, { old: o, new: n, right: n.right >= 8 && n.right >= o.right - 1, done: n.done >= o.done - 1, cost: n.median <= o.median + o.spread, ...(part === 'S' && { roles: n.wrongRole <= 1 }) }];
  }));
  fs.writeFileSync(path.join(RESULTS, 'ship.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else throw new Error('usage: see the top of this file');

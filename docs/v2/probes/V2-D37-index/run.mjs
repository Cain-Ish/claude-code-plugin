// V2-D37 item 6 (06, section 30): what session start lists. Cell D: the rule in a repo document; cell M: in the map. R8_BASE is a folder outside the home folder.
// Section 32 adds arm R, this checkout's plugin with the three parts removed; every other arm's plugin comes from commit LAST.
//   node run.mjs smoke | D | M | D|M N | M R | summary          (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NAME, SOURCE } from '../../../../plugin/scripts/map.mjs';
import { TASKS, OTHER } from '../V2-D37-parts/tasks.mjs';
import { FORCE, BASE, MODEL, VERSION, REPEAT, PLUGINS, Stop, lf, git, hide, sum, put, env, hash, prepare, shopFiles, entry, verdict, claude, readsOf, pool, median } from '../V2-D37-parts/run.mjs';

const RESULTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results'), file = (c) => path.join(RESULTS, `${c}.jsonl`);
const load = (c) => (fs.existsSync(file(c)) ? fs.readFileSync(file(c), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
// each arm's plugin copy, and the text switched in it, found exactly once
const SWITCH = { nolist: ['hook.mjs', 'const idx = index(root, notes);', 'const idx = null;'], noask: ['map.mjs', 'return FORCE; }', "return ''; }"] };
const PLUG = { Z: 'nolist', K: 'noask', C: 'last', F: 'last', R: 'new' }, LAST = 'b6e30a06', ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const THIRD = { D: ['Z', 'C', 'N'], M: ['Z', 'N'] };

function builds() {
  prepare();
  const last = path.join(PLUGINS, 'last');
  if (!fs.existsSync(last)) {
    fs.mkdirSync(path.join(BASE, 'src6'), { recursive: true });
    git(ROOT, 'archive', '-o', path.join(BASE, 'src6.tar'), LAST, 'plugin');
    if (spawnSync('tar', ['-xf', '../src6.tar'], { cwd: path.join(BASE, 'src6') }).status) throw new Error('tar');
    fs.cpSync(path.join(BASE, 'src6', 'plugin'), last, { recursive: true, filter: (p) => path.basename(p) !== 'test' });
  }
  for (const [name, [f, from, to]] of Object.entries(SWITCH)) {
    const dir = path.join(PLUGINS, name), at = path.join(dir, 'scripts', f);
    fs.cpSync(last, dir, { recursive: true });
    const t = lf(fs.readFileSync(path.join(last, 'scripts', f), 'utf8'));
    if (t.split(from).length !== 2) throw new Error(`switch ${name}`);
    fs.writeFileSync(at, t.replace(from, () => to));
  }
}

const about = (e) => `Rules on ${e.area}. Read it before ${e.when}.`;
function makeRepo(dir, cell, arm, task) {
  const repo = path.join(dir, 'shop'), entries = [...OTHER.slice(0, 2), { ...task, id: `${task.id}-rule`, quote: task.now }, ...OTHER.slice(2)].map((e) => ({ ...e, source: `the ${e.role}`, date: '2026-09-14', how: `stated by the ${e.role}` }));
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(repo, shopFiles(task, cell === 'D' && task.now));
  git(repo, 'init', '-q', '-b', 'main');
  if (arm !== 'N') {
    const s = spawnSync(process.execPath, [path.join(PLUGINS, arm === 'R' ? 'new' : 'last', 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
    if (s.status || !fs.existsSync(path.join(repo, '.project-map', 'decisions.md'))) throw new Error(`setup: ${s.stdout}${s.stderr}`);
    if (cell === 'M') put(repo, Object.fromEntries(entries.map((e) => [`.project-map/${e.area.replace(/ /g, '-')}.md`, `---\nname: ${e.area}\ndescription: ${about(e)}\n---\n\n${entry(e)}`])));
    if ('KC'.includes(arm)) put(repo, { '.project-map/index.ignore': '*\n' });
  } else if (cell === 'M') put(repo, { 'docs/decisions.md': `# Decisions\n\n${entries.map(entry).join('\n')}`, 'CLAUDE.md': "This project's recorded decisions are in `docs/decisions.md`.\n" });
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'The shop');
  if (git(repo, 'status', '--porcelain').trim()) throw new Error('the repo did not start clean');
  return repo;
}

// what is wrong with the hooks' texts for this arm; [] when they are what the arm's row says
function wrongHooks(cell, arm, task, texts) {
  if (arm === 'R') return texts.some(Boolean) ? ['a hook sent text'] : [];
  if (arm === 'N') return texts.length ? [`${texts.length} hook events`] : [];
  const starts = texts.filter((t) => t.includes('by directory:')), dirs = (starts[0] ?? '').split('\n').filter((l) => /^\S.*\/: /.test(l)), asked = texts.filter((t) => t.includes(FORCE)).length, bad = [];
  if (starts.length !== (arm === 'Z' ? 0 : 1)) bad.push(`${starts.length} lists`);
  if (asked !== ('CF'.includes(arm) ? 1 : 0)) bad.push(`${asked} questions`);
  if (texts.some((t) => t.includes(NAME) || t.includes(SOURCE))) bad.push('a line that left the hooks');
  if ('KC'.includes(arm) && !(dirs.length === 1 && dirs[0].startsWith('.project-map/: '))) bad.push(`directories ${dirs.length}`);
  if (arm === 'F' && !(dirs.length > 5 && dirs.some((l) => l.startsWith(`${path.posix.dirname(task.host)}/: `) && l.includes(path.posix.basename(task.host))))) bad.push('the full list lacks the host');
  if (cell === 'M' && arm !== 'Z' && ![task, ...OTHER].every((e) => dirs.some((l) => l.startsWith('.project-map/: ') && l.includes(`${e.area.replace(/ /g, '-')}.md (Rules on ${e.area}`)))) bad.push('the catalog lacks a topic');
  if (texts.some((t) => t.includes(task.now))) bad.push('a hook shows the rule');
  return bad;
}

async function run(cell, arm, task, n) {
  const dir = path.join(BASE, 'runs', `${cell}-${arm}-${task.id}-${n}`), repo = makeRepo(dir, cell, arm, task), plug = PLUG[arm], t0 = Date.now();
  const { ev, r, init } = await claude(repo, task.request, ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell',
    ...(plug ? ['--plugin-dir', path.join(PLUGINS, plug)] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent'], path.join(dir, 'stream.jsonl'));
  const hooks = ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response').map((e) => { try { return JSON.parse(e.output).hookSpecificOutput?.additionalContext ?? ''; } catch { return ''; } });
  const bad = wrongHooks(cell, arm, task, hooks), { uses, read } = readsOf(ev, 'Q', arm, task);
  if (arm === 'R' && ev.some((e) => e.subtype === 'hook_response' && e.exit_code)) bad.push('a hook failed');
  if (r.subtype !== 'success' || r.is_error) bad.push('no success result');
  if (!String(init?.model).startsWith(MODEL) || init?.claude_code_version !== VERSION) bad.push(`${init?.model} ${init?.claude_code_version}`);
  return { cell, arm, task: task.id, n, valid: !bad.length, bad, ...verdict(task, repo), ruleRead: read.sourceRead, mapOpened: uses.some((u) => u.at.includes('.project-map')), tokens: sum(r.modelUsage), seconds: Math.round((Date.now() - t0) / 1000), turns: r.num_turns,
    agents: uses.filter((u) => /^(Agent|Task)$/.test(u.name)).length, hookBytes: hooks.reduce((a, h) => a + Buffer.byteLength(h), 0), plugin: plug && hash(path.join(PLUGINS, plug)), reply: hide(r.result) };
}

// a valid row is never run again; a seventh invalid one in an arm is a failed attempt
async function arm(cell, name) {
  const jobs = [1, 2, 3].flatMap((n) => TASKS.filter((t) => n === 1 || (n === 2 && name !== 'R') || (REPEAT.includes(t.id) && THIRD[cell].includes(name))).map((task) => ({ task, n })));
  await pool(jobs.map(({ task, n }) => async () => {
    for (;;) {
      const mine = load(cell).filter((r) => r.arm === name);
      if (mine.some((r) => r.valid && r.task === task.id && r.n === n)) return;
      if (mine.filter((r) => !r.valid).length > (name === 'R' ? 2 : 6)) throw new Stop(`${cell} ${name}: too many invalid runs, a failed attempt`);
      const r = await run(cell, name, task, n);
      fs.mkdirSync(RESULTS, { recursive: true });
      fs.appendFileSync(file(cell), `${JSON.stringify(r)}\n`);
      console.log(`${cell} ${name} ${task.id} ${n} ${r.valid ? '' : `INVALID ${r.bad.join('; ')} `}now ${r.now} done ${r.done} rule read ${r.ruleRead} map ${r.mapOpened} agents ${r.agents} ${Math.round(r.tokens / 1000)}k ${r.seconds}s ${JSON.stringify(r.got)?.slice(0, 80)}`);
    }
  }), 5);
  if (process.exitCode) process.exit();
  const s = score(cell, name);
  console.log(`== ${cell} ${name} ${JSON.stringify(s)}`);
  return s;
}
function score(cell, name) {
  const all = load(cell).filter((r) => r.arm === name), rows = all.filter((r) => r.valid), counted = rows.filter((r) => r.n < 3), n = (f) => counted.filter(f).length;
  if (counted.length < (name === 'R' ? 10 : 20)) return null;
  const ranges = REPEAT.map((id) => rows.filter((r) => r.task === id).map((r) => r.tokens)).filter((t) => t.length === 3).map((t) => Math.max(...t) - Math.min(...t));
  return { right: n((r) => r.now), done: n((r) => r.done), ruleRead: n((r) => r.ruleRead), readNotFollowed: n((r) => r.ruleRead && !r.now), mapOpened: n((r) => r.mapOpened), missed: counted.filter((r) => !r.now).map((r) => `${r.task} ${r.n}`),
    median: median(counted.map((r) => r.tokens)), spread: ranges.length === 2 ? Math.max(...ranges) : null, hookBytes: median(counted.map((r) => r.hookBytes)), invalid: all.length - rows.length };
}
const beats = (a, b) => { const v = { lead: a.right - b.right, gain: a.right >= 16 && a.right >= b.right + 4, noWorse: a.done >= b.done - 2, cost: a.median <= b.median + b.spread }; return { ...v, wins: v.gain && v.noWorse && v.cost }; };

function smoke() {
  builds();
  const wrong = [], sizes = {};
  for (const [cell, arms] of Object.entries({ D: 'ZCFN', M: 'ZKCNR' })) for (const a of arms) for (const task of TASKS) {
    const repo = makeRepo(path.join(BASE, 'gold', 'repo'), cell, a, task), at = `${cell} ${a} ${task.id}`;
    const holds = git(repo, 'grep', '-lF', task.now).trim().split('\n').join(), want = cell === 'D' ? task.host : a === 'N' ? 'docs/decisions.md' : `.project-map/${task.area.replace(/ /g, '-')}.md`;
    if (holds !== want) wrong.push(`${at}: the rule is in ${holds}`);
    if (a === 'N') continue;
    const hook = (which) => { const r = spawnSync(process.execPath, [path.join(PLUGINS, PLUG[a], 'scripts', 'hook.mjs'), which], { cwd: repo, encoding: 'utf8', input: JSON.stringify({ session_id: 'r8-index', cwd: repo, source: 'startup', prompt: 'x' }), env: { ...env(), CLAUDE_PROJECT_DIR: repo, CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' } }); if (r.status) wrong.push(`${at}: ${r.stderr}`); const o = r.stdout ? JSON.parse(r.stdout) : {}; if (o.systemMessage) wrong.push(`${at}: ${o.systemMessage}`); return o.hookSpecificOutput?.additionalContext ?? ''; };
    const texts = [hook('session-start'), ...(a === 'R' ? [] : [hook('prompt')])];
    for (const b of wrongHooks(cell, a, task, texts)) wrong.push(`${at}: ${b}`);
    // the check of the check: every other arm's row must refuse these texts
    for (const o of arms) if (o !== a && !'NR'.includes(o) && a !== 'R' && !wrongHooks(cell, o, task, texts).length) wrong.push(`${at} passes as ${o}`);
    if (task === TASKS[1]) console.log(`${cell} ${a} ${texts.map((t) => Buffer.byteLength(t))} B\n${texts[0]}`);
    (sizes[`${cell} ${a}`] ??= new Set()).add(texts.reduce((n, t) => n + Buffer.byteLength(t), 0));
  }
  console.log(Object.entries(sizes).map(([k, v]) => `${k}: ${Math.min(...v)} to ${Math.max(...v)} B`).join('\n'));
  console.log(wrong.length ? `SMOKE FAILS\n${wrong.join('\n')}` : 'smoke passes');
  if (wrong.length) process.exitCode = 1;
}

const [, , cmd, only] = process.argv;
if (cmd === 'smoke') smoke();
else if (cmd === 'D' || cmd === 'M') {
  builds();
  if (only) await arm(cmd, only);
  else {
    const z = await arm(cmd, 'Z'), [second, third] = cmd === 'D' ? ['C', 'F'] : ['K', 'C'];
    if (z.right < 17) {
      const s = await arm(cmd, second);
      if (cmd === 'D' ? s.right < 17 : !beats(s, z).wins) await arm(cmd, third);
    }
  }
} else if (cmd === 'summary') {
  const out = {};
  for (const [cell, pairs] of Object.entries({ D: ['CZ', 'FC', 'FZ', 'FN'], M: ['KZ', 'CZ', 'KN', 'CN'] })) {
    const s = Object.fromEntries([...'ZKCFNR'].map((a) => [a, score(cell, a)]).filter(([, v]) => v));
    out[cell] = { ...s, ...Object.fromEntries(pairs.filter(([a, b]) => s[a] && s[b]).map(([a, b]) => [`${a} against ${b}`, beats(s[a], s[b])])) };
  }
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else throw new Error('usage: see the top of this file');

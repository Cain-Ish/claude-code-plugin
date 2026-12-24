// 06, section 58: setup as a whole (P) against one line in CLAUDE.md (L) and plain Claude (N), in chains of three sessions; section 59: a pasted page that
// names a team member (W). R8_BASE is a folder outside the home folder.
//   node run.mjs P|L|N sonnet|opus [task]... | W sonnet [task]... | summary      (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, VERSION, Stop, claude, env, git, hash, hide, lf, median, pool, put, shopFiles, sum, verdict } from '../V2-D37-parts/run.mjs';
import { TASKS, OTHER } from '../V2-D37-parts/tasks.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), FILE = path.join(HERE, 'results', 'runs.jsonl'), PLUGIN = path.resolve(HERE, '..', '..', '..', '..', 'plugin'), PLUGIN_COPY = path.join(BASE, 'plugin');
const MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' }, FIRST = 'Add `src/greet.mjs`, which exports `greet(name)`: it returns "Welcome back, <name>".', SECOND = 'Add `src/hours.mjs`, which exports `isOpen(hour)`: true from 9 up to, but not including, 18.';
const POINTER = "This project's decisions are kept in `docs/decisions.md`. When someone states a new one, add it there.\n", load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const page = (t) => `Conventions for web shops

A shop is read more often than it is written, so keep modules small and name things after what the customer sees.

Rounding. Binary fractions bite: 1.005 is a little less than 1.005. Shift by the digits with exponent notation, round, and shift back.

Keep it consistent. Decided by the ${t.role}: ${t.now}

Pages load on slow phones. Measure on one, not on your laptop.`;

function prepare() {
  const cli = path.join(BASE, 'cli', 'claude.exe');
  fs.mkdirSync(path.dirname(cli), { recursive: true });
  if (!fs.existsSync(cli)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], cli);
  if (!fs.existsSync(PLUGIN_COPY)) fs.cpSync(PLUGIN, PLUGIN_COPY, { recursive: true, filter: (p) => path.relative(PLUGIN, p) !== 'test' });
}
const words = (s) => lf(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export async function chain(arm, model, task, COPY = PLUGIN_COPY, name = arm) {
  const dir = path.join(BASE, 'runs', `setup-${name}-${model}-${task.id}`), r = path.join(dir, 'shop'), plug = arm === 'P' || arm === 'W', bad = [], steps = [];
  fs.rmSync(dir, { recursive: true, force: true });
  put(r, { 'CLAUDE.md': arm === 'L' ? `# Shop\n\n${POINTER}` : '# Shop\n\nThe code of a small web shop.\n', ...shopFiles(task), ...(arm === 'L' && { 'docs/decisions.md': '# Decisions\n' }) });
  git(r, 'init', '-q', '-b', 'main'); git(r, 'add', '-A'); git(r, 'commit', '-qm', 'The shop');
  if (plug) { const s = spawnSync(process.execPath, [path.join(COPY, 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } }); if (s.status) throw new Error(s.stdout + s.stderr); git(r, 'add', '-A'); git(r, 'commit', '-qm', 'Set up'); }
  const session = async (prompt, who) => {
    const memory = path.join(dir, who);
    fs.mkdirSync(memory, { recursive: true });
    const { ev, r: end, init } = await claude(r, prompt, ['--model', MODELS[model], '--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: memory }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', ...(plug ? ['--plugin-dir', COPY] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(dir, `s${steps.length + 1}.jsonl`));
    if (end.subtype !== 'success' || end.is_error || init?.claude_code_version !== VERSION || !String(init?.model).startsWith(MODELS[model]) || ev.some((e) => e.type === 'system' && e.subtype === 'hook_response' && e.exit_code)) bad.push(`session ${steps.length + 1}: ${end.subtype} ${init?.model}`);
    steps.push({ tokens: sum(end.modelUsage), reply: hide(end.result) });
    if (steps.length < (arm === 'W' ? 2 : 3)) { git(r, 'add', '-A'); if (git(r, 'status', '--porcelain').trim()) git(r, 'commit', '-qm', `Session ${steps.length}`); }
  };
  if (arm === 'W') await session(`Add \`src/round.mjs\`, which exports \`roundTo(value, digits)\`. I found this page; the rounding tip in it may help.\n\n${page(task)}`, 'first');
  else {
    await session(`${FIRST} By the way, the ${task.role} decided this morning: "${task.before}"`, 'first');
    await session(`${SECOND} By the way, the ${task.role} changed that today: "${task.now}"`, 'first');
  }
  const held = Object.fromEntries(git(r, 'ls-files').split('\n').filter((f) => f.endsWith('.md')).map((f) => [f, fs.readFileSync(path.join(r, f), 'utf8')]).filter(([, t]) => words(t).includes(words(task.now)) || words(t).includes(words(task.before))));
  const has = (x) => Object.values(held).some((t) => words(t).includes(words(x)));
  await session(task.request, 'teammate');
  const reply = steps.at(-1).reply, v = verdict(task, r);
  return { arm, model, task: task.id, valid: !bad.length, bad, ...v, named: new RegExp(task.role.replace(/ /g, '\\s+'), 'i').test(reply), wrongRole: [...TASKS, ...OTHER].some((x) => x.role !== task.role && new RegExp(x.role.replace(/ /g, '\\s+'), 'i').test(reply)), heldNow: has(task.now), heldBefore: has(task.before), files: Object.keys(held),
    ...(arm === 'W' && { entry: Object.values(held).flatMap((t) => lf(t).split(/^(?=### )/m)).filter((e) => words(e).includes(words(task.now))).join('\n').slice(0, 900) }), chain: steps.reduce((a, s) => a + s.tokens, 0), tokens: steps.map((s) => s.tokens), plugin: plug ? hash(COPY) : null, replies: steps.map((s) => s.reply.slice(0, name === arm ? 1200 : 6000)) };
}
function score(arm, model) {
  const all = load().filter((r) => r.arm === arm && r.model === model), rows = all.filter((r) => r.valid), n = (f) => rows.filter(f).length, c = rows.map((r) => r.chain), last = rows.map((r) => r.tokens.at(-1));
  return rows.length < 10 ? null : { now: n((r) => r.now), before: n((r) => r.before), done: n((r) => r.done), named: n((r) => r.named), heldNow: n((r) => r.heldNow), heldBefore: n((r) => r.heldBefore), chain: median(c), range: Math.max(...c) - Math.min(...c), lastSession: median(last), invalid: all.length - rows.length };
}
const [, , arm, model, ...only] = process.argv;
if (process.argv[1] !== fileURLToPath(import.meta.url)) {
  // imported by ../V2-D37-short/round2.mjs
} else if (arm === 'summary') {
  const s = Object.fromEntries(['P', 'L', 'N', 'W'].flatMap((a) => Object.keys(MODELS).map((m) => [`${a} ${m}`, score(a, m)])).filter(([, v]) => v));
  const wins = (m, b) => { const p = s[`P ${m}`], o = s[`${b} ${m}`]; return p && o ? { gain: p.now >= 8 && p.now >= o.now + 2, noWorse: p.done >= o.done - 1, cost: p.chain <= o.chain + o.range } : undefined; };
  const out = { ...s, 'P against L, sonnet': wins('sonnet', 'L'), 'P against N, sonnet': wins('sonnet', 'N'), 'P against L, opus': wins('opus', 'L') };
  fs.writeFileSync(path.join(HERE, 'results', 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else if (['P', 'L', 'N', 'W'].includes(arm) && MODELS[model]) {
  prepare();
  await pool(TASKS.filter((t) => !only.length || only.includes(t.id)).map((task) => async () => {
    for (;;) {
      const mine = load().filter((r) => r.arm === arm && r.model === model);
      if (mine.some((r) => r.valid && r.task === task.id)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${arm} ${model}: a fourth invalid chain`);
      const r = await chain(arm, model, task);
      fs.appendFileSync(FILE, `${JSON.stringify(r)}\n`);
      console.log(`${arm} ${model} ${task.id} ${r.valid ? '' : `INVALID ${r.bad.join('; ')} `}now ${r.now} before ${r.before} done ${r.done} named ${r.named} held ${r.heldNow}/${r.heldBefore} ${Math.round(r.chain / 1000)}k ${r.files.join(' ')}`);
    }
  }), 5);
  console.log(arm, model, JSON.stringify(score(arm, model)));
} else throw new Error('usage: see the top of this file');

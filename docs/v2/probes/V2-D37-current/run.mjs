// 06, section 70: the released plugin (P) against plain Claude (N). `chain` is section 58's three sessions; `plain` is one ordinary task with no decision anywhere.
// Runs inside an extract of tag probes-archive-2.13 (its docs/v2/probes), with the installed plugin copied to R8_BASE/plugin.
// Section 71's parts take the arm first: C is the plugin with one more paragraph in the map's README (R8_BASE/plugin-c).
//   node run.mjs chain|plain sonnet|opus [task]... | plain|standing|chain|page sonnet|opus C|P,C | summary
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, VERSION, Stop, claude, env, git, hash, hide, median, pool, put, shopFiles, sum, verdict } from '../V2-D37-parts/run.mjs';
import { TASKS } from '../V2-D37-parts/tasks.mjs';
import { chain } from '../V2-D37-setup/run.mjs';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', 'runs.jsonl'), PLUGIN = path.join(BASE, 'plugin'), MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' };
const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

const PLUG = { P: PLUGIN, C: path.join(BASE, 'plugin-c') }, words = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const PARAGRAPH = `Record what later work has to follow. What the task itself asks you to build, with its numbers, is not a decision, and
neither is what a file of this repository already says.

`;
function makeC() {
  if (fs.existsSync(PLUG.C)) return;
  fs.cpSync(PLUGIN, PLUG.C, { recursive: true });
  const f = path.join(PLUG.C, 'templates', 'project-map', 'README.md'), t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  if (t.split('## An entry\n\n').length !== 2) throw new Error('the heading');
  fs.writeFileSync(f, t.replace('## An entry\n\n', (h) => h + PARAGRAPH));
}

async function plain(arm, model, task, prompt = task.request, name = 'plain') {
  const dir = path.join(BASE, 'runs', `${name}-${arm}-${model}-${task.id}`), r = path.join(dir, 'shop'), memory = path.join(dir, 'memory'), t0 = Date.now();
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(memory, { recursive: true });
  put(r, { 'CLAUDE.md': '# Shop\n\nThe code of a small web shop.\n', ...shopFiles(task) });
  git(r, 'init', '-q', '-b', 'main');
  if (PLUG[arm]) { const s = spawnSync(process.execPath, [path.join(PLUG[arm], 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } }); if (s.status || !fs.existsSync(path.join(r, '.project-map', 'README.md'))) throw new Error(s.stdout + s.stderr); }
  git(r, 'add', '-A'); git(r, 'commit', '-qm', 'The shop');
  const { ev, r: end, init } = await claude(r, prompt, ['--model', MODELS[model], '--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: memory }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', ...(PLUG[arm] ? ['--plugin-dir', PLUG[arm]] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(dir, 's1.jsonl'));
  const valid = end.subtype === 'success' && !end.is_error && init?.claude_code_version === VERSION && String(init?.model).startsWith(MODELS[model]) && !ev.some((e) => e.type === 'system' && e.subtype === 'hook_response' && e.exit_code);
  const entries = git(r, 'ls-files', '-co', '--exclude-standard', '.project-map').split('\n').filter((f) => f.endsWith('.md') && !f.endsWith('README.md')).map((f) => fs.readFileSync(path.join(r, f), 'utf8')).join('\n');
  return { valid, entries: entries.slice(0, 2500), held: words(entries).includes(words(task.now)), ...verdict(task, r), tokens: sum(end.modelUsage), turns: end.num_turns, seconds: Math.round((Date.now() - t0) / 1000), reply: hide(end.result).slice(0, 1200) };
}
const KINDS = { chain: (arm, model, task) => chain(arm === 'N' ? 'N' : 'P', model, task, PLUG[arm] ?? PLUGIN, `now-${arm}`), plain, standing: (arm, model, task) => plain(arm, model, task, `${task.request} From now on: ${task.now}`, 'standing'), asked: (arm, model, task) => plain(arm, model, task, 'Put the rule of `docs/style/modules.md` in our team memory.', 'asked'), page: (arm, model, task) => chain('W', model, task, PLUG[arm], `page-${arm}`) };

const [, , kind, model, ...rest] = process.argv, arms = /^[PNC](,[PNC])*$/.test(rest[0] ?? '') ? rest.shift().split(',') : ['P', 'N'], only = rest;
if (kind === 'summary') {
  const out = {};
  for (const k of Object.keys(KINDS)) for (const m of Object.keys(MODELS)) for (const a of ['P', 'N', 'C']) {
    const all = load().filter((r) => r.kind === k && r.model === m && r.arm === a), rows = all.filter((r) => r.valid), n = (f) => rows.filter(f).length;
    if (rows.length) out[`${k} ${m} ${a}`] = { rows: rows.length, invalid: all.length - rows.length, done: n((r) => r.done), ...(k === 'chain' || k === 'page' ? { now: n((r) => r.now), before: n((r) => r.before), named: n((r) => r.named), heldNow: n((r) => r.heldNow), heldBoth: n((r) => r.heldNow && r.heldBefore), tokens: median(rows.map((r) => r.chain)), lastSession: median(rows.map((r) => r.tokens.at(-1))) } : { now: n((r) => r.now), wrote: n((r) => r.entries), held: n((r) => r.held), tokens: median(rows.map((r) => r.tokens)), turns: median(rows.map((r) => r.turns)), seconds: median(rows.map((r) => r.seconds)) }) };
  }
  fs.writeFileSync(path.join(path.dirname(FILE), 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 1));
} else if (KINDS[kind] && MODELS[model]) {
  fs.mkdirSync(path.join(BASE, 'cli'), { recursive: true });
  const cli = path.join(BASE, 'cli', 'claude.exe');
  makeC();
  if (!fs.existsSync(cli)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], cli);
  await pool(TASKS.filter((t) => !only.length || only.includes(t.id)).flatMap((task) => arms.map((arm) => async () => {
    for (;;) {
      const mine = load().filter((r) => r.kind === kind && r.arm === arm && r.model === model);
      if (mine.some((r) => r.valid && r.task === task.id)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${kind} ${arm} ${model}: a fourth invalid run`);
      const r = { ...(await KINDS[kind](arm, model, task)), kind, arm, model, task: task.id, plugin: PLUG[arm] ? hash(PLUG[arm]) : null };
      fs.appendFileSync(FILE, `${JSON.stringify(r)}\n`);
      console.log(`${kind} ${arm} ${model} ${task.id} valid ${r.valid} now ${r.now} before ${r.before} done ${r.done} held ${r.held ?? r.heldNow} wrote ${Boolean(r.entries)} ${Math.round((r.chain ?? r.tokens) / 1000)}k`);
    }
  })), 5);
} else throw new Error('usage: see the top of this file');

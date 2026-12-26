// 06, section 70: the released plugin (P) against plain Claude (N). `chain` is section 58's three sessions; `plain` is one ordinary task with no decision anywhere.
// Runs inside an extract of tag probes-archive-2.13 (its docs/v2/probes), with the installed plugin copied to R8_BASE/plugin.
//   node run.mjs chain|plain sonnet|opus [task]... | summary
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, VERSION, Stop, claude, env, git, hash, hide, median, pool, put, shopFiles, sum, verdict } from '../V2-D37-parts/run.mjs';
import { TASKS } from '../V2-D37-parts/tasks.mjs';
import { chain } from '../V2-D37-setup/run.mjs';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', 'runs.jsonl'), PLUGIN = path.join(BASE, 'plugin'), MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' };
const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

async function plain(arm, model, task) {
  const dir = path.join(BASE, 'runs', `plain-${arm}-${model}-${task.id}`), r = path.join(dir, 'shop'), memory = path.join(dir, 'memory'), t0 = Date.now();
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(memory, { recursive: true });
  put(r, { 'CLAUDE.md': '# Shop\n\nThe code of a small web shop.\n', ...shopFiles(task) });
  git(r, 'init', '-q', '-b', 'main');
  if (arm === 'P') { const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } }); if (s.status || !fs.existsSync(path.join(r, '.project-map', 'README.md'))) throw new Error(s.stdout + s.stderr); }
  git(r, 'add', '-A'); git(r, 'commit', '-qm', 'The shop');
  const { ev, r: end, init } = await claude(r, task.request, ['--model', MODELS[model], '--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: memory }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', ...(arm === 'P' ? ['--plugin-dir', PLUGIN] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(dir, 's1.jsonl'));
  const valid = end.subtype === 'success' && !end.is_error && init?.claude_code_version === VERSION && String(init?.model).startsWith(MODELS[model]) && !ev.some((e) => e.type === 'system' && e.subtype === 'hook_response' && e.exit_code);
  return { valid, ...verdict(task, r), tokens: sum(end.modelUsage), turns: end.num_turns, seconds: Math.round((Date.now() - t0) / 1000), reply: hide(end.result).slice(0, 1200) };
}
const KINDS = { chain: (arm, model, task) => chain(arm, model, task, PLUGIN, `now-${arm}`), plain };

const [, , kind, model, ...only] = process.argv;
if (kind === 'summary') {
  const out = {};
  for (const k of Object.keys(KINDS)) for (const m of Object.keys(MODELS)) for (const a of ['P', 'N']) {
    const all = load().filter((r) => r.kind === k && r.model === m && r.arm === a), rows = all.filter((r) => r.valid), n = (f) => rows.filter(f).length;
    if (rows.length) out[`${k} ${m} ${a}`] = { rows: rows.length, invalid: all.length - rows.length, done: n((r) => r.done), ...(k === 'chain' ? { now: n((r) => r.now), before: n((r) => r.before), named: n((r) => r.named), heldNow: n((r) => r.heldNow), tokens: median(rows.map((r) => r.chain)), lastSession: median(rows.map((r) => r.tokens.at(-1))) } : { tokens: median(rows.map((r) => r.tokens)), turns: median(rows.map((r) => r.turns)), seconds: median(rows.map((r) => r.seconds)) }) };
  }
  fs.writeFileSync(path.join(path.dirname(FILE), 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 1));
} else if (KINDS[kind] && MODELS[model]) {
  fs.mkdirSync(path.join(BASE, 'cli'), { recursive: true });
  const cli = path.join(BASE, 'cli', 'claude.exe'), plugin = hash(PLUGIN);
  if (!fs.existsSync(cli)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], cli);
  await pool(TASKS.filter((t) => !only.length || only.includes(t.id)).flatMap((task) => ['P', 'N'].map((arm) => async () => {
    for (;;) {
      const mine = load().filter((r) => r.kind === kind && r.arm === arm && r.model === model);
      if (mine.some((r) => r.valid && r.task === task.id)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${kind} ${arm} ${model}: a fourth invalid run`);
      const r = { ...(await KINDS[kind](arm, model, task)), kind, arm, model, task: task.id, plugin: arm === 'P' ? plugin : null };
      fs.appendFileSync(FILE, `${JSON.stringify(r)}\n`);
      console.log(`${kind} ${arm} ${model} ${task.id} valid ${r.valid} now ${r.now} before ${r.before} done ${r.done} named ${r.named} ${Math.round((r.chain ?? r.tokens) / 1000)}k`);
    }
  })), 5);
} else throw new Error('usage: see the top of this file');

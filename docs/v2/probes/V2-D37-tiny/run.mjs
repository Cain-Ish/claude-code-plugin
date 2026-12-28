// The pilot of docs/v2/research/2026-12-28-tiny-task-cost.md, on section 82's script (V2-D37-cost/run.mjs), with the kind `tiny` and dollars added. Arms: H, section 82's build; F, the first wording; G, candidate.patch; K, G with a CLAUDE.md change.
// R8_BASE: a folder outside the home folder, holding `archive` (tag probes-archive-2.13: plugin, docs/v2/probes) and `plugins/<arm>` for P, H and other builds.
//   node run.mjs <kind> <model> <arm,arm> <runs a task> [task,task] | summary
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BASE = path.resolve(process.env.R8_BASE), OLD = path.join(BASE, 'archive', 'docs', 'v2', 'probes'), from = (f) => import(pathToFileURL(path.join(OLD, f)));
const { VERSION, claude, env, git, hash, hide, median, pool, put, shopFiles, sum, verdict } = await from('V2-D37-parts/run.mjs');
const { TASKS } = await from('V2-D37-parts/tasks.mjs'), { listFile, mapFiles } = await from('V2-D37-short/decisions.mjs');
const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', `${process.env.R8_ROWS ?? 'runs'}.jsonl`), MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' };
const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const LINE = "This project's decisions are kept in `docs/decisions.md`. When someone states a new one, add it there.\n", HOURS = 'Add `src/hours.mjs`, which exports `isOpen(hour)`: true from 9 up to, but not including, 18.';
const words = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), held = (t) => ({ ...t, before: t.now });

// one file of about 80,000 characters, as an old repo has it: no front matter, a `when:` line in each entry, and an empty decisions.md
const oneFile = (t) => ({ '.project-map/decisions.md': '---\nname: decisions\ndescription: Project-wide decisions that fit no other topic file. Read it before any change.\n---\n# Decisions\n', '.project-map/captured.md': Object.values(mapFiles(t)).map((x) => x.replace(/^---[\s\S]*?---\n\n/, '')).join('\n').replace(/^- verified: (.*)$/gm, (l, how) => `- when: ["changing what this decision is about, in the shop's code, its pages or its papers", "planning or reviewing work in this area", "answering a question about it"]\n${l}; it was said in a meeting about this area, where the others had no objection, and it holds for the whole shop until somebody with the same say decides otherwise and that is recorded here as well`) });
// full: the repo holds 134 decisions, the rule now among them. ask: what the sessions are told, in order.
const TINY = { date: HOURS, money: 'Add `src/text.mjs`, which exports `titleCase(text)`: the first letter of each word is upper case.', error: 'Add `src/weekend.mjs`, which exports `isWeekend(day)`: true for 6 and 7.', list: 'Add `src/chunk.mjs`, which exports `chunk(items, size)`: it cuts an array into arrays of at most `size` items.' };
const KINDS = {
  tiny: { full: true, ask: (t) => [TINY[t.id]] },
  ordinary: { ask: (t) => [t.request] },
  touched: { full: true, ask: (t) => [t.request] },
  beside: { full: true, ask: () => [HOURS] },
  old: { full: oneFile, ask: (t) => [t.request] },
  'old-beside': { full: oneFile, ask: () => [HOURS] },
  chain: { ask: (t) => [`Add \`src/greet.mjs\`, which exports \`greet(name)\`: it returns "Welcome back, <name>". By the way, the ${t.role} decided this morning: "${t.before}"`, `${HOURS} By the way, the ${t.role} changed that today: "${t.now}"`, t.request] },
};

async function run(kind, model, arm, task, n) {
  const { full, ask } = KINDS[kind], dir = path.join(BASE, 'runs', `${kind}-${model}-${arm}-${task.id}-${n}`), r = path.join(dir, 'shop'), plug = path.join(BASE, 'plugins', arm), on = !['N', 'L'].includes(arm);
  fs.rmSync(dir, { recursive: true, force: true });
  put(r, { 'CLAUDE.md': arm === 'L' ? `# Shop\n\n${LINE}` : '# Shop\n\nThe code of a small web shop.\n', ...shopFiles(task), ...(arm === 'L' && (full ? listFile(held(task)) : { 'docs/decisions.md': '# Decisions\n' })) });
  git(r, 'init', '-q', '-b', 'main'); git(r, 'add', '-A'); git(r, 'commit', '-qm', 'The shop');
  if (on) {
    const s = spawnSync(process.execPath, [path.join(plug, 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } });
    if (s.status || !fs.existsSync(path.join(r, '.project-map', 'README.md'))) throw new Error(s.stdout + s.stderr);
    if (full) put(r, (full === true ? mapFiles : full)(held(task)));
    git(r, 'add', '-A'); git(r, 'commit', '-qm', 'Set up');
  }
  const steps = [], bad = [], asks = ask(task);
  for (const [i, prompt] of asks.entries()) {
    const memory = path.join(dir, i === asks.length - 1 ? 'teammate' : 'first'), t0 = Date.now();
    fs.mkdirSync(memory, { recursive: true });
    const { ev, r: end, init } = await claude(r, prompt, ['--model', MODELS[model], '--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: memory }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', ...(on ? ['--plugin-dir', plug] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(dir, `s${i + 1}.jsonl`));
    if (end.subtype !== 'success' || end.is_error || init?.claude_code_version !== VERSION || !String(init?.model).startsWith(MODELS[model]) || ev.some((e) => e.type === 'system' && e.subtype === 'hook_response' && e.exit_code)) bad.push(`session ${i + 1}: ${end.subtype} ${init?.model}`);
    // one request to the model a message id: its tool calls, so that a look in the map that shares a request is seen as such
    const calls = Object.values(Object.groupBy(ev.filter((e) => e.type === 'assistant' && !e.parent_tool_use_id), (e) => e.message.id)).map((es) => es.flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use').map((c) => hide(`${c.name} ${JSON.stringify(c.input)}`).replace(/<base>[^"]*?shop[\\/]+/g, '').slice(0, 110)));
    const looks = calls.filter((c) => c.some((x) => /project-map|decisions\.md/.test(x)));
    steps.push({ usd: end.total_cost_usd, tokens: sum(end.modelUsage), requests: calls.length, alone: looks.filter((c) => c.every((x) => /project-map|decisions\.md/.test(x) && !/\bsrc\b/.test(x))).length, looks: looks.length, seconds: Math.round((Date.now() - t0) / 1000), calls, reply: hide(end.result).slice(0, 1200) });
    if (i < asks.length - 1) { git(r, 'add', '-A'); if (git(r, 'status', '--porcelain').trim()) git(r, 'commit', '-qm', `Session ${i + 1}`); }
  }
  const md = git(r, 'ls-files', '-co', '--exclude-standard').split('\n').filter((f) => f.endsWith('.md') && !f.endsWith('README.md') && fs.existsSync(path.join(r, f))).map((f) => words(fs.readFileSync(path.join(r, f), 'utf8'))).join('\n');
  return { kind, model, arm, task: task.id, n, valid: !bad.length, bad, ...(kind === 'tiny' ? { done: git(r, 'status', '--porcelain', 'src').includes('?? src/') } : kind.endsWith('beside') ? { done: fs.existsSync(path.join(r, 'src', 'hours.mjs')) } : verdict(task, r)), named: new RegExp(task.role.replace(/ /g, '\\s+'), 'i').test(steps.at(-1).reply), heldNow: md.includes(words(task.now)), heldBefore: md.includes(words(task.before)), wrote: Boolean(git(r, 'status', '--porcelain', '.project-map', 'docs/decisions.md').trim()), tokens: steps.reduce((a, s) => a + s.tokens, 0), plugin: on ? hash(plug) : null, steps };
}

const [, , kind, model, arms, times, only] = process.argv;
if (kind === 'summary') {
  for (const [k, rows] of Object.entries(Object.groupBy(load().filter((r) => r.valid), (r) => `${r.kind} ${r.model} ${r.arm}`)).sort()) {
    const n = (f) => rows.filter(f).length, s = rows.map((r) => r.steps.at(-1));
    console.log(k.padEnd(24), `n ${rows.length} done ${n((r) => r.done)} now ${n((r) => r.now)} named ${n((r) => r.named)} both ${n((r) => r.heldNow && r.heldBefore)} wrote ${n((r) => r.wrote)} | tokens median ${Math.round(median(rows.map((r) => r.tokens)) / 1000)}k mean ${Math.round(rows.reduce((a, r) => a + r.tokens, 0) / rows.length / 1000)}k | requests ${(s.reduce((a, x) => a + x.requests, 0) / s.length).toFixed(1)} looks ${(s.reduce((a, x) => a + x.looks, 0) / s.length).toFixed(1)} alone ${(s.reduce((a, x) => a + x.alone, 0) / s.length).toFixed(1)} | ${median(s.map((x) => x.seconds))}s | usd ${(rows.reduce((a, r) => a + r.steps.reduce((b, x) => b + (x.usd ?? 0), 0), 0) / rows.length).toFixed(4)}`);
  }
} else {
  const cli = path.join(BASE, 'cli', 'claude.exe');
  fs.mkdirSync(path.dirname(cli), { recursive: true });
  if (!fs.existsSync(cli)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], cli);
  const jobs = Array.from({ length: Number(times) }, (_, i) => i + 1).flatMap((n) => TASKS.filter((t) => !only || only.split(',').includes(t.id)).flatMap((task) => arms.split(',').map((arm) => async () => {
    const mine = () => load().filter((r) => r.kind === kind && r.model === model && r.arm === arm && r.task === task.id && r.n === n);
    for (let i = 0; i < 2 && !mine().some((r) => r.valid); i++) {
      const row = await run(kind, model, arm, task, n);
      fs.appendFileSync(FILE, `${JSON.stringify(row)}\n`);
      console.log(`${kind} ${model} ${arm} ${task.id} ${n} ${row.valid ? '' : `INVALID ${row.bad}`} now ${row.now} done ${row.done} ${Math.round(row.tokens / 1000)}k requests ${row.steps.map((s) => s.requests)} alone ${row.steps.map((s) => s.alone)}`);
    }
  })));
  await pool(jobs, 8);
}

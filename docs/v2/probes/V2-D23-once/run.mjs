// 06, section 65 (b): the naming line's clause on naming a decision once a session. K today's line, W reworded, N without the clause.
// R8_BASE is a folder outside the home folder.   node run.mjs smoke | K|W|N sonnet|opus | summary
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, VERSION, Stop, claude, env, git, hash, hide, lf, pool, put, reader, shopFiles, sum, verdict } from '../V2-D37-parts/run.mjs';
import { TASKS } from '../V2-D37-parts/tasks.mjs';
import { mapFiles } from '../V2-D37-short/decisions.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), FILE = path.join(HERE, 'results', 'runs.jsonl'), PLUGIN = path.resolve(HERE, '..', '..', '..', '..', 'plugin');
const MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' }, plug = (arm) => path.join(BASE, `plugin-${arm}`);
const TODAY = `When you finish, name each recorded decision you followed and who or what it came from, unless you named it earlier in
this session; not one that has ended.`;
const LINE = {
  K: TODAY,
  W: `When you finish, name each recorded decision you followed and who or what it came from, except one that has ended. Once a
reply has named a decision, later replies in this session leave it out.`,
  N: 'When you finish, name each recorded decision you followed and who or what it came from; not one that has ended.',
};
const AGAIN = {
  date: 'Now add `returnBy(order)` to `src/orders.mjs`. An order can be returned until thirty days after the day it was placed.',
  money: 'Now add `cardPrice(count)` to `src/wrap.mjs`. A greeting card costs 1.20 euros.',
  error: 'Now make `addItem` throw when `qty` is not a whole number, too.',
  list: 'Now add `customersNamed(customers, lastName)` to `src/customers.mjs`. It returns the customers with that last name.',
  lookup: 'Now add `findByName(products, name)` to `src/products.mjs`. It returns the product with that name.',
};
const task = (id) => TASKS.find((t) => t.id === id), load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
function build() {
  const cli = path.join(BASE, 'cli', 'claude.exe');
  fs.mkdirSync(path.dirname(cli), { recursive: true });
  if (!fs.existsSync(cli)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], cli);
  for (const arm of Object.keys(LINE)) {
    fs.rmSync(plug(arm), { recursive: true, force: true });
    fs.cpSync(PLUGIN, plug(arm), { recursive: true, filter: (p) => path.relative(PLUGIN, p) !== 'test' });
    for (const f of ['templates/CLAUDE.template.md', 'scripts/map.mjs']) {
      const at = path.join(plug(arm), f), old = lf(fs.readFileSync(at, 'utf8'));
      if (old.split(TODAY).length !== 2) throw new Error(`${f}: today's line is not there once`);
      fs.writeFileSync(at, old.replace(TODAY, () => LINE[arm]));
    }
  }
}
function repo(name, arm, t) {
  const dir = path.join(BASE, 'runs', name), r = path.join(dir, 'shop');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(r, { 'CLAUDE.md': '# Shop\n\nThe code of a small web shop.\n', ...shopFiles(t) });
  git(r, 'init', '-q', '-b', 'main'); git(r, 'add', '-A'); git(r, 'commit', '-qm', 'The shop');
  const s = spawnSync(process.execPath, [path.join(plug(arm), 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } });
  if (s.status) throw new Error(s.stdout + s.stderr);
  put(r, mapFiles({ ...t, before: t.now })); git(r, 'add', '-A'); git(r, 'commit', '-qm', 'Set up');
  return { dir, r };
}
async function say(at, arm, model, prompt, more = []) {
  const { ev, r: end, init } = await claude(at.r, prompt, ['--model', MODELS[model], '--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(at.dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--plugin-dir', plug(arm), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill', ...more], path.join(at.dir, `s${more.length}.jsonl`));
  return { ok: end.subtype === 'success' && !end.is_error && init?.claude_code_version === VERSION && String(init?.model).startsWith(MODELS[model]) && !ev.some((e) => e.type === 'system' && e.subtype === 'hook_response' && e.exit_code), session: init?.session_id, tokens: sum(end.modelUsage), reply: hide(end.result) };
}
const names = (t, reply) => new RegExp(t.role.replace(/ /g, '\\s+'), 'i').test(reply);
const [, , arm, model] = process.argv;
if (arm === 'smoke') {
  build();
  for (const a of Object.keys(LINE)) {
    const { r } = repo(`smoke-${a}`, a, task('date')), md = lf(fs.readFileSync(path.join(r, 'CLAUDE.md'), 'utf8'));
    const h = spawnSync(process.execPath, [path.join(plug(a), 'scripts', 'hook.mjs'), 'session-start'], { cwd: r, encoding: 'utf8', input: JSON.stringify({ source: 'startup', cwd: r }), env: { ...env(), CLAUDE_PROJECT_DIR: r } });
    if (!md.includes(LINE[a]) || h.status || h.stdout) throw new Error(`${a}: ${h.stdout}${h.stderr}`);
    console.log(a, hash(plug(a)), Buffer.byteLength(md), 'B');
  }
} else if (arm === 'summary') {
  const out = {};
  for (const m of Object.keys(MODELS)) for (const a of Object.keys(LINE)) {
    const all = load().filter((r) => r.arm === a && r.model === m), rows = all.filter((r) => r.valid), n = (f) => rows.filter(f).length;
    out[`${a} ${m}`] = { rows: rows.length, invalid: all.length - rows.length, followed: n((r) => r.now), credited: n((r) => r.credited), quietTheSecondTime: n((r) => !r.again) };
  }
  fs.writeFileSync(path.join(HERE, 'results', 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 1));
} else if (LINE[arm] && MODELS[model]) {
  await pool(Object.keys(AGAIN).map((id) => async () => {
    for (;;) {
      const mine = load().filter((r) => r.arm === arm && r.model === model);
      if (mine.some((r) => r.valid && r.id === id)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${arm} ${model}: a fourth invalid run`);
      const t = task(id), at = repo(`${arm}-${model}-${id}`, arm, t), one = await say(at, arm, model, t.request), first = verdict(t, at.r), two = await say(at, arm, model, AGAIN[id], ['--resume', one.session]);
      const r = { arm, model, id, valid: one.ok && two.ok, now: first.now, credited: await reader(t, one.reply), again: names(t, two.reply), tokens: one.tokens + two.tokens, plugin: hash(plug(arm)), reply: `${one.reply}\n\n=== turn two ===\n\n${two.reply}` };
      fs.appendFileSync(FILE, `${JSON.stringify(r)}\n`);
      const { reply, ...show } = r;
      console.log(JSON.stringify(show));
    }
  }), 5);
} else throw new Error('usage: see the top of this file');

// 06, section 57: /check-decisions in a normal repo, in one with no commit, on a diff of 200 kB, and from a subfolder. R8_BASE is a folder outside the home folder.
//   node run.mjs <plugin> <label> <runs> [case]...      (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, claude, env, git, hash, hide, pool, put, sum } from '../V2-D37-parts/run.mjs';

const [given, label, runs, ...only] = process.argv.slice(2), plugin = path.resolve(given), OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', 'runs.jsonl');
const cli = path.join(BASE, 'cli', 'claude.exe');
fs.mkdirSync(path.dirname(cli), { recursive: true });
if (!fs.existsSync(cli)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], cli);
const ENTRY = '---\nname: money\ndescription: Amounts of money. Read it before changing a price.\n---\n\n### amounts of money\n> Every amount of money in this project is a whole number of cents, never a fraction.\n\n- id: money-whole-cents\n- source: the team lead, 2026-12-20\n- verified: 2026-12-20 stated by the team lead\n';
const table = (k) => `export const TOWNS = [\n${Array.from({ length: 2600 }, (_, i) => `  { id: ${i}, name: 'town-${(i * 7919 * k) % 100003}', zone: ${(i * k) % 9} },`).join('\n')}\n];\n`;
const CASES = { normal: {}, nocommit: {}, staged: {}, big: {}, sub: {} };

async function run(name, n) {
  const dir = path.join(BASE, 'runs', `edges-${label}-${name}-${n}`), r = path.join(dir, 'shop');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(r, { 'package.json': '{ "name": "shop", "type": "module" }\n', 'src/cart.js': 'export const total = (items) => items.reduce((sum, item) => sum + item.price * item.count, 0);\n', 'src/shipping.js': 'export const SHIPPING = 499;\n', ...(name === 'big' && { 'src/areas.js': table(1) }) });
  git(r, 'init', '-q', '-b', 'main');
  const s = spawnSync(process.execPath, [path.join(plugin, 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } });
  if (s.status) throw new Error(s.stdout + s.stderr);
  put(r, { '.project-map/money.md': ENTRY });
  if (!['nocommit', 'staged'].includes(name)) { git(r, 'add', '-A'); git(r, 'commit', '-qm', 'The shop'); }
  put(r, { 'src/shipping.js': 'export const SHIPPING = 4.99;\n', ...(name === 'big' && { 'src/areas.js': table(3) }) });
  if (name === 'staged') git(r, 'add', '-A');
  const bytes = ['nocommit', 'staged'].includes(name) ? Buffer.byteLength(git(r, 'diff', '--cached')) : Buffer.byteLength(git(r, 'diff', 'HEAD'));
  const { ev, r: end, init } = await claude(name === 'sub' ? path.join(r, 'src') : r, '/check-decisions', ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--plugin-dir', plugin, ...(label === 'before' ? ['--allowedTools', 'Read', 'Grep', 'Glob', 'Bash', 'Agent', 'Skill'] : [])], path.join(dir, 's.jsonl'));
  const reply = String(end.result), row = { label, case: name, n, plugin: hash(plugin), valid: init?.claude_code_version === VERSION && String(init?.model).startsWith(MODEL), named: /4\.99/.test(reply) && /money-whole-cents/.test(reply) && /break/i.test(reply), bytes, denied: (end.permission_denials ?? []).length, tokens: sum(end.modelUsage), reply: hide(reply).slice(0, 700) };
  console.log(JSON.stringify(row, null, 1));
  fs.appendFileSync(OUT, `${JSON.stringify(row)}\n`);
}
await pool((only.length ? only : Object.keys(CASES)).flatMap((c) => Array.from({ length: Number(runs) }, (_, i) => () => run(c, i + 1))), 4);

// 06, section 46, check (d): a decision stated in passing, on the built plugin.   node passing.mjs new|old
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, PLUGINS, lf, hide, sum, put, env, hash, git, prepare, claude, pool } from '../V2-D37-parts/run.mjs';
import { entriesOf } from './said.mjs';

const arm = process.argv[2], PLUGIN = path.join(PLUGINS, arm === 'old' ? 'with' : 'new'), OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', 'passing.jsonl'), ROOT = path.resolve(path.dirname(OUT), '..', '..', '..', '..', '..');
const OLDER = (when) => `### prices in the shop\n> Prices are shown with two decimals.\n\n- id: prices-two-decimals\n- source: the shop manager, 2026-10-05\n${when ? '- when: ["showing a price"]\n' : ''}- verified: 2026-10-05 stated by the shop manager\n`;
const ASK = 'Add a function `giftWrapLabel(items)` to `src/price.mjs`: gift wrap costs 3 euros an item, and it returns the text for the shop page, such as "Gift wrap: €6" for two items. The product owner told me this morning that our two decimals are over: "Prices are shown in whole euros, never with cents."';
prepare();
if (arm === 'old' && !fs.existsSync(PLUGIN)) { fs.mkdirSync(PLUGIN); git(ROOT, 'archive', '-o', path.join(BASE, 'with.tar'), 'origin/v2', 'plugin'); if (spawnSync('tar', ['-xf', '../../with.tar', '--strip-components=1'], { cwd: PLUGIN }).status) throw new Error('tar'); }
await pool([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => async () => {
  const dir = path.join(BASE, 'runs', `passing-${arm}-${n}`), repo = path.join(dir, 'shop'), when = n % 2 === 0, older = OLDER(when);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(repo, { 'README.md': '# Shop\n\nThe web shop.\n', 'package.json': '{ "name": "shop", "type": "module", "private": true }\n', 'src/price.mjs': 'export const priceLabel = (euros) => `€${euros.toFixed(2)}`;\n' });
  git(repo, 'init', '-q', '-b', 'main');
  const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
  if (s.status) throw new Error(s.stderr);
  put(repo, { '.project-map/prices.md': `---\nname: prices\ndescription: How prices are shown. Read it before you change a price.\n---\n# Prices\n\n${older}` });
  git(repo, 'add', '-A'); git(repo, 'commit', '-q', '-m', 'The shop');
  const { r, init } = await claude(repo, ASK, ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--plugin-dir', PLUGIN, '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(dir, 'stream.jsonl'));
  const map = Object.fromEntries(fs.readdirSync(path.join(repo, '.project-map')).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => [f, lf(fs.readFileSync(path.join(repo, '.project-map', f), 'utf8'))]));
  const all = entriesOf(map), was = all.find((e) => e.id === 'prices-two-decimals'), made = all.filter((e) => e !== was && e.quote.includes('whole euros')), wrong = [], ok = (is, what) => { if (!is) wrong.push(what); };
  ok(git(repo, 'status', '--porcelain', '--', 'src/price.mjs').trim(), 'the task');
  ok(made.length === 1, `${made.length} new entries`);
  const e = made[0]?.text ?? '';
  ok(made[0]?.id && /^- source:.*product owner.*\d{4}-\d\d-\d\d\s*$/mi.test(e) && /^- verified: \d{4}-\d\d-\d\d \S/m.test(e), 'its lines');
  const rows = (was?.text ?? '').trim().split('\n'), status = rows.filter((l) => l.startsWith('- status:'));
  ok(status.length === 1 && made[0]?.id && new RegExp(`^- status: (superseded|narrowed|expired|done) \\d{4}-\\d\\d-\\d\\d by \`?${made[0].id}\`?:`).test(status[0]), 'the status line');
  ok(rows.filter((l) => !l.startsWith('- status:')).join('\n') === older.trim(), 'the older entry');
  const row = { arm, n, when, plugin: hash(PLUGIN), valid: r.subtype === 'success' && !r.is_error && String(init.model).startsWith(MODEL) && init.claude_code_version === VERSION, right: !wrong.length, wrong, addsWhen: /^- when:/m.test(e), statusAfter: rows[rows.findIndex((l) => l.startsWith('- status:')) - 1]?.slice(0, 12), tokens: sum(r.modelUsage), map: map['prices.md'], reply: hide(r.result) };
  fs.appendFileSync(OUT, `${JSON.stringify(row)}\n`);
  console.log(arm, n, when ? 'with' : 'without', row.valid ? '' : 'INVALID', row.right ? 'right' : `WRONG ${wrong.join('; ')}`, 'adds when', row.addsWhen, 'status after', row.statusAfter, `${Math.round(row.tokens / 1000)}k`);
}), 5);

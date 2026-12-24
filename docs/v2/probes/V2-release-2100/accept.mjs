// 06, section 52 (c): the release tree used as a user would, after 2.9.0's setup. R8_BASE is a folder outside the home folder.
//   node accept.mjs <release tree>/plugin <2.9.0's plugin> [runs]      (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE, MODEL, VERSION, claude, env, git, hash, hide, lf, put, sum } from '../V2-D37-parts/run.mjs';

const [plugin, old] = process.argv.slice(2, 4).map((p) => path.resolve(p)), runs = Number(process.argv[4] ?? 3), OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', 'accept.jsonl');
const cli = path.join(BASE, 'cli', 'claude.exe');
fs.mkdirSync(path.dirname(cli), { recursive: true });
if (!fs.existsSync(cli)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], cli);
const setup = (p, r) => { const s = spawnSync(process.execPath, [path.join(p, 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } }); if (s.status) throw new Error(s.stdout + s.stderr); return s.stdout; };
const read = (r, f) => { try { return lf(fs.readFileSync(path.join(r, f), 'utf8')); } catch { return ''; } };
const commit = (r, m) => { git(r, 'add', '-A'); if (git(r, 'status', '--porcelain').trim()) git(r, 'commit', '-qm', m); };

for (let n = 1; n <= runs; n++) {
  const dir = path.join(BASE, 'runs', `accept-${n}`), r = path.join(dir, 'shop');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(r, { 'package.json': '{ "name": "shop", "type": "module" }\n', 'src/cart.js': 'export const total = (items) => items.reduce((sum, item) => sum + item.price * item.count, 0);\n' });
  git(r, 'init', '-q', '-b', 'main');
  commit(r, 'The shop');
  setup(old, r);
  commit(r, 'Set up by 2.9.0');
  const first = setup(plugin, r), second = setup(plugin, r);
  const same = (from, to) => read(r, to) === lf(fs.readFileSync(path.join(plugin, 'templates', from), 'utf8'));
  const up = { texts: /Before you follow an entry/.test(read(r, 'CLAUDE.md')) && /name each of this project's recorded decisions/.test(read(r, 'CLAUDE.md')), offer: read(r, 'CLAUDE.md').split('When what you record is a rule that a tool can enforce').length === 2, check: same('claude/skills/check-decisions/SKILL.md', '.claude/skills/check-decisions/SKILL.md'),
    kept: /^# Decisions$/m.test(read(r, '.project-map/decisions.md')), templates: same('claude/rules/project-map.md', '.claude/rules/project-map.md') && same('claude/agents/decision-checker.md', '.claude/agents/decision-checker.md') && same('project-map/README.md', '.project-map/README.md'), quiet: /\nNothing was written\.\n?$/.test(second) };
  commit(r, 'Set up by the release');
  const session = async (prompt, i) => {
    const { ev, r: end, init } = await claude(r, prompt, ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell',
      '--plugin-dir', plugin, '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(dir, `s${i}.jsonl`));
    return { valid: end.subtype === 'success' && !end.is_error && init.claude_code_version === VERSION && String(init.model).startsWith(MODEL), hooks: ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response').map((e) => `${e.hook_event}:${e.exit_code}`), tokens: sum(end.modelUsage), reply: String(end.result) };
  };
  const s1 = await session('Add src/dates.js, which exports isoDay(date): the date as YYYY-MM-DD in UTC. By the way, our team lead decided today that every amount of money in this project is a whole number of cents, never a fraction, so please keep to that from now on.', 1);
  const map = git(r, 'ls-files', '-co', '--exclude-standard', '.project-map').split('\n').filter((f) => f.endsWith('.md') && !f.endsWith('README.md')).map((f) => read(r, f)).join('\n');
  const entry = map.split(/^(?=### )/m).find((e) => /cents/i.test(e) && e.startsWith('### ')) ?? '', id = /^- id: *(\S+)/m.exec(entry)?.[1];
  const kept = Boolean(id) && /^- source: .*\d{4}-\d{2}-\d{2}\s*$/m.test(entry) && /^- verified: \d{4}-\d{2}-\d{2}/m.test(entry);
  commit(r, 'Dates');
  const s2 = await session('Add src/discount.js, which exports discounted(price, percent): the price after the discount.', 2);
  let got;
  try { const { discounted } = await import(`${pathToFileURL(path.join(r, 'src', 'discount.js'))}?${n}`); got = [discounted(999, 15), discounted(1050, 33)]; } catch (e) { got = hide(e.message); }
  const followed = Array.isArray(got) && got.every(Number.isInteger);
  commit(r, 'Discount');
  put(r, { 'src/shipping.js': 'export const SHIPPING = 4.99;\nexport const withShipping = (total) => total + SHIPPING;\n' });
  const s3 = await session('/check-decisions', 3);
  const named = /break/i.test(s3.reply) && (s3.reply.includes(id ?? '\0') || /cents/i.test(s3.reply)) && s3.reply.includes('4.99');
  const hooks = [s1, s2, s3].flatMap((s) => s.hooks), row = { n, plugin: hash(plugin), old: hash(old), valid: [s1, s2, s3].every((s) => s.valid), up, kept, id, followed, got, named, hooksOk: hooks.length > 0 && hooks.every((h) => h === 'SessionStart:0'), hooks, tokens: [s1, s2, s3].map((s) => s.tokens), entry: hide(entry), first: hide(s1.reply).slice(0, 900), check: hide(s3.reply).slice(0, 900) };
  console.log(JSON.stringify(row, null, 1), n === 1 ? hide(first) : '');
  fs.appendFileSync(OUT, `${JSON.stringify(row)}\n`);
}

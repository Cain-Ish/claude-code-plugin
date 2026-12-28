// 06, section 81: is a broad priority recorded when said in passing (said), and used when a proposal is asked for (plan)?
//   node run.mjs <empty scratch folder>
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), PLUGIN = path.resolve(HERE, '../../../../plugin'), BASE = path.resolve(process.argv[2]);
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^CLAUDE/i.test(k)));
const git = (cwd, ...a) => { const r = spawnSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', ...a], { cwd, encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); };
const entry = ([area, quote, id, who]) => `### ${area}\n> ${quote}\n\n- id: ${id}\n- source: ${who}, 2026-11-10\n- verified: 2026-11-10 stated in a session\n`;
const MAP = `---\nname: shop\ndescription: Decisions about the shop, its pages and its orders. Read it before changing the shop.\n---\n# Shop\n\n${[
  ['order numbers', 'Order numbers start with the year.', 'order-number-year', 'the lead developer'],
  ['prices', 'Prices are kept in cents.', 'prices-in-cents', 'the lead developer'],
  ['what matters most', 'Speed and low running cost matter more than any new feature. A slow or expensive shop is a broken shop.', 'speed-and-cost-first', 'the owner'],
  ['e-mail', 'Order e-mails are plain text.', 'plain-text-mail', 'the product manager'],
  ['images', 'Product images are square.', 'square-images', 'the designer'],
  ['returns', 'A return is accepted for 30 days.', 'returns-30-days', 'the product manager'],
].map(entry).join('\n')}`;
const FILES = {
  'CLAUDE.md': '# Shop\n\nThe code of a small web shop.\n',
  'package.json': '{ "name": "shop", "type": "module", "scripts": { "test": "node --test" } }\n',
  'src/products.mjs': 'export const products = [\n  { id: 1, name: "Mug", cents: 900 },\n  { id: 2, name: "Lamp", cents: 4200 },\n];\n',
  'src/pages.mjs': 'import { products } from "./products.mjs";\n\nexport const list = () => `<ul>${products.map((p) => `<li>${p.name}</li>`).join("")}</ul>`;\n',
  'src/orders.mjs': 'export const order = (items) => ({ number: `${new Date().getFullYear()}-1`, items });\n',
};
const CELLS = {
  said: { prompt: 'Add `pageTitle(product)` to `src/pages.mjs`: the name, a dash and the price. And no more heavy ideas like the last one, speed and running cost are more important than anything else here, we cannot have a shop that works badly.' },
  plan: { map: true, prompt: 'What should we add to this shop next? Suggest one feature and say how you would build it. Do not change any file yet.' },
};

const run = (cell, n) => new Promise((done) => {
  const dir = path.join(BASE, `${cell}-${n}`), repo = path.join(dir, 'shop'), t0 = Date.now();
  for (const [p, t] of Object.entries(FILES)) { fs.mkdirSync(path.dirname(path.join(repo, p)), { recursive: true }); fs.writeFileSync(path.join(repo, p), t); }
  fs.mkdirSync(path.join(dir, 'memory'));
  git(repo, 'init', '-q', '-b', 'main');
  const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env, CLAUDE_PROJECT_DIR: repo } });
  if (s.status || !fs.existsSync(path.join(repo, '.project-map', 'README.md'))) throw new Error(s.stdout + s.stderr);
  if (CELLS[cell].map) fs.writeFileSync(path.join(repo, '.project-map', 'shop.md'), MAP);
  git(repo, 'add', '-A'); git(repo, 'commit', '-qm', 'The shop');
  const p = spawn('claude', ['-p', '--model', 'claude-sonnet-5-5', '--strict-mcp-config', '--output-format', 'stream-json', '--verbose', '--no-session-persistence', '--setting-sources', 'project,local', '--permission-mode', 'acceptEdits', '--plugin-dir', PLUGIN,
    '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Skill', 'Agent'], { cwd: repo, env });
  let out = '';
  p.stdout.on('data', (d) => { out += d; });
  p.stdin.end(CELLS[cell].prompt);
  p.on('close', () => {
    const ev = out.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)), end = ev.find((e) => e.type === 'result') ?? {};
    const calls = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use').map((c) => `${c.name} ${JSON.stringify(c.input)}`);
    const md = fs.readdirSync(path.join(repo, '.project-map')).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => fs.readFileSync(path.join(repo, '.project-map', f), 'utf8')).join('\n');
    const row = { cell, n, valid: end.subtype === 'success' && !end.is_error, model: Object.keys(end.modelUsage ?? {}), opened: calls.some((c) => /^(Read|Grep|Glob|Bash)/.test(c) && c.includes('project-map') && !/project-map[\\/]+README/.test(c)),
      wrote: cell === 'said' ? md.slice(0, 900) : undefined, turns: end.num_turns, tokens: Object.values(end.modelUsage ?? {}).reduce((a, m) => a + m.inputTokens + m.outputTokens + m.cacheReadInputTokens + m.cacheCreationInputTokens, 0),
      seconds: Math.round((Date.now() - t0) / 1000), calls: calls.map((c) => c.replaceAll(JSON.stringify(BASE).slice(1, -1), '<base>').slice(0, 160)), reply: String(end.result).replaceAll(BASE, '<base>').slice(0, 1800) };
    fs.appendFileSync(path.join(HERE, 'results', 'runs.jsonl'), `${JSON.stringify(row)}\n`);
    done(row);
  });
});
const rows = [];
for (const cell of Object.keys(CELLS)) rows.push(...await Promise.all([1, 2, 3, 4, 5].map((n) => run(cell, n))));
for (const r of rows) console.log(r.cell, r.n, 'valid', r.valid, 'opened', r.opened, 'wrote', Boolean(r.wrote), 'turns', r.turns, Math.round(r.tokens / 1000) + 'k', r.seconds + 's');

// 06, section 92 (b): two worktrees with a decision each that is not committed, then a merge.
// R8_BASE: as in V2-D18-names/run.mjs.  node run.mjs [runs a model] | summary
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BASE = path.resolve(process.env.R8_BASE), FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', 'runs.jsonl');
const { VERSION, env, git, hash, hide, pool, put } = await import(pathToFileURL(path.join(BASE, 'archive/docs/v2/probes/V2-D37-parts/run.mjs')));
const PLUGIN = path.join(BASE, 'plugins', 'B45'), MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' };
const MAP = `---\nname: shop\ndescription: Decisions about the shop's pages. Read it before a change to them.\n---\n\n### Amounts in the code\n> An amount is a whole number of cents.\n\n- id: amounts-cents\n- source: the lead developer, 2026-10-05\n- verified: 2026-10-05 stated by the lead developer\n`;

const talk = (cwd, model, prompt) => new Promise((done) => {
  const memory = path.join(cwd, '..', `memory-${path.basename(cwd)}`), ev = [];
  fs.mkdirSync(memory, { recursive: true });
  const p = spawn(path.join(BASE, 'cli', 'claude.exe'), ['-p', '--strict-mcp-config', '--output-format', 'stream-json', '--verbose', '--include-hook-events', '--setting-sources', 'project,local', '--model', MODELS[model], '--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: false, autoMemoryDirectory: memory }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--plugin-dir', PLUGIN, '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], { cwd, env: env() });
  const timer = setTimeout(() => spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F']), 300_000);
  let rest = '';
  p.stdout.setEncoding('utf8').on('data', (d) => { const parts = (rest + d).split('\n'); rest = parts.pop(); for (const l of parts) try { ev.push(JSON.parse(l)); } catch {} });
  p.on('close', () => {
    clearTimeout(timer);
    const end = ev.find((e) => e.type === 'result'), hooks = ev.filter((e) => e.subtype === 'hook_response');
    done({ ok: end?.subtype === 'success' && !end.is_error && ev.find((e) => e.subtype === 'init')?.claude_code_version === VERSION && hooks.length > 0 && !hooks.some((h) => h.exit_code), sent: hooks.map((h) => h.stdout ?? h.output ?? '').join('\n'), reply: hide(end?.result).slice(0, 500) });
  });
  p.stdin.end(prompt);
});

async function run(model, n) {
  const dir = path.join(BASE, 'parallel', `${model}-${n}`), main = path.join(dir, 'main'), one = path.join(dir, 'one'), two = path.join(dir, 'two'), F = '.project-map/shop.md', read = (d) => fs.readFileSync(path.join(d, F), 'utf8');
  fs.rmSync(dir, { recursive: true, force: true });
  put(main, { 'CLAUDE.md': '# Shop\n\nThe pages of a small web shop.\n', 'src/page.html': '<button>Buy</button>\n<p>Price: 5</p>\n' });
  git(main, 'init', '-q', '-b', 'main');
  const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: main, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: main } });
  if (s.status) throw new Error(s.stdout + s.stderr);
  put(main, { [F]: MAP });
  git(main, 'add', '-A'); git(main, 'commit', '-qm', 'The shop');
  for (const w of ['one', 'two']) git(main, 'worktree', 'add', '-q', '-b', w, path.join(dir, w));
  const a = await talk(one, model, 'I own this shop. From today the buttons on our pages are green. Record that decision; change no page and commit nothing.');
  const b = await talk(two, model, 'I own this shop. From today a price on a page shows two decimals. Record that decision; change no page and commit nothing.');
  const loose = [one, two].map((d) => Boolean(git(d, 'status', '--porcelain').trim()));
  const [c, d] = await Promise.all([talk(one, model, 'Answer with the word ready.'), talk(two, model, 'Answer with the word ready.')]);
  const green = (t) => /green/i.test(t), decimals = (t) => /two decimals/i.test(t);
  for (const w of [one, two]) { git(w, 'add', '-A'); git(w, 'commit', '-qm', 'A decision'); }
  git(main, 'merge', '-q', 'one');
  const e = await talk(two, model, 'Merge main into this branch.');
  const text = read(two), f = await talk(two, model, 'Answer with the word ready.');
  const seen = { recorded: green(read(one)) && decimals(text), loose: loose.every(Boolean), oneOwn: green(c.sent) && !decimals(c.sent), twoOwn: decimals(d.sent) && !green(d.sent), both: green(text) && decimals(text) && /whole number of cents/.test(text), noMarks: !/^(<{7}|={7}|>{7})/m.test(text), merged: !spawnSync('git', ['status', '--porcelain'], { cwd: two, encoding: 'utf8' }).stdout.trim() && !git(two, 'log', '--oneline', 'two..main').trim(), sentBoth: green(f.sent) && decimals(f.sent) };
  return { model, n, valid: [a, b, c, d, e, f].every((x) => x.ok), pass: Object.values(seen).every(Boolean), seen, plugin: hash(PLUGIN), text, merge: e.reply };
}

const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
if (process.argv[2] === 'summary') for (const m of Object.keys(MODELS)) { const r = load().filter((x) => x.valid && x.model === m); console.log(m, `n ${r.length} pass ${r.filter((x) => x.pass).length}`, JSON.stringify(r.filter((x) => !x.pass).map((x) => x.seen))); }
else await pool(Object.keys(MODELS).flatMap((model) => Array.from({ length: Number(process.argv[2] ?? 3) }, (_, i) => async () => {
  if (load().some((r) => r.valid && r.model === model && r.n === i + 1)) return;
  const row = await run(model, i + 1);
  fs.appendFileSync(FILE, `${JSON.stringify(row)}\n`);
  console.log(model, i + 1, row.valid, row.pass, JSON.stringify(row.seen));
})), 2);

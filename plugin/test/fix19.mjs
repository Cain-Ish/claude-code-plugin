import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PLUGIN = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const imp = (f) => import(pathToFileURL(path.join(PLUGIN, 'scripts', f)).href);
const M = await imp('map.mjs');
const HOOK = path.join(PLUGIN, 'scripts', 'hook.mjs');
const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'pm-fix19-')));
const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDE_|NoDefaultCurrentDirectoryInExePath)/i.test(k))), TEMP: tmp, TMP: tmp, TMPDIR: tmp };
const only = process.env.FIX19_ONLY;
let failed = 0, n = 0;
const item = (id, f) => {
  if (only && only !== id) return;
  let bad;
  try { bad = Object.entries(f()).filter(([, ok]) => !ok).map(([k]) => k); } catch (e) { bad = [`threw: ${e.message.split('\n')[0]}`]; }
  console.log(bad.length ? `FAIL  ${id}: ${bad.join('; ')}` : `pass  ${id}`);
  if (bad.length) failed++;
};
const put = (r, f, t) => { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); };
const repo = (files) => {
  const r = path.join(tmp, `r${++n}`);
  fs.mkdirSync(r);
  const g = (...a) => { const x = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd: r, encoding: 'utf8' }); if (x.status) throw new Error(x.stderr); };
  g('init', '-q');
  for (const [f, t] of Object.entries(files)) put(r, f, t);
  g('add', '-A');
  g('commit', '-qm', 'base', '--allow-empty');
  return r;
};
const run = (r, args, input = '', more = {}) => spawnSync(process.execPath, args, { cwd: r, input, encoding: 'utf8', timeout: 60_000, env: { ...env, CLAUDE_CONFIG_DIR: path.join(tmp, 'cfg'), CLAUDE_PROJECT_DIR: r, ...more } });
const hook = (r, arg, input = {}, more) => run(r, [HOOK, arg], JSON.stringify({ cwd: r, session_id: 'fix19', ...input }), more);

item('AV-10', () => {
  const src = `${'the quick brown fox jumps over a lazy dog again and again. '.repeat(27_000)}\nEvery price is stored in cents.\n`;
  const files = { 'docs/spec.md': src };
  for (let i = 0; i < 200; i++) files[`.project-map/t${i}.md`] = `### e${i}\n> Every price is stored in euros.\n\n- id: e-${i}\n- source: docs/spec.md, 2026-11-01\n- status: superseded 2026-11-02 by gone-${i}: nothing\n`;
  const r = repo(files);
  const stdout = Array.from({ length: 200 }, (_, i) => `### e${i}\n`).join('');
  const t = performance.now();
  const out = hook(r, 'bash', { tool_name: 'Bash', tool_input: { command: 'cat .project-map/*.md' }, tool_response: { stdout } }).stdout;
  const ms = performance.now() - t;
  console.log(`      AV-10: ${Math.round(ms)} ms for 200 map files`);
  return { 'in time': ms < (process.env.CI ? 8000 : 2000), 'it answers for all 200': out.includes('The labels for the 200 map files') };
});

item('AV-11', () => {
  const root = path.parse(tmp).root;
  const a = path.join(tmp, 'ab'), b = path.join(tmp, 'abc');
  fs.mkdirSync(a); fs.mkdirSync(b);
  put(tmp, 'at-root.md', 'Every price is stored in cents.\n');
  const at = path.relative(root, path.join(tmp, 'at-root.md')).split(path.sep).join('/');
  return { 'a file under the disk root': M.inRepo(root, path.join(tmp, 'at-root.md')), 'the root itself': M.inRepo(root, root), 'the refinder reads there': M.refinder(root)(at, 'Every price is stored in cents.') === true, 'a sibling stays outside': !M.inRepo(a, b), 'a child is inside': M.inRepo(a, path.join(a, 'new.md')) };
});

item('AV-22', () => {
  const refused = (r, cfg) => { const x = hook(r, 'setup', {}, { CLAUDE_CONFIG_DIR: cfg }); return x.status === 0 && /Nothing was created/.test(x.stdout) && !fs.existsSync(path.join(r, 'CLAUDE.md')) && !fs.existsSync(path.join(r, '.project-map')); };
  const own = repo({}), holds = repo({ 'cfg/settings.json': '{}' }), plain = repo({}), inside = path.join(tmp, 'cfg2', 'skills', 'mine');
  fs.mkdirSync(path.join(inside, '.git'), { recursive: true });
  hook(plain, 'setup');
  return { 'the config folder itself': refused(own, own), 'a repo that holds it': refused(holds, path.join(holds, 'cfg')), 'another repo is set up': fs.existsSync(path.join(plain, 'CLAUDE.md')), 'a repo that would hold it': refused(holds, path.join(holds, 'not-yet')), 'a repo under it is set up': !refused(inside, path.join(tmp, 'cfg2')) && fs.existsSync(path.join(inside, 'CLAUDE.md')) };
});

item('AV-23', () => {
  const facts = {};
  for (const f of ['.claude', '.project-map']) for (const cmd of ['setup', 'onboard']) {
    const r = repo({ [f]: 'a file\n' });
    const x = hook(r, cmd);
    const out = x.stdout + x.stderr;
    facts[`${cmd}, ${f}: exit 0, no stack, no path`] = x.status === 0 && x.stderr === '' && !/\n\s+at /.test(out) && !out.includes(tmp) && !out.includes(tmp.replaceAll('\\', '/'));
    if (cmd === 'setup') facts[`setup, ${f}: says why and what it wrote`] = new RegExp(`^second-brain setup stopped: \\${f} [^\\n]*CLAUDE\\.md[^\\n]*\\n$`).test(x.stdout);
    if (cmd === 'onboard' && f === '.project-map') facts['onboard, .project-map: one line'] = /^second-brain onboard stopped: \.project-map [^\n]*\n$/.test(x.stdout);
  }
  return facts;
});

const MR = '.claude/skills/map-review/SKILL.md';
item('AV-16', () => {
  const text = fs.readFileSync(path.join(PLUGIN, 'templates', 'claude', 'skills', 'map-review', 'SKILL.md'), 'utf8');
  const says = (s) => text.replace(/\s+/g, ' ').includes(s);
  const old = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'earlier', '2.7.0', 'claude', 'skills', 'map-review', 'SKILL.md'), 'utf8');
  const r = repo({ [MR]: old });
  const edited = repo({ [MR]: `${old}mine\n` });
  hook(r, 'setup'); hook(edited, 'setup');
  return { 'the whole draft and its whole folder are shown': says('Show its whole text, not a summary.') && says("Name every other file and link in a skill draft's folder too, subfolders included"),
    'the powers are named before the question': says('Its powers, before the question: name each one it sets, new or not, and what it allows:') && ['permissionMode', 'hooks', 'mcpServers', 'allowed-tools', 'memory'].every((k) => says(`\`${k}\``)),
    'no line of it runs a command': !/!`|^\s*```!/m.test(text),
    'setup updates an unchanged copy': fs.readFileSync(path.join(r, MR), 'utf8') === text && text !== old, 'setup keeps an edited one': fs.readFileSync(path.join(edited, MR), 'utf8') === `${old}mine\n` };
});

fs.rmSync(tmp, { recursive: true, force: true });
process.exitCode = failed;

// 06, section 9 (2.6.1, the audit's fixes AU-1 to AU-20; AU-4 is checked at the release): one case per item, each in
// its own temp repo, run against the plugin folder given (default: this one). Every case prints pass or fail; the exit
// code is the number of failures. Run on 2.6.0's product it shows which cases that build fails.
//   node fix261.mjs [plugin folder]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN = path.resolve(process.argv[2] ?? path.join(HERE, '..'));
const imp = (f) => import(pathToFileURL(path.join(PLUGIN, 'scripts', f)).href);
const M = await imp('map.mjs');
const S = await imp('setup.mjs');
const NODE = process.execPath;
const HOOK = path.join(PLUGIN, 'scripts', 'hook.mjs');
const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'pm-fix261-')));
const ostemp = path.join(tmp, 'ostemp');
fs.mkdirSync(ostemp);
let failed = 0;
const check = (id, ok, why = '') => { console.log(`${ok ? 'pass' : 'FAIL'}  ${id}${ok ? '' : `: ${String(why).slice(0, 600)}`}`); if (!ok) failed++; };
// FIX261_ONLY=<regex>: only the cases whose name it matches (the mutation run's)
const only = process.env.FIX261_ONLY ? new RegExp(process.env.FIX261_ONLY) : null;
const tryCheck = async (id, f) => { if (only && !only.test(`${id} `)) return; try { await f(); } catch (e) { check(id, false, e.message.split('\n')[0]); } };
const text = (f) => { try { return fs.readFileSync(path.join(PLUGIN, f), 'utf8'); } catch { return ''; } };
const MR = 'templates/claude/skills/map-review/SKILL.md';
const MR260 = fs.readFileSync(path.join(HERE, 'earlier', '2.6.0-release', 'claude', 'skills', 'map-review', 'SKILL.md'), 'utf8');
const saved = { cfg: process.env.CLAUDE_CONFIG_DIR, TEMP: process.env.TEMP, TMP: process.env.TMP, TMPDIR: process.env.TMPDIR };
for (const k of ['TEMP', 'TMP', 'TMPDIR']) process.env[k] = ostemp;
// children run as from a plain shell, never with the session's own plugin variables, project or config
const clean = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(NoDefaultCurrentDirectoryInExePath|CLAUDE_PLUGIN_DATA|CLAUDE_PLUGIN_ROOT|CLAUDE_PROJECT_DIR|CLAUDE_CONFIG_DIR|CLAUDE_CODE_ENTRYPOINT)$/i.test(k))), TEMP: ostemp, TMP: ostemp, TMPDIR: ostemp };
let n = 0;
const put = (r, f, t) => { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); };
// a repo with files committed, then the uncommitted ones written
const repoWith = (files, uncommitted = {}) => {
  const r = path.join(tmp, `r${++n}`);
  const g = (...a) => { const x = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a], { cwd: r, encoding: 'utf8' }); if (x.status) throw new Error(x.stderr); return x.stdout; };
  fs.mkdirSync(r, { recursive: true });
  g('init', '-q');
  g('config', 'core.autocrlf', 'false');
  for (const [f, t] of Object.entries(files)) put(r, f, t);
  g('add', '-A');
  g('commit', '-qm', 'base');
  for (const [f, t] of Object.entries(uncommitted)) put(r, f, t);
  return { r, g };
};
const entry = (h, q, src = 'the lead developer, 2026-11-08') => `### ${h}\n> ${q}\n\n- id: ${h}\n- source: ${src}\n- when: ["work"]\n`;
const MAPF = '.project-map/decisions.md';
console.log(`node ${process.version}; plugin ${PLUGIN === path.resolve(HERE, '..') ? 'this one' : 'given'}`);

// AU-12: session start and status say why git cannot run
await tryCheck('AU-12 why git cannot run', () => {
  const { r } = repoWith({ [MAPF]: entry('dates', 'Dates show as DD.MM.YYYY across the app.') });
  const data = path.join(tmp, `data${n}`);
  const statusOf = (env) => spawnSync(NODE, ['--input-type=module', '-e', `const { status } = await import(${JSON.stringify(pathToFileURL(path.join(PLUGIN, 'scripts', 'status.mjs')).href)}); console.log(status(${JSON.stringify(r)}, ${JSON.stringify(data)}));`], { encoding: 'utf8', env: { ...clean, ...env }, cwd: r }).stdout;
  // no global or system git config, which on CI's runners trusts every folder (safe.directory=*)
  const empty = path.join(tmp, 'empty.gitconfig');
  fs.writeFileSync(empty, '');
  const owner = { GIT_TEST_ASSUME_DIFFERENT_OWNER: '1', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: empty };
  const start = spawnSync(NODE, [HOOK, 'session-start'], { input: JSON.stringify({ source: 'startup' }), encoding: 'utf8', env: { ...clean, CLAUDE_PROJECT_DIR: r, ...owner } }).stdout;
  const st = statusOf(owner);
  const noGit = clean.PATH.split(path.delimiter).filter((d) => !['git', 'git.exe'].some((f) => fs.existsSync(path.join(d, f)))).join(path.delimiter);
  const st2 = statusOf({ PATH: noGit });
  check('AU-12 why git cannot run', /does not trust this folder/.test(start) && /does not trust this folder/.test(st) && !/never committed/.test(st) && /git was not found/.test(st2) && !/never committed/.test(st2), JSON.stringify({ start, st, st2 }));
});

// AU-14: setup finds its section in a UTF-16 CLAUDE.md
await tryCheck('AU-14 a UTF-16 CLAUDE.md', () => {
  const tpl = fs.readFileSync(path.join(PLUGIN, 'templates', 'CLAUDE.template.md'), 'utf8');
  const body = `# Project\n\n## Team memory${tpl.split('## Team memory')[1]}`;
  const { r } = repoWith({ 'README.md': '# r\n' });
  fs.writeFileSync(path.join(r, 'CLAUDE.md'), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(body, 'utf16le')]));
  spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qam', 'x'], { cwd: r });
  spawnSync('git', ['add', 'CLAUDE.md'], { cwd: r });
  spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'claude'], { cwd: r });
  const out = S.setup(r, PLUGIN);
  check('AU-14 a UTF-16 CLAUDE.md', !/has no team-memory section/.test(out), out);
});

// AU-16: a huge source, or one through a link out of the repo, is not read
await tryCheck('AU-16 the re-find reads as map files are read', () => {
  const q = 'Prices round half up to whole cents.';
  const outside = path.join(tmp, `outside${n}`);
  put(outside, 'rules.md', `${q}\n`);
  const { r } = repoWith({ [MAPF]: [entry('big', q, 'docs/big.md, 2026-11-01'), entry('out', q, 'docs/out/rules.md, 2026-11-01'), entry('fine', q, 'docs/ok.md, 2026-11-01')].join('\n'),
    'docs/big.md': `${q}\n${'pad '.repeat(1_400_000)}\n`, 'docs/ok.md': `${q}\n` });
  fs.symlinkSync(outside, path.join(r, 'docs', 'out'), 'junction');
  const o = spawnSync(NODE, [path.join(PLUGIN, 'scripts', 'status.mjs'), path.join(tmp, 'au16')], { encoding: 'utf8', env: { ...clean, CLAUDE_PROJECT_DIR: r } }).stdout;
  check('AU-16 the re-find reads as map files are read', o.includes('cannot read docs/big.md') && o.includes('cannot read docs/out/rules.md') && !o.includes('docs/ok.md'), o);
});

await tryCheck('AU-17 an earlier map-review is updated', () => {
  const { r } = repoWith({ 'README.md': '# r\n', '.claude/skills/map-review/SKILL.md': MR260 });
  const out = S.setup(r, PLUGIN);
  const now = fs.readFileSync(path.join(r, '.claude/skills/map-review/SKILL.md'), 'utf8');
  check('AU-17 an earlier map-review is updated', /Updated to this version's templates[^\n]*\.claude\/skills\/map-review\/SKILL\.md/.test(out) && now === text(MR), out.split('\n').slice(0, 4).join(' | '));
});

// AU-19 (attempt 2): a staged draft is not team memory, so its entry is not counted as waiting
await tryCheck('AU-19 a staged draft is not team memory', () => {
  const staged = `### staged\n> Staged words in a draft here.\n\n- id: staged\n- proposed: dream 2026-11-20\n- source: the lead developer, 2026-11-20\n- when: ["work"]\n`;
  const { r } = repoWith({ [MAPF]: entry('dates', 'Dates show as DD.MM.YYYY across the app.') }, { '.project-map/drafts/x/SKILL.md': staged });
  check('AU-19 a staged draft is not team memory', M.waiting(r) === '' && !M.mapMd(r).some((f) => f.includes('drafts/')), JSON.stringify({ waiting: M.waiting(r), mapMd: M.mapMd(r) }));
});

for (const [k, v] of [['CLAUDE_CONFIG_DIR', saved.cfg], ['TEMP', saved.TEMP], ['TMP', saved.TMP], ['TMPDIR', saved.TMPDIR]]) if (v === undefined) delete process.env[k]; else process.env[k] = v;
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
console.log(failed ? `${failed} case(s) failed` : 'fix261 ok');
process.exitCode = failed;

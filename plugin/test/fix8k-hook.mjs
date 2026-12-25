// 06, section 8, 8k, group A (the hook side): one case per item, each in its own temp repo, run against the plugin
// folder given (default: this one). Every case prints pass or fail; the exit code is the number of failures. Run on
// the 8i and 8j copy it shows which cases that build fails. Hooks run on the Node that runs this file.
//   node fix8k-hook.mjs [plugin folder]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PLUGIN = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const HOOK = path.join(PLUGIN, 'scripts', 'hook.mjs');
const NODE = process.execPath;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-fix8k-'));
const ostemp = path.join(tmp, 'ostemp');
fs.mkdirSync(ostemp);
// a Claude Code shell sets NoDefaultCurrentDirectoryInExePath; a plain shell does not, so the children run without it,
// and never with the session's own plugin data. A PATH given replaces the one inherited in any letter case
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(NoDefaultCurrentDirectoryInExePath|CLAUDE_PLUGIN_DATA|CLAUDE_PLUGIN_ROOT)$/i.test(k)));
const env = (repo, extra = {}) => ({ ...Object.fromEntries(Object.entries(clean).filter(([k]) => !(extra.PATH && /^path$/i.test(k)))), CLAUDE_PROJECT_DIR: repo, BRAIN_DIR: path.join(tmp, 'no-v1'), TEMP: ostemp, TMP: ostemp, TMPDIR: ostemp, ...extra });
const node = (args, repo, { input = '', extra, timeout = 60_000, cwd } = {}) => spawnSync(NODE, args, { input, encoding: 'utf8', env: env(repo, extra), timeout, cwd });
// a preload that runs before the hook's modules (node --import)
const pre = (code) => ['--import', `data:text/javascript,${encodeURIComponent(`import fs from 'node:fs'; ${code}`)}`];
const hook = (repo, which, input, opts = {}) => {
  const t0 = Date.now();
  const r = node([...(opts.pre ?? []), HOOK, which], repo, { ...opts, input: typeof input === 'string' ? input : JSON.stringify({ cwd: repo, session_id: 'fix8k', ...input }) });
  const j = r.stdout ? JSON.parse(r.stdout) : {};
  return { out: j.hookSpecificOutput?.additionalContext ?? '', msg: j.systemMessage, raw: r.stdout, ms: Date.now() - t0, status: r.status, timedOut: r.error?.code === 'ETIMEDOUT', err: r.stderr };
};
const entry = (h, q, src = 'the lead developer, 2026-11-08', more = '') => `### ${h}\n> ${q}\n\n- source: ${src}\n- when: ["work"]\n${more}`;
let n = 0;
const repoWith = (files, uncommitted = {}) => {
  const r = path.join(tmp, `r${++n}`);
  fs.mkdirSync(r, { recursive: true });
  const g = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a], { cwd: r, encoding: 'utf8' });
  g('init', '-q');
  for (const [f, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); }
  g('add', '-A');
  g('commit', '-qm', 'base');
  for (const [f, t] of Object.entries(uncommitted)) { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.appendFileSync(path.join(r, f), t); }
  return r;
};
const MAPF = '.project-map/decisions.md';
const base = () => repoWith({ [MAPF]: entry('dates', 'Dates show as DD.MM.YYYY across the app.'), 'README.md': '# r\n' }, { [MAPF]: `\n${entry('pricing', 'Prices round half up to whole cents.')}` });
const PROPOSED = '- proposed: dream 2026-11-19\n';
const withProposal = () => repoWith({ [MAPF]: entry('dates', 'Dates show as DD.MM.YYYY across the app.', 'the PM, 2026-11-08', PROPOSED) });
const posix = process.platform !== 'win32';
let failed = 0;
const check = (id, ok, why = '') => { console.log(`${ok ? 'pass' : 'FAIL'}  ${id}${ok ? '' : `: ${why}`}`); if (!ok) failed++; };
const tryCheck = async (id, f) => { try { await f(); } catch (e) { check(id, false, e.message); } };
const NEEDS = 'The project map needs Node 20 or later; install it, or disable the plugin.';
console.log(`node ${process.version}; hooks run on ${spawnSync(NODE, ['-p', 'process.version'], { encoding: 'utf8' }).stdout.trim()}`);

// H3: a link in the map that leads out of the repo is never walked or read, so session start counts
// nothing from there
await tryCheck('H3 link out of the repo', () => {
  const r = withProposal();
  const outside = path.join(tmp, 'outside', 'deep');
  fs.mkdirSync(outside, { recursive: true });
  fs.writeFileSync(path.join(outside, 'notes.md'), entry('Outside heading', 'Text from outside the repo stays out.', 'the PM, 2026-11-08', PROPOSED));
  fs.symlinkSync(path.join(tmp, 'outside'), path.join(r, '.project-map', 'out'), 'junction');
  const x = hook(r, 'session-start', { source: 'startup' });
  check('H3 link out of the repo', x.status === 0 && /1 proposed entry\./.test(x.msg ?? ''), x.raw);
});
// a single map file linked out of the repo (file links need POSIX, or Windows' developer mode)
await tryCheck('H3 file link out of the repo', () => {
  const r = withProposal();
  const outside = path.join(tmp, 'outside-file.md');
  fs.writeFileSync(outside, entry('Outside file heading', 'Text from a file outside the repo stays out.', 'the PM, 2026-11-08', PROPOSED));
  try { fs.symlinkSync(outside, path.join(r, '.project-map', 'linked.md'), 'file'); } catch (e) { if (e.code === 'EPERM') return console.log('skip  H3 file link out of the repo: no file links here'); throw e; }
  const x = hook(r, 'session-start', { source: 'startup' });
  check('H3 file link out of the repo', x.status === 0 && /1 proposed entry\./.test(x.msg ?? ''), x.raw);
});
// the map folder itself linked out of the repo: nothing under it is walked, read or named
await tryCheck('H3 the map folder linked out', () => {
  const r = repoWith({ 'README.md': '# r\n' });
  const outside = path.join(tmp, 'outside-map', 'sub', 'deeper');
  fs.mkdirSync(outside, { recursive: true });
  fs.writeFileSync(path.join(outside, 'client-acme-contract.md'), entry('Outside map heading', 'Text from outside the repo stays out.', 'the PM, 2026-11-08', PROPOSED));
  fs.symlinkSync(path.join(tmp, 'outside-map'), path.join(r, '.project-map'), 'junction');
  const s = hook(r, 'session-start', { source: 'startup' });
  check('H3 the map folder linked out', !s.msg && s.status === 0 && s.out !== '' && !/client-acme|Outside map heading/.test(s.out), `${s.msg} | ${s.out.slice(0, 300)}`);
});

// H4: a map file over 4 MB is read nowhere: session start does not name it, its proposal does
// not wait
await tryCheck('H4 map file over 4 MB', () => {
  const r = base();
  fs.writeFileSync(path.join(r, '.project-map', 'huge.md'), `---\nname: huge\ndescription: Huge.\n---\n${entry('huge', 'A very large map file stays unread.', 'the PM, 2026-11-08', '- id: huge-1\n- proposed: dream 2026-11-19\n')}${'x'.repeat(5 << 20)}`);
  const s = hook(r, 'session-start', { source: 'startup' }, { extra: { CLAUDE_PLUGIN_DATA: path.join(tmp, 'h4-data') } });
  check('H4 map file over 4 MB', s.status === 0 && !s.msg, s.msg);
});
if (posix) {
  await tryCheck('H4 FIFO at session start', () => {
    const r = base();
    spawnSync('mkfifo', [path.join(r, '.project-map', 'pipe.md')]);
    const s = hook(r, 'session-start', { source: 'startup' }, { timeout: 8_000 });
    check('H4 FIFO at session start', !s.timedOut && s.status === 0, `timed out: ${s.timedOut}; ${s.out.slice(0, 200)}`);
  });
  await tryCheck('H4 link to a device at session start', () => {
    const r = base();
    fs.symlinkSync('/dev/zero', path.join(r, '.project-map', 'zero.md'));
    const s = hook(r, 'session-start', { source: 'startup' }, { timeout: 8_000 });
    check('H4 link to a device at session start', !s.timedOut && s.status === 0, `timed out: ${s.timedOut}`);
  });
}

// H7: git starts by its full path. A fake git in the repo, which a bare name runs on Windows (and on POSIX with a
// relative PATH entry), never runs; with no git on PATH the resolver gives an absolute path that does not exist
const fakeGit = (dir) => {
  if (posix) { fs.writeFileSync(path.join(dir, 'git'), '#!/bin/sh\necho fake git\n', { mode: 0o755 }); return; }
  // a copy, not a link: a link to the running node.exe cannot be deleted while it runs
  fs.copyFileSync(NODE, path.join(dir, 'git.exe'));
};
await tryCheck('H7 a git in the repo never runs', () => {
  const r = base();
  fakeGit(r);
  const probe = `const m = await import(${JSON.stringify(pathToFileURL(path.join(PLUGIN, 'scripts', 'map.mjs')).href)}); console.log(m.git(process.cwd(), '--version').stdout);`;
  const x = node(['--input-type=module', '-e', probe], r, { cwd: r, extra: { PATH: `.${path.delimiter}${process.env.PATH}` } });
  check('H7 a git in the repo never runs', /^git version/.test(x.stdout), `${x.stdout}${x.stderr.slice(0, 200)}`);
});
await tryCheck('H7 no git on PATH', () => {
  const r = base();
  fakeGit(r);
  const empty = path.join(tmp, 'h7-empty');
  fs.mkdirSync(empty, { recursive: true });
  const probe = `const m = await import(${JSON.stringify(pathToFileURL(path.join(PLUGIN, 'scripts', 'map.mjs')).href)}); const p = m.exe('git'); const g = m.git(process.cwd(), '--version'); console.log(JSON.stringify({ p, abs: (await import('node:path')).isAbsolute(p), there: (await import('node:fs')).existsSync(p), status: g.status, out: g.stdout }));`;
  const x = node(['--input-type=module', '-e', probe], r, { cwd: r, extra: { PATH: `.${path.delimiter}${empty}` } });
  const o = JSON.parse(x.stdout || '{}');
  const start = node([HOOK, 'session-start'], r, { cwd: r, input: JSON.stringify({ source: 'startup' }), extra: { PATH: `.${path.delimiter}${empty}` } }).stdout;
  check('H7 no git on PATH', o.abs === true && o.there === false && o.status !== 0 && !o.out && start.includes('git was not found on PATH'), `${x.stdout}${x.stderr.slice(0, 200)} | ${start}`);
});

// Q-1: a forked session starts as a resumed one does, so it gets the start context too (the docs leave open whether a
// fork carries its parent's). Q-3: each hook stops after 10 seconds, not the default 600
await tryCheck('Q-1 and Q-3 in hooks.json', () => {
  const { hooks } = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'hooks', 'hooks.json'), 'utf8'));
  const all = Object.values(hooks).flatMap((g) => g.flatMap((m) => m.hooks));
  check('Q-1 the fork source', hooks.SessionStart[0].matcher.split('|').includes('fork'), hooks.SessionStart[0].matcher);
  check('Q-3 a 10-second timeout on every hook', all.length === 1 && all.every((h) => h.timeout === 10), JSON.stringify(all.map((h) => h.timeout)));
});

// Q-8: a folder with no .git gets nothing at session start
await tryCheck('Q-8 no .git, no start text', () => {
  const r = path.join(tmp, 'q8');
  fs.mkdirSync(path.join(r, '.project-map'), { recursive: true });
  fs.writeFileSync(path.join(r, MAPF), entry('a', 'b c d'));
  const x = hook(r, 'session-start', { source: 'startup' });
  check('Q-8 no .git, no start text', x.status === 0 && x.raw === '', `${x.raw.length} bytes: ${x.raw.slice(0, 80)}`);
});
// git not found: nothing for Claude, and one line for the person. A folder git does not trust, or a broken .git (06,
// section 53): Claude gets the texts, and setup tells the person why, with no absolute path
const empty = path.join(tmp, 'no-git-here');
fs.mkdirSync(empty);
await tryCheck('Q-8 a repo where git cannot run: git not found', () => {
  const x = hook(base(), 'session-start', { source: 'startup' }, { extra: { PATH: empty } });
  check('Q-8 a repo where git cannot run: git not found', x.status === 0 && x.out === '' && x.msg === 'team-decisions: the project map needs git, and git was not found on PATH.', `${x.msg} | ${x.out.slice(0, 80)}`);
});
for (const [why, extra, says, pre] of [
  // no system or global config, so a runner's safe.directory (CI's macOS and Linux) cannot trust the folder
  ['an untrusted folder', { GIT_TEST_ASSUME_DIFFERENT_OWNER: '1', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: path.join(empty, 'none') }, "git does not trust this folder (another user owns it; see git's safe.directory)"],
  ['a broken .git', {}, 'git could not read this repository', (r) => fs.writeFileSync(path.join(r, '.git', 'HEAD'), 'not a ref')],
]) {
  await tryCheck(`Q-8 a repo where git cannot run: ${why}`, () => {
    const r = base();
    pre?.(r);
    const x = hook(r, 'session-start', { source: 'startup' }, { extra });
    const s = node([HOOK, 'setup'], r, { extra });
    check(`Q-8 a repo where git cannot run: ${why}`, x.status === 0 && x.out !== '' && !x.msg && s.status === 0 && s.stdout.includes(`Git cannot run here: ${says}. So setup changed no file that existed.`), `${x.msg} | ${x.out.slice(0, 80)} | ${s.stdout}${s.stderr}`);
  });
}

// Q-13: below Node 20 (a preload reports 16.20.2) every hook exits 0 without reading its input, and only session start
// says so, so the person reads it once a session, not after every Read
await tryCheck('Q-13 Node below 20', () => {
  const r = base();
  const old = pre("Object.defineProperty(process, 'versions', { value: { ...process.versions, node: '16.20.2' } });");
  const got = ['session-start', 'read', 'bash', 'bash-failure'].map((w) => { const x = node([...old, HOOK, w], r, { input: 'not json' }); return `${w}: ${x.status} ${x.stdout}${x.stderr.split('\n').find((l) => /Error/.test(l)) ?? ''}`; });
  check('Q-13 Node below 20', got[0] === `session-start: 0 ${JSON.stringify({ systemMessage: NEEDS })}` && got.slice(1).every((g) => g.endsWith(': 0 ')), got.join(' | '));
});

// K-5 (L-6): an agent draft waits for review like a rule or skill draft, at session start
await tryCheck('K-5 agent drafts wait', () => {
  const r = repoWith({ [MAPF]: entry('dates', 'Dates show as DD.MM.YYYY across the app.') }, { '.claude/agents/work-status.md.draft': '---\nname: work-status\n---\nx\n' });
  const s = hook(r, 'session-start', { source: 'startup' }, { extra: { CLAUDE_PLUGIN_DATA: path.join(tmp, 'k5-data') } });
  check('K-5 agent drafts wait', /waiting for review: 1 draft\./.test(s.msg ?? ''), s.msg);
});

// the audit's item 2: a proposal review rejected (its "by review:" status line) no longer waits
await tryCheck('Audit 2 a rejected proposal', () => {
  const r = repoWith({ [MAPF]: entry('rejected', 'Buttons use the accent colour.', 'the PM, 2026-11-08', '- proposed: dream 2026-11-19\n- status: expired 2026-11-20 by review: rejected\n') });
  const s = hook(r, 'session-start', { source: 'startup' }, { extra: { CLAUDE_PLUGIN_DATA: path.join(tmp, 'a2-data') } });
  check('Audit 2 a rejected proposal', s.status === 0 && !/waiting/.test(s.msg ?? ''), s.msg);
});

// R8: no hook writes to the repo, whatever it is given
await tryCheck('R8 hooks write nothing', () => {
  const r = base();
  const snap = () => JSON.stringify([spawnSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: r, encoding: 'utf8' }).stdout, ...fs.readdirSync(path.join(r, '.project-map')).map((f) => fs.readFileSync(path.join(r, '.project-map', f), 'utf8'))]);
  const before = snap();
  hook(r, 'session-start', { source: 'startup' });
  check('R8 hooks write nothing', snap() === before, 'the repo changed');
});

fs.rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `${failed} case(s) failed` : 'fix8k-hook ok');
process.exitCode = failed;

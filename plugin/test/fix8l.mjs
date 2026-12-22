// 06, section 8, 8l (the text step): one case per item, run against the plugin folder given (default: this one). Every
// case prints pass or fail; the exit code is the number of failures. Run on 8m's copy it shows which cases that build
// fails. Hooks and scripts run on the Node that runs this file.
//   node fix8l.mjs [plugin folder]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PLUGIN = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const imp = (f) => import(pathToFileURL(path.join(PLUGIN, 'scripts', f)).href);
const M = await imp('map.mjs');
const { FILES } = await imp('setup.mjs');
const NODE = process.execPath;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-fix8l-'));
let failed = 0;
const check = (id, ok, why = '') => { console.log(`${ok ? 'pass' : 'FAIL'}  ${id}${ok ? '' : `: ${why}`}`); if (!ok) failed++; };
const tryCheck = async (id, f) => { try { await f(); } catch (e) { check(id, false, e.message.split('\n')[0]); } };
const text = (f) => { try { return fs.readFileSync(path.join(PLUGIN, f), 'utf8'); } catch { return ''; } };
const flat = (s) => s.replace(/\s+/g, ' ');
const front = (f) => /^---\n([\s\S]*?)\n---\n/.exec(text(f))?.[1] ?? '';
const desc = (f) => /^description: (.*)$/m.exec(front(f))?.[1] ?? '';
const SK = { setup: 'skills/setup/SKILL.md', status: 'skills/status/SKILL.md', review: 'templates/claude/skills/map-review/SKILL.md' };
const README = 'templates/project-map/README.md';
// children run without the session's own plugin variables or entry point; each case sets the entry point it needs
const ostemp = path.join(tmp, 'ostemp');
fs.mkdirSync(ostemp);
// and with their own temp folder, which session start's marker goes to
const clean = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(NoDefaultCurrentDirectoryInExePath|CLAUDE_PLUGIN_DATA|CLAUDE_PLUGIN_ROOT|CLAUDE_CODE_ENTRYPOINT|CLAUDE_PROJECT_DIR)$/i.test(k))), TEMP: ostemp, TMP: ostemp, TMPDIR: ostemp };
let n = 0;
const repoWith = (files) => {
  const r = path.join(tmp, `r${++n}`);
  fs.mkdirSync(r, { recursive: true });
  const g = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a], { cwd: r, encoding: 'utf8' });
  g('init', '-q');
  for (const [f, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); }
  g('add', '-A');
  g('commit', '-qm', 'base');
  return r;
};
console.log(`node ${process.version}; children run on ${spawnSync(NODE, ['-p', 'process.version'], { encoding: 'utf8' }).stdout.trim()}`);

// 1. the flag goes from the four skills and the map-review template; the template's 2.6.0 text (live.1) is listed for
// setup's update (D29)
for (const [k, f] of Object.entries(SK)) await tryCheck(`1 no flag: ${k}`, () => check(`1 no flag: ${k}`, text(f).startsWith('---\n') && !text(f).includes('disable-model-invocation'), front(f)));
await tryCheck("1 the template's old hash for setup", () => {
  const row = FILES.find(([from]) => from === 'claude/skills/map-review/SKILL.md');
  check("1 the template's old hash for setup", (row?.[2] ?? []).includes('6d3e35da1c6033c9'), JSON.stringify(row));
});

// 2. each description says when Claude starts it, with no ": " inside, which a YAML parser refuses in a plain value
const WHEN = {
  setup: "Use, after asking the person, when the layout is missing or a kept file is an earlier release's template.",
  status: 'Use when asked how current the team memory is.',
  review: 'Use when proposals, drafts or due entries wait and the user agrees to review them.',
};
for (const [k, w] of Object.entries(WHEN)) await tryCheck(`2 when Claude starts ${k}`, () => check(`2 when Claude starts ${k}`, desc(SK[k]).endsWith(w) && !desc(SK[k]).includes(': '), desc(SK[k])));

// 3. the due line: in Claude's context when the entry point is not sdk-cli, with the person's line as before; inside
// the cap, so a cut index keeps both its cut and the line
await tryCheck('3 the cap holds with the line', () => {
  const big = `${M.HEADER}\n${Array.from({ length: 400 }, (_, i) => `packages/package-${i}/: README.md`).join('\n')}\n`;
  const cut = M.startText(big);
  check('3 the cap holds with the line', cut.text.length <= M.CAP && cut.text.startsWith(M.leadOf(M.TEXTS)) && cut.listed < 400 && cut.listed > 0
    && cut.text.includes(`(${400 - cut.listed} more directories not listed`), `${cut.text.length} ${cut.listed}`);
});

// 4. the README says each skill's first start by Claude asks once, and how to allow them in advance
await tryCheck('4 permissions in the README', () => check('4 permissions in the README', flat(text(README)).includes('Each asks your permission the first time. To allow them in advance, add rules such as `Skill(second-brain:status)` to `permissions.allow` in `.claude/settings.json`.'), text(README).slice(-400)));

// 5. audit 6: setup's and onboard's grants cover only their own command
await tryCheck("5 setup's and onboard's grants", () => {
  const grant = (f) => /^allowed-tools: (.*)$/m.exec(text(f))?.[1];
  check("5 setup's and onboard's grants", grant(SK.setup) === 'Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/hook.mjs" setup:*)' && grant('commands/onboard.md') === 'Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/hook.mjs" onboard:*)', `${grant(SK.setup)} | ${grant('commands/onboard.md')}`);
});

// 6. audit 2, the text half: reject replaces a committed proposal's proposed line
await tryCheck('6 reject replaces the proposed line', () => check('6 reject replaces the proposed line', flat(text(SK.review)).includes('If it is committed, replace its `proposed` line with `- status: expired <today> by review: rejected`.'), ''));

// 13. R-c: the placement table's agent row;
// the README's 2.5.1 text is listed for setup's update
await tryCheck('13 R-c the placement table', () => {
  const t = flat(text(README));
  const row = FILES.find(([from]) => from === 'project-map/README.md');
  check('13 R-c the placement table', t.includes('| A task that needs its own context, tools or notes | an entry here; offer the user an agent in `.claude/agents/` |')
    && (row?.[2] ?? []).includes('15a4bb133893f00e'), JSON.stringify(row));
});


// 20. Q-15 (8m's hook half): session start tells the person what a dream put back, once, then deletes the note; a
// headless session leaves it
await tryCheck('20 Q-15 undone.txt once', () => {
  const r = repoWith({ 'README.md': '# r\n' });
  const data = path.join(tmp, `data${n}`);
  const note = path.join(M.stateDir(r, data), 'undone.txt');
  fs.mkdirSync(path.dirname(note), { recursive: true });
  fs.writeFileSync(note, 'Undone, because they changed during the dream: CLAUDE.md.\n');
  const start = (entry) => JSON.parse(spawnSync(NODE, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'session-start'], { encoding: 'utf8', input: JSON.stringify({ session_id: 'fix8l', cwd: r, source: 'startup' }), env: { ...clean, CLAUDE_PROJECT_DIR: r, CLAUDE_PLUGIN_DATA: data, BRAIN_DIR: path.join(tmp, 'no-v1'), CLAUDE_CODE_ENTRYPOINT: entry } }).stdout || '{}');
  const sdk = start('sdk-cli');
  const kept = fs.existsSync(note);
  const first = start('cli'), second = start('cli');
  check('20 Q-15 undone.txt once', !String(sdk.systemMessage).includes('Undone') && kept && String(first.systemMessage).includes('Undone, because they changed during the dream: CLAUDE.md.')
    && !fs.existsSync(note) && !String(second.systemMessage).includes('Undone') && !String(first.hookSpecificOutput?.additionalContext).includes('Undone'), JSON.stringify([sdk.systemMessage, kept, first.systemMessage, second.systemMessage]));
});

// 22. the 8k and audit README items: index.ignore, and what [private] means
await tryCheck('22 index.ignore in the README', () => check('22 index.ignore in the README', flat(text(README)).includes("**`index.ignore`** in this folder leaves folders out of the document index: one folder or glob pattern per line, from the repo's root, such as `docs/archive` or `**/fixtures`; `#` starts a comment. This folder is always listed. When git rejects a line, the file is not used that session"), ''));

// R. the two reviews of 8l (2026-11-26), one case per fix
// a repo with a dream due, its data folder, and session start's output for an entry point
const dueWorld = () => {
  const r = repoWith({ '.project-map/decisions.md': '### a\n> Dates show as DD.MM.YYYY.\n', 'README.md': '# r\n' });
  const data = path.join(tmp, `data${n}`);
  const tdir = path.join(tmp, `t${n}`);
  fs.mkdirSync(tdir);
  for (let k = 0; k < 10; k++) fs.writeFileSync(path.join(tdir, `s${k}.jsonl`), '{}\n');
  const start = (entry) => {
    const x = spawnSync(NODE, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'session-start'], { encoding: 'utf8', input: JSON.stringify({ session_id: 'fix8l', cwd: r, source: 'startup', transcript_path: path.join(tdir, 'now.jsonl') }), env: { ...clean, CLAUDE_PROJECT_DIR: r, CLAUDE_PLUGIN_DATA: data, BRAIN_DIR: path.join(tmp, 'no-v1'), CLAUDE_CODE_ENTRYPOINT: entry } });
    const j = JSON.parse(x.stdout || '{}');
    return { ctx: j.hookSpecificOutput?.additionalContext ?? '', msg: j.systemMessage ?? '' };
  };
  return { r, data, start };
};
// R2 (decision-checker 2): every SDK entry point is headless
await tryCheck('R2 no due line for any sdk- entry point', () => {
  const w = dueWorld();
  const got = ['sdk-ts', 'sdk-py', 'sdk-cli', 'cli'].map((e) => { const s = w.start(e); return !/dream (is|would be) due/.test(s.ctx + s.msg); });
  check('R2 no due line for any sdk- entry point', got.every(Boolean), JSON.stringify(got));
});
// R11 (Gemini 11): no due line while a dream holds the lock; the person still hears both
await tryCheck('R11 no due line while a dream runs', () => {
  const w = dueWorld();
  fs.mkdirSync(M.stateDir(w.r, w.data), { recursive: true });
  fs.writeFileSync(path.join(M.stateDir(w.r, w.data), 'dream.lock'), 'x');
  const o = w.start('cli');
  check('R11 no due line while a dream runs', !/dream (is|would be) due/.test(o.ctx + o.msg) && o.msg.includes('second-brain: a 2.7.0 dream stopped before it finished; see the README\'s "From 2.7".'), JSON.stringify(o.msg));
});
// A4: the skills that run commands say to run them with the Bash tool, which their grants cover; map-review's changed
// template is listed for setup's update
await tryCheck('A4 commands through the Bash tool', () => {
  const row = FILES.find(([from]) => from === 'claude/skills/map-review/SKILL.md');
  check('A4 commands through the Bash tool', flat(text(SK.status)).includes('Run any command with the Bash tool, never PowerShell.') && flat(text(SK.review)).includes('Run its commands with the Bash tool, never PowerShell.')
    && (row?.[2] ?? []).includes('7e5d413c03dfa3ea'), JSON.stringify(row));
});

fs.rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `${failed} case(s) failed` : 'fix8l ok');
process.exitCode = failed;

// The skeleton's self-test (06, step 2a): the frozen texts, the surfaces, and each hook run as a process in a
// temporary git repo.   node plugin/test/selftest.mjs
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync as spawnRaw } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { EARLIER, FILES, sum, setup } from '../scripts/setup.mjs';
import { INSTRUCTION, SOURCE, NAME, OFFER, TEXTS, leadOf, safeName, waiting, mapMd, entries, topics, rules } from '../scripts/map.mjs';

const PLUGIN = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOOK = path.join(PLUGIN, 'scripts', 'hook.mjs');
// 06, section 32: no hook leaves a session marker in the system's temporary folder any more
const markers = () => fs.readdirSync(os.tmpdir()).filter((f) => f.startsWith(`project-map-selftest-${process.pid}`));

// 06, section 4, 4a (N5, a macOS hang in 2 of 62 CI runs): every call gets a timeout, and its error names the self-test
// lines that made it. With SELFTEST_TRACE=<file>, each call is logged there first with a synchronous write, so a call
// that never returns is still named (on macOS, Node writes to a pipe asynchronously, and a blocked process loses it)
const LIMIT = Number(process.env.SELFTEST_TIMEOUT_MS) || 120_000;
let calls = 0;
const spawnSync = (cmd, args = [], opts = {}) => {
  const where = new Error().stack.split('\n').slice(2).map((l) => l.match(/selftest\.mjs:(\d+):\d+/)?.[1]).filter(Boolean).slice(0, 3).join('<');
  const what = [cmd, ...args.filter((a) => !a.startsWith('-') && !a.includes('=')).slice(0, 2).map((a) => (path.isAbsolute(a) ? path.basename(a) : a.slice(0, 60)))].join(' ').replace(/[\x00-\x1f]/g, '?');
  calls++;
  if (process.env.SELFTEST_TRACE) fs.appendFileSync(process.env.SELFTEST_TRACE, `${where} ${what} in=${opts.input == null ? 0 : Buffer.byteLength(opts.input)}\n`);
  const r = spawnRaw(cmd, args, { timeout: LIMIT, killSignal: 'SIGKILL', ...opts });
  if (r.error?.code === 'ETIMEDOUT') throw new Error(`selftest.mjs:${where}: ${what} timed out after ${opts.timeout ?? LIMIT} ms`);
  return r;
};

// the texts, as the ledger fixed them (06, 2s: INSTRUCTION 8aa72396af72 at 904 bytes until 2.1.0, kept line for line;
// 06, section 4, 4i: 392c26c2a5e9 at 1,765 bytes until the document clause was narrowed)
const textsOf = (v) => { const [intro, rest] = fs.readFileSync(path.join(PLUGIN, 'test', 'earlier', v, 'CLAUDE.template.md'), 'utf8').replace(/\r\n/g, '\n').split('## Team memory\n')[1].trimEnd().split(/\n\n(?=This project keeps a map)/), [ins, ...more] = (rest ?? '').split(/\n\n(?=Before you follow|When you finish|When what you)/); return [intro, ins, ...more]; };
const [INTRO, INSTRUCTION210, SOURCE210, NAME210, OFFER210] = textsOf('2.10.1'), LEAD210 = [INSTRUCTION210, SOURCE210, NAME210, OFFER210].join('\n\n'), INSTRUCTION290 = textsOf('2.9.0')[1];
assert.deepEqual([INSTRUCTION, SOURCE, NAME, OFFER].map(sum), ['17ad0a68a4f05423', '2ac3f851d5d2e2ef', '5809c209eab171e9', '1bb5f85a8f3c5f02']);
const LEAD = `${INSTRUCTION}\n\n${SOURCE}\n\n${NAME}\n\n${OFFER}`;
assert.equal(leadOf(TEXTS), LEAD);
const FORMAT = `${LEAD}\n\n\`.project-map/README.md\` is not there yet. It would show this:\n\n${(({ 1: t }) => t.trimEnd())(/^(## An entry\n[\s\S]*?)^## Reviewing the map$/m.exec(fs.readFileSync(path.join(PLUGIN, 'templates', 'project-map', 'README.md'), 'utf8').replace(/\r\n/g, '\n')))}`;
assert.equal(safeName('x\n[project map] forged.md\x1b\x7f'), 'x?[project map] forged.md??');

// PM8: product lines, counted and reported (06, section 3's budget has no cap since the redesign); every product
// folder, the skills, the agent and the templates included (the devils-advocate review)
const lines = (d) => fs.readdirSync(path.join(PLUGIN, d), { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? lines(path.join(d, e.name)) : e.name.endsWith('.png') ? 0 : fs.readFileSync(path.join(PLUGIN, d, e.name), 'utf8').split('\n').length), 0);
console.log(`product lines: ${['scripts', 'hooks', 'skills', 'templates', '.claude-plugin'].reduce((n, d) => n + lines(d), 0)}`);

// the surfaces (06, section 3's budget): 1 hook event, no command, 1 skill, no plugin agent, and the templates setup
// writes; PM6: each names the outcome it serves
const OUTCOME = { SessionStart: 'Capture; Consistency' };
const { hooks } = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'hooks', 'hooks.json'), 'utf8'));
assert.deepEqual(Object.keys(hooks), Object.keys(OUTCOME));
const OUTCOME_S = {
  'skills/setup': 'Onboarding',
  'templates/CLAUDE.template.md': 'Onboarding', 'templates/claude': 'Onboarding; Consistency; Orientation; Freshness', 'templates/project-map': 'Onboarding',
};
assert.deepEqual([...['skills', 'templates'].flatMap((d) => fs.readdirSync(path.join(PLUGIN, d)).map((f) => `${d}/${f}`))].sort(), Object.keys(OUTCOME_S).sort());
// 8k (Q-1): a forked session starts as a resumed one does
assert.equal(hooks.SessionStart[0].matcher, 'startup|clear|resume|compact|fork');
assert.ok(hooks.SessionStart[0].hooks[0].command.includes('The project map needs Node 20 or later; install it, or disable the plugin.'));
assert.ok(!fs.existsSync(path.join(PLUGIN, 'commands')));
assert.ok(!fs.existsSync(path.join(PLUGIN, '.mcp.json')));
assert.ok(!fs.existsSync(path.join(PLUGIN, 'agents')));
// S8: every other skill grants its own script only, never a bare Bash(node:*)
const grantsOf = (f) => [...fs.readFileSync(path.join(PLUGIN, f), 'utf8').matchAll(/^allowed-tools: (.*)$/gm)].map((m) => m[1]);
// 8l (audit 6): setup's grant covers only its own command of hook.mjs
assert.deepEqual(grantsOf('skills/setup/SKILL.md'), ['Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/hook.mjs" setup:*)']);
// 06, section 3: the skills; 8l (the user's word): Claude may start each, so none carries disable-model-invocation
assert.deepEqual(fs.readdirSync(path.join(PLUGIN, 'skills')), ['setup']);
for (const s of fs.readdirSync(path.join(PLUGIN, 'skills'))) assert.doesNotMatch(fs.readFileSync(path.join(PLUGIN, 'skills', s, 'SKILL.md'), 'utf8'), /disable-model-invocation/, s);

// D18: no model and no network, and hooks spawn only git. A tripwire over the product scripts' source, not a proof:
// imports in either quote style (side-effect ones too) from these modules only; from child_process only spawnSync,
// always on git; and no code loaded or built at run time
for (const f of ['hook.mjs', 'map.mjs', 'setup.mjs']) {
  const src = fs.readFileSync(path.join(PLUGIN, 'scripts', f), 'utf8');
  const imports = [...src.matchAll(/^\s*import\b[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
  assert.equal(imports.length, (src.match(/^\s*import\b/gm) ?? []).length, `${f}: every import has a module path`);
  for (const m of imports) assert.ok(['node:crypto', 'node:fs', 'node:os', 'node:path', 'node:child_process', 'node:readline', './map.mjs', './setup.mjs'].includes(m), `${f} imports ${m}`);
  for (const [, names] of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]node:child_process['"]/g)) assert.deepEqual(names.split(',').map((n) => n.trim()), ['spawnSync'], `${f}: only spawnSync`);
  // a bare call, so a RegExp's .exec() is not one
  assert.ok(!/(?<![.\w$])(exec|execSync|execFile|execFileSync|fork|spawn)\s*\(/.test(src), `${f} starts processes only with spawnSync`);
  // 8k (H7): or git by the full path map.mjs's resolver finds
  assert.equal((src.match(/\bspawnSync\(/g) ?? []).length, (src.match(/\bspawnSync\((?:'git'|exe\('git'\))/g) ?? []).length, `${f} spawns only git`);
  assert.ok(!/\b(fetch|eval|require|import|Function)\s*\(|process\.binding|globalThis\[/.test(src), `${f} loads or builds no code at run time`);
}
// the measured product (06, 2g): what installs hashes to what the release checks ran; A1 last ran on 3c46826f115b
// (06, 2h). A product change fails here until this value moves with a new epoch and its checks.
const files = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.name !== 'test') (e.isDirectory() ? walk : (p) => files.push(p))(path.join(d, e.name)); };
walk(PLUGIN);
// 06, section 11, G-4 (scripts too, since Claude reads what they print): nothing Claude reads from the plugin points into this repo's own docs or research notes, which
// other repos lack (the map's plugin-is-self-contained)
for (const p of files) {
  const rel = path.relative(PLUGIN, p).split(path.sep).join('/');
  if (/^(skills|agents|commands|templates|hooks|scripts)\//.test(rel)) assert.doesNotMatch(fs.readFileSync(p, 'utf8'), /docs\/(?:v2|agents)\/|research\/\d{4}-\d\d-\d\d-/, rel);
  assert.doesNotMatch(fs.readFileSync(p, 'utf8'), /tailor|\btrial|evals\b|onboard|codebase-guide|memory-curator/i, rel);
  assert.doesNotMatch(fs.readFileSync(p, 'utf8'), /index\.ignore|document index|by directory|UserPromptSubmit|PostToolUse|unreviewed, not yet committed|labelled unreviewed|second-brain:status|status\.mjs/i, rel);
  if (!rel.startsWith('test/')) assert.doesNotMatch(fs.readFileSync(p, 'utf8'), /map-review|- when: \[|when line/i, rel);
  if (/^(skills|agents|commands|templates|hooks|scripts)\//.test(rel)) assert.doesNotMatch(fs.readFileSync(p, 'utf8'), /buddy-statusline|sb-extract-drain|BRAIN_DIR|coming-from-v1/i, rel);
}
{
  const json = (f) => JSON.parse(fs.readFileSync(path.join(PLUGIN, f), 'utf8'));
  const mine = json('.claude-plugin/plugin.json'), market = json('../.claude-plugin/marketplace.json'), [entry] = market.plugins;
  assert.deepEqual([entry.name, entry.description, entry.version, market.renames], [mine.name, mine.description, undefined, { 'second-brain': mine.name }], 'marketplace.json and plugin.json differ');
  for (const p of files) assert.doesNotMatch(fs.readFileSync(p, 'utf8'), /second-brain/, p);
}
const product = crypto.createHash('sha256');
for (const f of files.map((p) => path.relative(PLUGIN, p).split(path.sep).join('/')).sort()) product.update(f).update(fs.readFileSync(path.join(PLUGIN, f), 'utf8').replace(/\r\n/g, '\n'));
assert.deepEqual(files.map((p) => path.relative(PLUGIN, p).split(path.sep).join('/')).filter((f) => f.startsWith('templates/')).sort(), FILES.map(([from]) => `templates/${from}`).sort(), 'a template that setup does not use');
// 06, section 3, S2: map.mjs exports entries, and adds gitDir and repoKey, with every hook's
// output byte-identical to 2.2.0 (ee8625f06842, probes/V2-D30-entries/diff.mjs). From S4 on, session start carries
// capture instruction v3 (1,765 B), so a 2.2.0 repo's session start differs from 2.2.0's
// 06, section 4: 4a, the hook reads its input with a readSync loop (N5, 4a869e6030aa); 4b, setup completes the files
// that exist (D29 reopened, N7); 4j, setup's and status's reports gain N9 to N12; 4i, the document clause; 4k, the audit's fixes; 2.4.0's version (60455a805197); 5a, P1 and P2 (38602db7055f); 5b, N13 (9ebb998c0293); 5c, #7 and D33 (M) (c3e75c22b0ea); 2.5.0's version (44a8c3454df2); section 6, setup updates untouched copies of earlier templates, and 2.5.1's version. 2.3.0 was 3650f785f984
// 06, section 9: 2.6.1, the audit's fixes AU-1 to AU-20 (2.6.0 was 2bb76b13653a); section 10: 2.6.2 (eba16349aafa);
// section 11: 2.7.0, the dream drafts by tailor's guidelines; section 13: v1's support dropped (V-1, V-2) (05751ed75c02); section 14: P-1, AGENTS.md
assert.equal(product.digest('hex').slice(0, 12), '3964ddba76e8', 'the product changed: record its hash with a new epoch (06)');

// a repo: tracked documents in two directories, a non-document, an untracked document, a committed map entry
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-selftest-'));
const repo = path.join(tmp, 'repo');
const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); fs.writeFileSync(path.join(repo, f), s); };
const git = (...a) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a], { cwd: repo, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); };
const entry = (area, q, d) => `### ${area}\n> ${q}\n\n- source: the lead developer, ${d}\n- when: ["components"]\n`;
fs.mkdirSync(repo);
git('init', '-q');
put('README.md', '# r\n');
put('docs/style.md', 'x\n');
put('docs/Guide.RST', 'x\n');
put('src/a.ts', 'x\n');
put(`.project-map/captured.md`, entry('components', 'Each component keeps its files in its own folder.', '2026-10-20'));
git('add', '-A');
git('commit', '-q', '-m', 'init');
put('notes.txt', 'untracked, not listed\n');
put('.project-map/captured.md', `${entry('components', 'Each component keeps its files in its own folder.', '2026-10-20')}\n${entry('avatars', 'Avatars load locally, never from the CDN.', '2026-10-24')}`);
put('.project-map/new.md', entry('x', 'y', '2026-10-25'));

// each hook as a process, as Claude Code runs it
const hook = (which, input, dir = repo) => {
  const r = spawnSync('node', [HOOK, which], { input: JSON.stringify({ cwd: dir, ...input }), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir, BRAIN_DIR: path.join(tmp, 'no-v1') } });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput.additionalContext : '';
};
const sid = `selftest-${process.pid}`;
// 06, section 32: session start lists no document, whatever the repo holds; section 84: it sends the decisions
const HELD = `${FORMAT}\n\n${rules(repo, 9500 - FORMAT.length)}`;
assert.match(HELD, /\n- Avatars load locally, never from the CDN\.\n/);
for (const source of ['startup', 'clear', 'resume', 'compact', 'fork']) assert.equal(hook('session-start', { session_id: sid, source }), HELD, source);
for (const which of ['read', 'bash', 'bash-failure']) assert.equal(hook(which, { tool_input: { file_path: path.join(repo, '.project-map', 'new.md'), command: 'cat .project-map/new.md' } }), '', which);
// the release review's fixes (06, 2g attempt 3; D18 reopened 2026-10-27)
// I1: a session started in a subdirectory takes the git toplevel as its root
const docs = path.join(repo, 'docs');
assert.equal(hook('session-start', { session_id: `${sid}-sub` }, docs), HELD);
// I9: a missing TEMP costs nothing
{
  const gone = path.join(tmp, 'no-such-temp');
  const r = spawnSync('node', [HOOK, 'session-start'], { input: JSON.stringify({ cwd: repo, session_id: `${sid}-t` }), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: repo, TEMP: gone, TMP: gone, TMPDIR: gone } });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.additionalContext, HELD);
}
{
  const proposal = (h) => `${entry(h, 'A rule.', '2026-10-27')}- proposed: dream 2026-10-27\n`, text = `${proposal('first')}\n${proposal('second')}`;
  assert.equal(waiting(repo), '');
  for (const b of [`\ufeff${text}`, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')])]) {
    put('.project-map/bom.md', b);
    assert.match(waiting(repo), /waiting for review: 2 proposed entries\./);
  }
  fs.rmSync(path.join(repo, '.project-map', 'bom.md'));
}

// SessionStart's command through bash, as hooks.json gives it: the full output with Node, the one line without it
const noNode = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^path$/i.test(k))),
  PATH: process.env.PATH.split(path.delimiter).filter((d) => !['node', 'node.exe'].some((n) => fs.existsSync(path.join(d, n)))).join(path.delimiter) };
const shell = (env) => {
  const r = spawnSync('bash', ['-c', hooks.SessionStart[0].hooks[0].command], { input: JSON.stringify({ cwd: repo, session_id: `${sid}-sh` }), encoding: 'utf8', env: { ...env, CLAUDE_PLUGIN_ROOT: PLUGIN, CLAUDE_PROJECT_DIR: repo } });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};
assert.equal(shell(process.env).hookSpecificOutput.additionalContext, HELD);
assert.deepEqual(shell(noNode), { systemMessage: 'The project map needs Node 20 or later; install it, or disable the plugin.' });

// outside git: no start text
const loose = path.join(tmp, 'loose');
fs.mkdirSync(path.join(loose, '.project-map'), { recursive: true });
fs.writeFileSync(path.join(loose, '.project-map', 'captured.md'), entry('a', 'b', '2026-10-25'));
// 8k (Q-8): a folder outside git holds no map to keep, so session start gives Claude nothing there
assert.equal(hook('session-start', { session_id: `${sid}-loose` }, loose), '');

// a repo with no documents and no commit
const bare = path.join(tmp, 'bare');
fs.mkdirSync(bare);
spawnSync('git', ['init', '-q'], { cwd: bare });
assert.equal(hook('session-start', { session_id: `${sid}-bare` }, bare), FORMAT);
assert.ok(FORMAT.includes('description: <what it covers') && FORMAT.includes('- status: <kind> <date>') && Buffer.byteLength(FORMAT) < 2048);
fs.mkdirSync(path.join(bare, '.project-map'));
fs.writeFileSync(path.join(bare, '.project-map', 'README.md'), '# Ours\n');
const NONE = '`.project-map/` holds no decision yet, so do not look there before a change. Read its README only to record or review decisions.';
assert.equal(hook('session-start', { session_id: `${sid}-bare2` }, bare), `${LEAD}\n\n${NONE}`);
{
  const ins = path.join(tmp, 'instr');
  fs.mkdirSync(path.join(ins, '.claude'), { recursive: true });
  spawnSync('git', ['init', '-q'], { cwd: ins });
  const at = (f, t) => fs.writeFileSync(path.join(ins, f), t);
  const rest = `${SOURCE}\n\n${NAME}\n\n${OFFER}`;
  assert.equal(hook('session-start', { session_id: `${sid}-i0` }, ins), FORMAT);
  at('CLAUDE.md', `# Mine\n\n${INSTRUCTION}\n`);
  assert.equal(hook('session-start', { session_id: `${sid}-i1` }, ins), rest);
  at('CLAUDE.md', `# Mine\r\n\r\n${INSTRUCTION.replace(/\n/g, '\r\n').replace(' ', ' \t ')}\r\n`);
  assert.equal(hook('session-start', { session_id: `${sid}-i2` }, ins), rest);
  at('CLAUDE.md', `# Mine\n\n${INSTRUCTION.replace('or a document', 'or a paper')}\n`);
  assert.equal(hook('session-start', { session_id: `${sid}-i3` }, ins), rest);
  at('CLAUDE.md', `# Mine\n\n${INSTRUCTION.replace('are kept in', 'stay in')}\n`);
  assert.equal(hook('session-start', { session_id: `${sid}-i3b` }, ins), FORMAT);
  at('CLAUDE.md', `# Mine\n\n${INSTRUCTION290}\n`);
  assert.equal(hook('session-start', { session_id: `${sid}-i290` }, ins), rest);
  fs.rmSync(path.join(ins, 'CLAUDE.md'));
  at('.claude/CLAUDE.md', `${INSTRUCTION}\n`);
  assert.equal(hook('session-start', { session_id: `${sid}-i4` }, ins), rest);
  // 06, section 29: each text is sent only where neither file holds it, and nothing is sent when both together hold all
  TEXTS.forEach(([name, text], i) => {
    at('.claude/CLAUDE.md', `${leadOf(TEXTS.filter((x) => x[1] !== text))}\n`);
    assert.equal(hook('session-start', { session_id: `${sid}-m${i}` }, ins), i ? text : FORMAT.replace(LEAD, text), name);
  });
  for (const v of ['2.10.1', '2.9.0', '2.8.1', '2.7.0']) {
    at('.claude/CLAUDE.md', `${textsOf(v).join('\n\n')}\n`);
    assert.equal(hook('session-start', { session_id: `${sid}-v${v}` }, ins), { '2.10.1': '', '2.9.0': OFFER, '2.8.1': rest, '2.7.0': FORMAT }[v], v);
  }
  at('.claude/CLAUDE.md', `${INSTRUCTION}\n\n${NAME}\n`);
  at('CLAUDE.md', `${SOURCE}\n\n${OFFER}\n`);
  assert.equal(hook('session-start', { session_id: `${sid}-all` }, ins), '');
  const trace = path.join(tmp, 'git-trace.txt');
  at('CLAUDE.md', `${SOURCE}\n`);
  const traced = spawnSync('node', [HOOK, 'session-start'], { input: JSON.stringify({ cwd: ins, session_id: `${sid}-git`, source: 'startup' }), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: ins, GIT_TRACE: trace } });
  assert.equal(traced.status, 0, traced.stderr);
  assert.equal(JSON.parse(traced.stdout).hookSpecificOutput.additionalContext, OFFER);
  assert.ok(!fs.existsSync(trace), 'session start ran git');
  at('CLAUDE.md', `${leadOf(TEXTS)}\n${' '.repeat(4 << 20)}`);
  fs.rmSync(path.join(ins, '.claude', 'CLAUDE.md'));
  assert.equal(hook('session-start', { session_id: `${sid}-big` }, ins), FORMAT);
  fs.rmSync(path.join(ins, 'CLAUDE.md'));
  const outside = path.join(tmp, 'outside');
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside, 'CLAUDE.md'), `${leadOf(TEXTS)}\n`);
  fs.rmSync(path.join(ins, '.claude'), { recursive: true });
  fs.symlinkSync(outside, path.join(ins, '.claude'), 'junction');
  assert.equal(hook('session-start', { session_id: `${sid}-out` }, ins), FORMAT);
}
// 06, section 3, S5 (D29): setup on five repo shapes. Every file that existed keeps its sha256; every missing template
// is created; a second run creates nothing and changes nothing
{
  const TEMPLATES = ['CLAUDE.md', '.claude/skills/check-decisions/SKILL.md', '.claude/agents/decision-checker.md',
    '.project-map/README.md'];
  const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  const snapshot = (r) => { const m = new Map(); const w = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === '.git') continue; const p = path.join(d, e.name); if (e.isDirectory()) w(p); else m.set(path.relative(r, p).split(path.sep).join('/'), sha(p)); } }; w(r); return m; };
  // an empty config folder: the user's own settings could turn auto memory off and change the report
  const setupRun = (r) => { const x = spawnSync('node', [HOOK, 'setup'], { cwd: r, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: r, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '', CLAUDE_CONFIG_DIR: path.join(tmp, 'setup-config') } }); assert.equal(x.status, 0, x.stderr); return x.stdout; };
  // 06, section 4, 4b: what setup appends to a committed, unchanged instruction file; and HEAD, the index and the
  // commit count, which setup never changes
  const TPL = fs.readFileSync(path.join(PLUGIN, 'templates', 'CLAUDE.template.md'), 'utf8').replace(/\r\n/g, '\n');
  const SECTION = `## Team memory${TPL.split('## Team memory')[1].trimEnd()}`;
  // the index file's bytes too, not only its entries: a status refresh would rewrite it (decision-checker, 4b)
  const gitState = (r) => [...['rev-parse HEAD', 'ls-files -s', 'rev-list --count HEAD'].map((c) => spawnSync('git', c.split(' '), { cwd: r, encoding: 'utf8' }).stdout), fs.existsSync(path.join(r, '.git', 'index')) ? sha(path.join(r, '.git', 'index')) : ''].join('|');
  const shapes = {
    empty: () => {},
    claudeMd: (r) => fs.writeFileSync(path.join(r, 'CLAUDE.md'), '# Mine\n\nRun npm test.\n'),
    ownClaude: (r) => { fs.mkdirSync(path.join(r, '.claude', 'agents'), { recursive: true }); fs.writeFileSync(path.join(r, '.claude', 'agents', 'decision-checker.md'), '---\nname: decision-checker\n---\nmine\n'); fs.writeFileSync(path.join(r, '.claude', 'settings.json'), '{}\n'); },
    dirty: (r) => { fs.writeFileSync(path.join(r, 'CLAUDE.md'), '# Mine\n'); fs.writeFileSync(path.join(r, '.gitattributes'), '* text=auto\n'); fs.writeFileSync(path.join(r, 'wip.txt'), 'uncommitted\n'); },
  };
  for (const [name, shape] of Object.entries(shapes)) {
    const r = path.join(tmp, `setup-${name}`);
    fs.mkdirSync(r);
    const g = (...a) => { const x = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a], { cwd: r, encoding: 'utf8' }); assert.equal(x.status, 0, x.stderr); };
    g('init', '-q');
    fs.writeFileSync(path.join(r, 'README.md'), '# r\n');
    shape(r);
    if (name !== 'dirty') { g('add', '-A'); g('commit', '-q', '-m', 'base'); } else { g('add', 'README.md'); g('commit', '-q', '-m', 'base'); }
    const before = snapshot(r);
    const state = gitState(r);
    const out = setupRun(r);
    const after = snapshot(r);
    // 06, section 4, 4b: a committed, unchanged CLAUDE.md gains the section; every other file that existed is unchanged
    for (const [p, h] of before) if (!(name === 'claudeMd' && p === 'CLAUDE.md')) assert.equal(after.get(p), h, `${name}: ${p} changed`);
    if (name === 'claudeMd') assert.equal(fs.readFileSync(path.join(r, 'CLAUDE.md'), 'utf8'), `# Mine\n\nRun npm test.\n\n${SECTION}\n`);
    for (const t of TEMPLATES) assert.ok(after.has(t), `${name}: ${t} missing`);
    assert.equal(after.size, new Set([...before.keys(), ...TEMPLATES]).size, `${name}: an unexpected file`);
    // a second run creates nothing and changes nothing
    const out2 = setupRun(r);
    assert.deepEqual(snapshot(r), after, `${name}: the second run changed something`);
    assert.match(out2, /^Created \(0\): nothing$/m, out2);
    assert.equal(gitState(r), state, `${name}: setup changed HEAD or the index`);
    if (name === 'claudeMd') assert.ok(out.includes('Added to files that existed (1): CLAUDE.md (the team-memory section)') && !out.includes('For you'), out);
    if (name === 'dirty') assert.ok(out.includes('For you: CLAUDE.md has no team-memory section'), out);
    if (name === 'dirty') assert.ok(!out.includes('.gitattributes'), out);
    if (name === 'empty') assert.ok(!out.includes('For you'), out);
    // 06, section 4, 4j: N9 the branch and the work already there, N10 the kept files that differ, N11 the agents' notes
    const branch = spawnSync('git', ['branch', '--show-current'], { cwd: r, encoding: 'utf8' }).stdout.trim();
    assert.ok(out.includes(`\nWritten on branch ${branch}.`), out);
    if (name === 'empty') assert.ok(!out.includes('already held') && out.includes('notes in .claude/agent-memory/'), out);
    if (name === 'dirty') assert.ok(out.includes('The tree already held 3 uncommitted changes before setup ran'), out);
    if (name === 'ownClaude') assert.match(out, /^Differ from this version's templates, changed in this repo \(1\): \.claude\/agents\/decision-checker\.md \([^)]*templates.claude.agents.decision-checker\.md\)$/m, out);
    // the user's own CLAUDE.md and .gitattributes differ from the templates, and are never listed; nor is a file setup
    // created, on its second run
    else assert.ok(!(out + out2).includes('Differ from'), out + out2);
    if (name === 'ownClaude') assert.match(out, /^Diff of \.claude\/agents\/decision-checker\.md against this version's template [^\n]*\n@@[^\n]*\n[\s\S]*^-mine$/m, out);
    // 06, section 6: a run that wrote nothing asks for no review
    assert.match(out2, /\nRan on branch [^\n]*\nNothing was written\.\n?$/, out2);
    assert.match(out, /\nNothing is committed: review the new files in the diff, and commit them\.\n?$/, out);
    // the review of 4j: a second run writes nothing, so it has no files to keep apart from the first run's
    assert.ok(!out2.includes('already held'), out2);
  }
  // 06, section 4, 4b (D29 reopened, N7): setup appends its section or line only to a file git shows committed and
  // unchanged; any other file stays byte for byte, and its text goes to the user. pre runs before the base commit,
  // post after it; want maps each changed file to its whole new text; every other file that existed is unchanged
  const w = (r, f, t) => { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); };
  const youClaude = (f) => `For you: ${f} has no team-memory section`;
  // 06, section 6: the templates earlier releases shipped (test/earlier/<version>/), and this version's
  const OLD = FILES.filter((row) => row[2]);
  const RULE = OLD.find(([, to]) => to === '.project-map/README.md');
  const old = (v, from) => fs.readFileSync(path.join(PLUGIN, 'test', 'earlier', v, from), 'utf8');
  const now = (from) => fs.readFileSync(path.join(PLUGIN, 'templates', from), 'utf8');
  // each earlier text's hash is listed for its file, and nothing else is; each template setup may replace is pinned, so
  // a changed template fails here until its old hash is listed in setup.mjs and its old text kept under test/earlier/
  // each file's earlier versions are the folders under test/earlier/ that hold it, oldest first
  const versions = (from) => fs.readdirSync(path.join(PLUGIN, 'test', 'earlier')).filter((v) => fs.existsSync(path.join(PLUGIN, 'test', 'earlier', v, from))).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const since = (v) => OLD.filter(([from]) => versions(from).includes(v));
  assert.deepEqual(OLD.map(([from, , earlier]) => [from, earlier]), OLD.map(([from]) => [from, versions(from).map((v) => sum(old(v, from)))]));
  assert.deepEqual(Object.fromEntries(FILES.filter(([, to]) => to.startsWith('.claude/') || to === '.project-map/README.md').map(([from]) => [from, sum(now(from))])), {
    'claude/skills/check-decisions/SKILL.md': '060a7838bc8298c3', 'claude/agents/decision-checker.md': 'c2cdcc9a08bf9777',
    'project-map/README.md': '834b39471e55c416',
  }, 'a template changed: list its old hash in setup.mjs (FILES), keep its old text under test/earlier/, then pin the new hash here');
  const CLOSE = TPL.split(`${LEAD}\n\n`)[1], BASE = `${TPL.split('## Team memory')[0]}## Team memory\n${INTRO}\n`, SHORTER = "Earlier versions' team-memory texts, unchanged, replaced by this version's: ";
  assert.equal(TPL, `${TPL.split('## Team memory')[0]}## Team memory\n${LEAD}\n\n${CLOSE}`);
  const tpl = (v) => old(v, 'CLAUDE.template.md').replace(/\r\n/g, '\n'), ALL = 'the capture instruction, the source check, the naming line, the offer line';
  for (const v of ['2.7.0', '2.8.1', '2.9.0', '2.10.1']) assert.deepEqual(textsOf(v).filter(Boolean).map((t, k) => EARLIER[k].slice(2).some(([size, hash]) => size === t.length && hash === sum(t)) && EARLIER[k].slice(0, 2).every((p) => t.replace(/\s+/g, ' ').includes(p))), textsOf(v).filter(Boolean).map(() => true), v);
  const cases = [
    // 06, section 61: the texts of an earlier release, unchanged, give way to this version's, and every other line stays
    ...['2.7.0', '2.8.1', '2.9.0', '2.10.1', '2.12.0'].flatMap((v) => [
      { name: `claude${v}`, pre: (r) => w(r, 'CLAUDE.md', tpl(v)), want: { 'CLAUDE.md': TPL }, says: `${SHORTER}CLAUDE.md`, not: 'For you' },
      { name: `claude${v}Crlf`, pre: (r) => w(r, 'CLAUDE.md', tpl(v).replace(/\n/g, '\r\n')), want: { 'CLAUDE.md': TPL.replace(/\n/g, '\r\n') }, says: `${SHORTER}CLAUDE.md` },
      { name: `claude${v}Around`, pre: (r) => w(r, '.claude/CLAUDE.md', `# Mine\n\nRun it.\n\n${tpl(v).split('commands.\n').at(-1)}\nOurs too.\n\n## Last\nx\n`), want: { '.claude/CLAUDE.md': `# Mine\n\nRun it.\n\n${TPL.split('commands.\n').at(-1)}\nOurs too.\n\n## Last\nx\n` }, absent: ['CLAUDE.md'], says: `${SHORTER}.claude/CLAUDE.md` },
    ]),
    { name: 'oldBetween', pre: (r) => w(r, 'CLAUDE.md', `${BASE}\nOurs.\n\n## More\n${LEAD210}\n\n## Last\nx\n`), want: { 'CLAUDE.md': `${BASE.replace(INTRO, `${LEAD}\n\n${CLOSE.trimEnd()}`)}\nOurs.\n\n## More\n\n## Last\nx\n` }, says: `${SHORTER}CLAUDE.md` },
    { name: 'oldOwnHeading', pre: (r) => w(r, 'CLAUDE.md', `# Mine\n\n## Team memory\nOurs.\n\n${LEAD210}\n`), want: { 'CLAUDE.md': `# Mine\n\n## Team memory\nOurs.\n\n${LEAD}\n` }, says: `${SHORTER}CLAUDE.md` },
    { name: 'oldNoHeading', pre: (r) => w(r, 'CLAUDE.md', `# Mine\n\n${INSTRUCTION210}\n\n${NAME210}\n`), want: { 'CLAUDE.md': `# Mine\n\n${SECTION}\n` }, says: `${SHORTER}CLAUDE.md` },
    ...TEXTS.map(([n], k) => ({ name: `oldEdited${k}`, pre: (r) => w(r, 'CLAUDE.md', tpl('2.10.1').replace(textsOf('2.10.1')[k + 1], (t) => t.replace(/a map of its knowledge in the folder .project-map.\. When|follow the source|or a source|unasked/, '$& ours'))), want: {}, says: `so kept and not added again (4): ${ALL}.`, not: 'replaced by' })),
    { name: 'oldIntroEdited', pre: (r) => w(r, 'CLAUDE.md', tpl('2.10.1').replace('the breaks that recur.', 'the breaks that recur. Ours.').replace('one topic file per area', 'a file per area')), want: {}, says: `so kept and not added again (4): ${ALL}.`, not: 'replaced by' },
    { name: 'oldClaudeUnstaged', pre: (r) => w(r, 'CLAUDE.md', tpl('2.10.1')), post: (r) => fs.appendFileSync(path.join(r, 'CLAUDE.md'), 'mine\n'), want: {}, says: "Earlier versions' team-memory texts not replaced, since git does not show the file committed and unchanged or it cannot be written: CLAUDE.md. Once it is, run setup again.", not: 'For you' },
    { name: 'old212Unstaged', pre: (r) => w(r, 'CLAUDE.md', tpl('2.12.0')), post: (r) => fs.appendFileSync(path.join(r, 'CLAUDE.md'), 'mine\n'), want: {}, says: 'it cannot be written: CLAUDE.md. Once it is, run setup again.', not: 'For you' },
    { name: 'old212BesideEdited', pre: (r) => w(r, 'CLAUDE.md', tpl('2.12.0').replace('one topic file per area', 'a file per area')), want: { 'CLAUDE.md': TPL.replace('one topic file per area', 'a file per area') }, says: 'so kept and not added again (1): the capture instruction.' },
    { name: 'oldClaudeBaseUnstaged', pre: (r) => w(r, 'CLAUDE.md', tpl('2.7.0')), post: (r) => fs.appendFileSync(path.join(r, 'CLAUDE.md'), 'mine\n'), want: {}, says: "Earlier versions' team-memory texts not replaced, since git does not show the file committed and unchanged or it cannot be written: CLAUDE.md. Once it is, run setup again.", not: 'For you' },
    { name: 'oldClaudeReadonly', pre: (r) => w(r, 'CLAUDE.md', tpl('2.10.1')), post: (r) => fs.chmodSync(path.join(r, 'CLAUDE.md'), 0o444), want: {}, says: "Earlier versions' team-memory texts not replaced, since git does not show the file committed and unchanged or it cannot be written: CLAUDE.md. Once it is, run setup again." },
    { name: 'oldSecondReadonly', pre: (r) => { w(r, 'CLAUDE.md', tpl('2.12.0')); w(r, '.claude/CLAUDE.md', tpl('2.12.0')); }, post: (r) => fs.chmodSync(path.join(r, '.claude', 'CLAUDE.md'), 0o444), want: { 'CLAUDE.md': TPL }, says: [`${SHORTER}CLAUDE.md\n`, 'it cannot be written: .claude/CLAUDE.md. Once it is, run setup again.'] },
    ...[[false, true], [true, false]].map(([project, local]) => ({ name: `autoMemory-${local}`, pre: (r) => { w(r, '.claude/settings.json', `{"autoMemoryEnabled":${project}}`); w(r, '.claude/settings.local.json', `{"autoMemoryEnabled":${local}}`); }, want: {}, [local ? 'not' : 'says']: 'auto memory is off here' })),
    { name: 'oldInBoth', pre: (r) => { w(r, 'CLAUDE.md', tpl('2.10.1')); w(r, '.claude/CLAUDE.md', `${LEAD210}\n`); }, want: {}, not: 'replaced by' },
    { name: 'oldLatin1', pre: (r) => w(r, 'CLAUDE.md', Buffer.from(`# Caf\u00e9\n\n${tpl('2.10.1')}`, 'latin1')), want: { 'CLAUDE.md': Buffer.from(`# Caf\u00e9\n\n${TPL}`, 'latin1').toString('utf8') }, says: `${SHORTER}CLAUDE.md` },
    { name: 'oldUtf8', pre: (r) => w(r, 'CLAUDE.md', `\ufeff# Caf\u00e9 \u20ac\n\n${tpl('2.10.1')}`), want: { 'CLAUDE.md': `\ufeff# Caf\u00e9 \u20ac\n\n${TPL}` }, says: `${SHORTER}CLAUDE.md` },
    { name: 'oldMixedEnds', pre: (r) => w(r, 'CLAUDE.md', `# Mine\n\n${tpl('2.10.1').replace(/\n/g, '\r\n')}`), want: {}, not: 'replaced by' },
    { name: 'oldGuideCut', pre: (r) => w(r, 'CLAUDE.md', tpl('2.8.1').replace(/ For\nwhere-is[^.]*\./, '')), want: { 'CLAUDE.md': TPL }, says: `${SHORTER}CLAUDE.md` },
    { name: 'oldOpening', pre: (r) => w(r, 'CLAUDE.md', tpl('2.10.1').replace("This project's decisions live", 'Our decisions live')), want: {}, says: 'so kept and not added again (4)', not: 'replaced by' },
    { name: 'oldLacks', pre: (r) => w(r, 'CLAUDE.md', tpl('2.9.0').replace('or a source', 'or a paper')), want: { 'CLAUDE.md': `${tpl('2.9.0').replace('or a source', 'or a paper')}\n${OFFER}\n` }, says: 'CLAUDE.md (the offer line)', not: 'replaced by' },
    { name: 'oldBesideNew', pre: (r) => w(r, 'CLAUDE.md', `${TPL}\n${NAME210}\n`), want: {}, not: 'replaced by' },
    { name: 'oldBesideReworded', pre: (r) => w(r, 'CLAUDE.md', `# Mine\n\n## Team memory\n${INSTRUCTION210.replace('This project keeps', 'The shop keeps')}\n\n${[SOURCE210, NAME210, OFFER210].join('\n\n')}\n`), want: {}, says: 'so kept and not added again (4)', not: 'replaced by' },
    { name: 'oldBesideOther', pre: (r) => { w(r, 'CLAUDE.md', TPL); w(r, '.claude/CLAUDE.md', `# Mine\n\n${NAME210}\n`); }, want: {}, not: 'replaced by' },
    { name: 'ruleLeft', pre: (r) => w(r, '.claude/rules/project-map.md', 'x\n'), want: {}, says: 'For you: .claude/rules/project-map.md is no longer part of setup' },
    { name: 'textsNoHeading', pre: (r) => w(r, 'CLAUDE.md', `# Mine\n\n${INSTRUCTION}\n\n${NAME}\n`), want: { 'CLAUDE.md': `# Mine\n\n${INSTRUCTION}\n\n${NAME}\n\n## Team memory\n${SOURCE}\n\n${OFFER}\n\n${CLOSE}` }, says: 'CLAUDE.md (the team-memory section)' },
    { name: 'dotClaudeOnly', pre: (r) => w(r, '.claude/CLAUDE.md', '# Mine\n'), want: { '.claude/CLAUDE.md': `# Mine\n\n${SECTION}\n` }, absent: ['CLAUDE.md'], says: 'Added to files that existed (1): .claude/CLAUDE.md (the team-memory section)' },
    { name: 'both', pre: (r) => { w(r, 'CLAUDE.md', '# Root\n'); w(r, '.claude/CLAUDE.md', '# Inner\n'); }, want: { 'CLAUDE.md': `# Root\n\n${SECTION}\n` }, says: 'Added to files that existed (1): CLAUDE.md (the team-memory section)' },
    { name: 'headingInner', pre: (r) => w(r, '.claude/CLAUDE.md', '# Mine\n\n## Team memory\nOurs.\n'), want: { '.claude/CLAUDE.md': `# Mine\n\n## Team memory\nOurs.\n\n${LEAD}\n` }, absent: ['CLAUDE.md'], not: 'team-memory section' },
    { name: 'headingInnerBoth', pre: (r) => { w(r, 'CLAUDE.md', '# Root\n'); w(r, '.claude/CLAUDE.md', '# Mine\n\n## Team memory\nOurs.\n'); }, want: { '.claude/CLAUDE.md': `# Mine\n\n## Team memory\nOurs.\n\n${LEAD}\n` }, not: 'team-memory section' },
    { name: 'headingInstructed', pre: (r) => w(r, '.claude/CLAUDE.md', `# Mine\n\n## Team memory\n${LEAD.replace(/\n/g, '\n  ')}\n`), want: {}, absent: ['CLAUDE.md'], not: 'CLAUDE.md lacks' },
    { name: 'gaNoNewline', pre: (r) => w(r, '.gitattributes', '* text=auto'), want: {}, not: '.gitattributes' },
    { name: 'crlf', pre: (r) => w(r, 'CLAUDE.md', '# Mine\r\n\r\nRun.\r\n'), want: { 'CLAUDE.md': `# Mine\r\n\r\nRun.\r\n\r\n${SECTION.split('\n').join('\r\n')}\r\n` }, says: 'CLAUDE.md (the team-memory section)' },
    // the audit (4k, A3): a committed UTF-16 CLAUDE.md would take UTF-8 bytes; its text goes to the user
    { name: 'utf16', pre: (r) => w(r, 'CLAUDE.md', Buffer.from('﻿# Mine\r\n', 'utf16le')), want: {}, says: youClaude('CLAUDE.md') },
    { name: 'unstaged', pre: (r) => w(r, 'CLAUDE.md', '# Mine\n'), post: (r) => fs.appendFileSync(path.join(r, 'CLAUDE.md'), 'edit\n'), want: {}, says: youClaude('CLAUDE.md') },
    { name: 'staged', pre: (r) => w(r, 'CLAUDE.md', '# Mine\n'), post: (r, g) => { fs.appendFileSync(path.join(r, 'CLAUDE.md'), 'edit\n'); g('add', 'CLAUDE.md'); }, want: {}, says: youClaude('CLAUDE.md') },
    // agy's review of the final code: a hard link could carry the addition to a file outside the repo
    { name: 'hardlink', pre: (r) => { w(r, 'real.md', '# Mine\n'); fs.linkSync(path.join(r, 'real.md'), path.join(r, 'CLAUDE.md')); }, want: {}, says: youClaude('CLAUDE.md') },
    { name: 'ignored', pre: (r) => w(r, '.gitignore', 'CLAUDE.md\n'), post: (r) => w(r, 'CLAUDE.md', '# Mine\n'), want: {}, says: youClaude('CLAUDE.md') },
    { name: 'unborn', pre: (r) => w(r, 'CLAUDE.md', '# Mine\n'), noCommit: true, want: {}, says: youClaude('CLAUDE.md') },
    // agy's review of 4b: a flag that hides a local edit from git status must not let setup append unseen
    ...['--skip-worktree', '--assume-unchanged'].map((flag) => ({ name: flag.slice(2), pre: (r) => w(r, 'CLAUDE.md', '# Mine\n'), post: (r, g) => { g('update-index', flag, 'CLAUDE.md'); fs.appendFileSync(path.join(r, 'CLAUDE.md'), 'edit\n'); }, want: {}, says: youClaude('CLAUDE.md') })),
    ...(process.platform === 'win32' ? [] : [{ name: 'link', pre: (r) => { w(r, 'real.md', '# Mine\n'); fs.symlinkSync('real.md', path.join(r, 'CLAUDE.md')); }, want: {}, says: youClaude('CLAUDE.md') }]),
    // 06, section 6 (D29 reopened): a committed, unchanged copy of an earlier release's template takes this version's,
    // in its own line ending; a copy changed in any way, or not committed, stays as it is and is listed as differing
    ...['2.3.0', '2.4.0'].map((v) => ({ name: `old${v}`, pre: (r) => since(v).forEach(([from, to]) => w(r, to, old(v, from))), want: Object.fromEntries(since(v).map(([from, to]) => [to, now(from)])), says: [`Updated to this version's templates, as each was an earlier version's, unchanged (1): ${RULE[1]}`, 'Kept as they were (0): nothing', 'Nothing is committed: review'], not: 'Differ from' })),
    { name: 'old2.10.1', pre: (r) => since('2.10.1').forEach(([from, to]) => w(r, to, old('2.10.1', from))), want: Object.fromEntries(since('2.10.1').map(([from, to]) => [to, now(from)])), says: 'unchanged (2): .claude/skills/check-decisions/SKILL.md, .project-map/README.md' },
    { name: 'old2.13.4', pre: (r) => since('2.13.4').forEach(([from, to]) => w(r, to, old('2.13.4', from))), want: Object.fromEntries(since('2.13.4').map(([from, to]) => [to, now(from)])), says: 'unchanged (1): .claude/skills/check-decisions/SKILL.md' },
    { name: 'old2.13.5', pre: (r) => since('2.13.5').forEach(([from, to]) => w(r, to, old('2.13.5', from))), want: Object.fromEntries(since('2.13.5').map(([from, to]) => [to, now(from)])), says: 'unchanged (2): .claude/agents/decision-checker.md, .project-map/README.md' },
    { name: 'old2.9.0', pre: (r) => { since('2.9.0').forEach(([from, to]) => w(r, to, old('2.9.0', from))); w(r, '.claude/skills/map-review/SKILL.md', 'the skill of 2.9.0\n'); w(r, '.project-map/decisions.md', '# Decisions\n'); }, want: Object.fromEntries(since('2.9.0').map(([from, to]) => [to, now(from)])), says: 'unchanged (1): .project-map/README.md', not: 'map-review' },
    { name: 'old2.8.1', pre: (r) => since('2.8.1').forEach(([from, to]) => w(r, to, old('2.8.1', from))), want: Object.fromEntries(since('2.8.1').map(([from, to]) => [to, now(from)])), says: ['unchanged (2): .claude/agents/decision-checker.md, .project-map/README.md', '.claude/skills/check-decisions/SKILL.md'] },
    { name: 'old2.8.1Edited', pre: (r) => since('2.8.1').forEach(([from, to]) => w(r, to, `${old('2.8.1', from)}mine\n`)), want: {}, says: ['changed in this repo (2): .claude/agents/decision-checker.md (', ', .project-map/README.md ('], not: 'Updated to' },
    { name: 'oldDirty', pre: (r) => w(r, RULE[1], `${old('2.3.0', RULE[0])}mine\n`), post: (r) => w(r, RULE[1], old('2.3.0', RULE[0])), want: {}, says: `Not updated, though each is an earlier version's template, since git does not show it committed and unchanged or it cannot be written (1): ${RULE[1]}.`, not: 'Updated to' },
    { name: 'oldCrlf', pre: (r) => w(r, RULE[1], old('2.3.0', RULE[0]).replace(/\n/g, '\r\n')), want: { [RULE[1]]: now(RULE[0]).replace(/\n/g, '\r\n') }, says: `unchanged (1): ${RULE[1]}` },
    { name: 'oldUnstaged', pre: (r) => w(r, RULE[1], old('2.3.0', RULE[0])), post: (r) => fs.appendFileSync(path.join(r, RULE[1]), 'mine\n'), want: {}, says: `changed in this repo (1): ${RULE[1]}`, not: 'Updated' },
    // attempt 2: the report carries the diff, the template's lines marked + and the file's own marked -
    { name: 'oldEdited', pre: (r) => w(r, RULE[1], `${old('2.3.0', RULE[0])}mine\n`), want: {}, says: [`changed in this repo (1): ${RULE[1]}`, `\nDiff of ${RULE[1]} against this version's template (+ the template's lines, - this file's own):\n@@`, '\n+## Reviewing the map', '\n-mine\n'], not: 'Updated' },
    // every other file already in place: the update alone is what was written
    { name: 'oldOnly', pre: (r) => { FILES.forEach(([from, to]) => w(r, to, now(from))); w(r, RULE[1], old('2.3.0', RULE[0])); }, want: { [RULE[1]]: now(RULE[0]) }, says: ['Created (0): nothing', `unchanged (1): ${RULE[1]}`, '\nWritten on branch', 'Nothing is committed: review'] },
    // the review of section 6: a copy the guard stops, or one that cannot be written, is named apart, not as changed
    // here; each guard has a case that only it stops
    ...[
      ['oldUntracked', () => {}, (r) => w(r, RULE[1], old('2.3.0', RULE[0]))],
      ['oldStaged', (r) => w(r, RULE[1], `${old('2.3.0', RULE[0])}mine\n`), (r, g) => { w(r, RULE[1], old('2.3.0', RULE[0])); g('add', RULE[1]); }],
      ['oldSkip', (r) => w(r, RULE[1], old('2.3.0', RULE[0])), (r, g) => g('update-index', '--skip-worktree', RULE[1])],
      ['oldHardlink', (r) => w(r, RULE[1], old('2.3.0', RULE[0])), (r) => fs.linkSync(path.join(r, RULE[1]), path.join(r, 'twin.md'))],
      ['oldReadonly', (r) => w(r, RULE[1], old('2.3.0', RULE[0])), (r) => fs.chmodSync(path.join(r, RULE[1]), 0o444)],
    ].map(([name, pre, post]) => ({ name, pre, post, want: {}, says: `Not updated, though each is an earlier version's template, since git does not show it committed and unchanged or it cannot be written (1): ${RULE[1]}. Once it is, run setup again.`, not: 'Differ from' })),
  ];
  for (const c of cases) {
    const r = path.join(tmp, `setup4b-${c.name}`);
    fs.mkdirSync(r);
    const g = (...a) => { const x = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a], { cwd: r, encoding: 'utf8' }); assert.equal(x.status, 0, x.stderr); };
    g('init', '-q');
    w(r, 'README.md', '# r\n');
    c.pre(r);
    g('add', '-A');
    if (!c.noCommit) g('commit', '-q', '-m', 'base');
    c.post?.(r, g);
    const before = snapshot(r);
    const state = gitState(r);
    const out = setupRun(r);
    const mid = snapshot(r);
    for (const [p, h] of before) {
      if (p in c.want) assert.equal(fs.readFileSync(path.join(r, p), 'utf8'), c.want[p], `${c.name}: ${p}`);
      else assert.equal(mid.get(p), h, `${c.name}: ${p} changed`);
    }
    for (const p of c.absent ?? []) assert.ok(!fs.existsSync(path.join(r, p)), `${c.name}: ${p} was created`);
    for (const s of [].concat(c.says ?? [])) assert.ok(out.includes(s), `${c.name}: ${out}`);
    if (c.not) assert.ok(!out.includes(c.not), `${c.name}: ${out}`);
    const after = snapshot(r);
    // 06, section 6: a second run writes nothing, and its last line asks for no review
    assert.match(setupRun(r), /\nNothing was written\.\n?$/, c.name);
    assert.deepEqual(snapshot(r), after, `${c.name}: the second run changed something`);
    assert.equal(gitState(r), state, `${c.name}: setup changed HEAD or the index`);
  }
  // a linked worktree: setup writes into the worktree, not the main checkout
  const main = path.join(tmp, 'setup-empty');
  const wt = path.join(tmp, 'setup-wt');
  spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'worktree', 'add', '-q', wt], { cwd: main });
  const beforeMain = snapshot(main);
  setupRun(wt);
  assert.deepEqual(snapshot(main), beforeMain);
  for (const t of TEMPLATES.filter((x) => x !== '.gitattributes' && x !== 'CLAUDE.md')) assert.ok(fs.existsSync(path.join(wt, t)), `worktree: ${t}`);
  const crlfPlugin = path.join(tmp, 'setup14-plugin');
  fs.cpSync(path.join(PLUGIN, 'templates'), path.join(crlfPlugin, 'templates'), { recursive: true });
  fs.writeFileSync(path.join(crlfPlugin, 'templates', 'CLAUDE.template.md'), TPL.replace(/\r?\n/g, '\r\n'));
  for (const [name, files, want, plugin, line, edited] of [
    ['agentsOnly', { 'AGENTS.md': '# Shared\n' }, `@AGENTS.md\n\n${TPL}`],
    ['agentsLocal', { 'AGENTS.md': '# Shared\n', 'CLAUDE.local.md': '# Me\n' }, `@AGENTS.md\n\n${TPL}`],
    ['agentsCrlf', { 'AGENTS.md': '# Shared\n' }, `@AGENTS.md\r\n\r\n${TPL.replace(/\r?\n/g, '\r\n')}`, crlfPlugin],
    ['agentsRoot', { 'AGENTS.md': '# Shared\n', 'CLAUDE.md': '# Mine\n' }, `# Mine\n\n${SECTION}\n`, null, '@AGENTS.md'],
    ['agentsInner', { 'AGENTS.md': '# Shared\n', '.claude/CLAUDE.md': '# Mine\n' }, null, null, '@../AGENTS.md'],
    ['agentsEarlier', { 'AGENTS.md': '# Shared\n', 'CLAUDE.md': TPL }, TPL, null, '@AGENTS.md'],
    ['agentsNamed', { 'AGENTS.md': '# Shared\n', 'CLAUDE.md': `${TPL}\nSee AGENTS.md.\n` }, `${TPL}\nSee AGENTS.md.\n`],
    ['agentsCopied', { 'AGENTS.md': '# Shared\r\nRun it.\r\n', 'CLAUDE.md': `# Shared\nRun it.\n\n${TPL}` }, `# Shared\nRun it.\n\n${TPL}`],
    ['agentsPointer', { 'AGENTS.md': 'See CLAUDE.md.\n', 'CLAUDE.md': TPL }, TPL],
    ['agentsEmpty', { 'AGENTS.md': '\n', 'CLAUDE.md': TPL }, TPL],
    ...TEXTS.map(([n, t]) => [`edited ${n}`, { 'CLAUDE.md': TPL.replace(t, () => t.replace(/a decision|check that|what it came|the user a check/, 'our $&')) }, TPL.replace(t, () => t.replace(/a decision|check that|what it came|the user a check/, 'our $&')), null, null, n]),
    ['agentsBelow', { 'web/AGENTS.md': '# Web\n' }, TPL],
  ]) {
    const r = path.join(tmp, `setup14-${name}`);
    for (const [f, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); }
    for (const a of [['init', '-q'], ['add', '-A'], ['commit', '-q', '-m', 'base']]) assert.equal(spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a], { cwd: r }).status, 0, name);
    const out = plugin ? setup(r, plugin) : setupRun(r);
    if (want === null) {
      assert.ok(!fs.existsSync(path.join(r, 'CLAUDE.md')), `${name}: CLAUDE.md created`);
      assert.equal(fs.readFileSync(path.join(r, '.claude/CLAUDE.md'), 'utf8'), `# Mine\n\n${SECTION}\n`, name);
    }
    else assert.equal(fs.readFileSync(path.join(r, 'CLAUDE.md'), 'utf8'), want, name);
    for (const [f, t] of Object.entries(files)) if (f.endsWith('AGENTS.md') || f === 'CLAUDE.local.md') assert.equal(fs.readFileSync(path.join(r, f), 'utf8'), t, `${name}: ${f} changed`);
    assert.equal(/^For you: By default Claude Code does not read AGENTS\.md beside [^\n]*:\n(.*)$/m.exec(out)?.[1], line ?? undefined, name);
    assert.equal(out.includes('For you'), Boolean(line), `${name}: ${out}`);
    assert.equal(/^Worded differently from this version's text, so kept and not added again \(1\): (.*?)\. /m.exec(out)?.[1], edited, name);
    if (edited) {
      assert.notEqual(want, TPL, name);
      assert.equal(hook('session-start', { session_id: `${sid}-${name}` }, r), NONE, name);
    }
    const after = snapshot(r);
    assert.match(plugin ? setup(r, plugin) : setupRun(r), /\nNothing was written\.\n?$/, name);
    assert.deepEqual(snapshot(r), after, `${name}: the second run changed something`);
  }
  // the templates obey Anthropic's rules: CLAUDE.md short; the rule scoped by paths; the skill user-invoked; the agents
  // with project memory and no Bash; topic files with front matter
  const T = path.join(tmp, 'setup-empty');
  for (const source of ['startup', 'clear', 'resume', 'compact', 'fork']) {
    const quiet = spawnSync('node', [HOOK, 'session-start'], { input: JSON.stringify({ cwd: T, session_id: `${sid}-setup`, source }), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: T } });
    assert.equal(quiet.status, 0, source);
    assert.equal(JSON.parse(quiet.stdout).hookSpecificOutput.additionalContext, NONE, source);
  }
  assert.ok(fs.readFileSync(path.join(T, 'CLAUDE.md'), 'utf8').split('\n').length < 200);
  assert.ok(!fs.existsSync(path.join(T, '.claude/rules')));
  assert.deepEqual(fs.readdirSync(path.join(T, '.claude/skills')), ['check-decisions']);
  // 06, section 4, 4c: N2, the rule names the four status kinds and origin, and the README defines origin; N3, review
  // walks the stale entries; N1, the analyzer has no failure kind; N4, the manifest names an author
  assert.match(fs.readFileSync(path.join(T, '.project-map/README.md'), 'utf8'), /- origin: dream <date>/);
  assert.match(fs.readFileSync(path.join(T, '.project-map/README.md'), 'utf8'), /^## Reviewing the map\n[\s\S]*committed after its `verified` date[\s\S]*Change nothing before the user's answer[\s\S]*accepted in review[\s\S]*Look for files under `\.claude\/` whose names end in `\.draft`[\s\S]*name what it allows/m);
  for (const f of ['.project-map/README.md']) assert.ok(!fs.readFileSync(path.join(T, f), 'utf8').includes('Where it belongs'), f);
  assert.equal(JSON.parse(fs.readFileSync(path.join(PLUGIN, '.claude-plugin', 'plugin.json'), 'utf8')).author?.name, 'Cain-Ish');
  assert.deepEqual(fs.readdirSync(path.join(T, '.claude/agents')), ['decision-checker.md']);
  for (const a of ['decision-checker']) {
    const txt = fs.readFileSync(path.join(T, '.claude/agents', `${a}.md`), 'utf8');
    assert.match(txt, /^memory: project$/m, a);
    assert.match(txt, new RegExp(`^name: ${a}$`, 'm'), a);
    assert.ok(!/^tools:.*Bash/m.test(txt), `${a}: no Bash (P6c)`);
  }
  assert.deepEqual(fs.readdirSync(path.join(T, '.project-map')), ['README.md']);
  // a .claude that resolves outside the repo takes no writes
  const r = path.join(tmp, 'setup-link');
  const elsewhere = path.join(tmp, 'elsewhere');
  fs.mkdirSync(r);
  fs.mkdirSync(elsewhere);
  spawnSync('git', ['init', '-q'], { cwd: r });
  let linked = true;
  try { fs.symlinkSync(elsewhere, path.join(r, '.claude'), 'junction'); } catch { linked = false; }
  if (linked) {
    const out = setupRun(r);
    assert.ok(out.includes('Refused, because a folder resolves outside the repo: .claude/skills/check-decisions/SKILL.md'), out);
    assert.deepEqual(fs.readdirSync(elsewhere), []);
  }
}

// 06, section 3, S6 (D30, D32): the waiting-review line and the dream-due nudge
{
  const r = path.join(tmp, 's6');
  const data = path.join(tmp, 's6-data');
  const tdir = path.join(tmp, 's6-transcripts');
  fs.mkdirSync(path.join(r, '.project-map', '.dream-run', 'digests'), { recursive: true });
  fs.mkdirSync(tdir);
  const g = (...a) => { const x = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a], { cwd: r, encoding: 'utf8' }); assert.equal(x.status, 0, x.stderr); };
  g('init', '-q');
  const e = (h, extra = '') => `### ${h}\n> Spacing uses the grid.\n\n- source: the lead developer, 2026-11-01\n- when: ["ui"]\n${extra}`;
  fs.writeFileSync(path.join(r, '.project-map', 'captured.md'), e('old'));
  fs.writeFileSync(path.join(r, '.project-map', '.dream-run', 'proposals.md'), e('staged'));
  g('add', '.project-map/captured.md');
  g('commit', '-q', '-m', 'm');
  fs.writeFileSync(path.join(r, '.project-map', 'ui.md'), `---\nname: ui\ndescription: Spacing, grids and type. Read before changing a layout.\n---\n${[e('a', '- id: a-1\n- review: 2000-01-01\n'), e('b', '- id: b-1\n- proposed: dream 2026-11-19\n'), e('c', '- id: c-1\n')].join('\n')}`);
  // the session-start output: the waiting line for the user only, and the decisions, with no staged one, for Claude
  const run = (input, env = {}) => {
    const x = spawnSync('node', [HOOK, 'session-start'], { input: JSON.stringify(input), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: r, CLAUDE_PLUGIN_DATA: data, BRAIN_DIR: path.join(tmp, 'no-v1'), ...env } });
    assert.equal(x.status, 0, x.stderr);
    return JSON.parse(x.stdout);
  };
  const tp = path.join(tdir, 'now.jsonl');
  let o = run({ session_id: 's6a', cwd: r, source: 'startup', transcript_path: tp });
  assert.equal(o.hookSpecificOutput.additionalContext, `${FORMAT}\n\n${rules(r, 9500 - FORMAT.length)}`);
  assert.doesNotMatch(o.hookSpecificOutput.additionalContext, /staged/);
  assert.equal(o.systemMessage, 'team-decisions: waiting for review: 1 proposed entry. Ask Claude to review the team memory; if .project-map/README.md has no section "Reviewing the map", run /team-decisions:setup first.');
  assert.ok(!o.hookSpecificOutput.additionalContext.includes('team-decisions:'));
  run({ session_id: 's6b', cwd: r, source: 'startup', transcript_path: tp });
  assert.ok(!fs.existsSync(data));
  // a draft rule counts too; resume and compact say nothing
  fs.mkdirSync(path.join(r, '.claude', 'rules'), { recursive: true });
  fs.writeFileSync(path.join(r, '.claude', 'rules', 'x.md.draft'), '---\npaths: ["src/**"]\n---\nx\n');
  assert.equal(run({ session_id: 's6c', cwd: r, source: 'startup', transcript_path: tp }).systemMessage, 'team-decisions: waiting for review: 1 proposed entry and 1 draft. Ask Claude to review the team memory; if .project-map/README.md has no section "Reviewing the map", run /team-decisions:setup first.');
  assert.equal(run({ session_id: 's6d', cwd: r, source: 'resume', transcript_path: tp }).systemMessage, undefined);
  fs.rmSync(path.join(r, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(r, '.project-map', 'ui.md'), `---\nname: ui\ndescription: Layout.\n---\n${e('c', '- id: c-1\n')}`);
  // nothing waiting and nothing due: no line at all
  assert.equal(run({ session_id: 's6e', cwd: r, source: 'startup', transcript_path: tp }).systemMessage, undefined);
  for (let k = 0; k < 10; k++) fs.writeFileSync(path.join(tdir, `s${k}.jsonl`), '{}\n');
  for (const entry of ['cli', 'sdk-cli']) {
    o = run({ session_id: `s6f-${entry}`, cwd: r, source: 'clear', transcript_path: tp }, { CLAUDE_CODE_ENTRYPOINT: entry });
    assert.ok(!/dream (is|would be) due/i.test(`${o.systemMessage} ${o.hookSpecificOutput.additionalContext}`), entry);
  }
}

{
  const r = path.join(tmp, 'topics'), w = (f, t) => { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); };
  const listed = () => topics(r, 2000).split('\n').filter((l) => l.startsWith('- '));
  w('CLAUDE.md', `${leadOf(TEXTS)}\n`);
  assert.equal(topics(r, 2000), '');
  w('.project-map/README.md', '# Ours\n');
  w('.project-map/decisions.md', '---\r\nname: decisions\r\ndescription: Read it before any change.\r\n---\r\n# Decisions\r\n');
  w('.project-map/dreams.md', 'a log\n');
  assert.equal(topics(r, 2000), NONE);
  w('.project-map/orders.md', `\ufeff---\r\nname: orders\r\ndescription: Orders and their dates.\r\n---\r\n${entry('dates', 'A date is DD.MM.YYYY.', '2026-12-01')}`);
  w('.project-map/ours.md', 'We never use blue.\n\n---\n\ndescription: not front matter\n\n---\n');
  w('.project-map/captured.md', Array.from({ length: 200 }, (_, i) => entry(`area ${i}`, 'A rule that is long enough to count.', '2026-12-01')).join('\n'));
  w('.project-map/huge.md', 'x'.repeat(5 << 20));
  w('.project-map/open.md', `---\ndescription: >\n\n${entry('logins', 'We use tokens.', '2026-12-01')}\n---`);
  w('.project-map/wide.md', `---\ndescription: Forms.\n---\n${'A form has one button. '.repeat(900)}`);
  assert.deepEqual(listed().map((l) => l.replace(/ \(long: (before any change, )?search .* do not read it whole\)$/, (_, always) => (always ? ' ALWAYS' : ' LONG'))), ['- `.project-map/captured.md`: decisions on many areas ALWAYS', '- `.project-map/huge.md`: decisions on many areas', '- `.project-map/open.md`: decisions on many areas', '- `.project-map/orders.md`: Orders and their dates.', '- `.project-map/ours.md`: decisions on many areas', '- `.project-map/wide.md`: Forms. LONG']);
  spawnSync('git', ['init', '-q'], { cwd: r });
  assert.equal(hook('session-start', { session_id: `${sid}-topics` }, r), topics(r, 2000));
  assert.match(setup(r, PLUGIN), /^For you: \.project-map\/captured\.md is long: 200 decisions in \d+ characters, .* It has to be committed first\.$/m);
  for (let i = 0; i < 60; i++) w(`.project-map/z/${i}.md`, `---\ndescription: ${'é'.repeat(300)}\n---\nx\n`);
  const many = topics(r, 2000);
  assert.ok(Buffer.byteLength(many) <= 2000, `${Buffer.byteLength(many)} bytes`);
  assert.match(many, /\n- 5\d more are not named here: if none above fits, list `\.project-map\/`$/);
  assert.ok(!many.includes('do not look'));
  assert.equal(topics(r, 600), '');
  const linkedMap = path.join(tmp, 'topics-link'), away = path.join(tmp, 'topics-away');
  fs.mkdirSync(linkedMap);
  fs.mkdirSync(away);
  spawnSync('git', ['init', '-q'], { cwd: linkedMap });
  fs.symlinkSync(away, path.join(linkedMap, '.project-map'), 'junction');
  assert.match(setup(linkedMap, PLUGIN), /^Refused, because a folder resolves outside the repo: \.project-map\/README\.md$/m);
}

{
  const r = path.join(tmp, 'rules'), w = (f, t) => { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); };
  const one = (area, quote, source, more = '') => `### ${area}\n> ${quote}\n\n- id: ${area.toLowerCase().replace(/\W+/g, '-')}\n- source: ${source}\n${more}- verified: 2026-12-01 stated\n`;
  const lines = () => rules(r, 9500).split('\n').slice(1).filter(Boolean), sent = () => hook('session-start', { session_id: `${sid}-rules` }, r);
  w('CLAUDE.md', `${leadOf(TEXTS)}\n`);
  w('.project-map/README.md', '# Ours\n');
  w('.project-map/decisions.md', '---\nname: decisions\n---\n# Decisions\n');
  spawnSync('git', ['init', '-q'], { cwd: r });
  assert.equal(rules(r, 9500), '');
  w('.project-map/shop.md', `\ufeff---\r\nname: shop\r\n---\r\n# Shop\r\n\r\n${[
    one('Dates', 'Dates are DD.MM.YYYY.', 'the operations manager, 2026-12-01'),
    one('The basket page', 'the big banner\n> above the prices', 'the owner, 2026-12-02 (answer to "what (exactly) should go?")'),
    one('Prices', 'A price has whole cents.', 'docs/brief.md (section 3), page 2, 2026-12-01', '- status: narrowed 2026-12-05 by "loop: new": only for euros\n'),
    one('Sale', 'All is half price.', 'the operations manager', '- review: 2027-01-31\n- proposed: dream 2026-11-01\n'),
    one('Gone', 'We use blue.', 'the owner, 2026-12-01', '- status: superseded 2026-12-02 by "colours: new": nothing of it\n'),
    one('Late', 'No calls today.', 'the owner, 2026-12-01', '- status: expired 2026-12-02: it covered one day; nothing else changed\n'),
    one('Old', 'We use red.', 'the owner, 2026-12-01', '- status: replaced 2026-12-02 by new: nothing; see new\n'),
    one('Auth', 'Authoring needs a review.', 'Ann, 2026-12-01, in the shop only', '- status: narrowed 2026-12-02 by logs: nothing from a header is logged\n'),
    one('Step', 'Do step 1.', 'the owner, 2026-12-01', '- status: done 2026-12-02: shipped\n'),
    '### Nobody\n> We sign nothing\u0007.\n',
  ].join('\n').replace(/\n/g, '\r\n')}`);
  assert.deepEqual(lines(), [
    'From the operations manager:', '- Dates are DD.MM.YYYY.', '- [until 2027-01-31; proposed, not accepted yet] Sale: All is half price.',
    'From the owner:', '- The basket page: the big banner above the prices (answer to "what (exactly) should go?")',
    'From docs/brief.md:', '- [narrowed 2026-12-05 by "loop: new": only for euros] Prices: A price has whole cents. (section 3), page 2',
    'From Ann, in the shop only:', '- [narrowed 2026-12-02 by logs: nothing from a header is logged] Auth: Authoring needs a review.',
    'From a source not named:', '- Nobody: We sign nothing?.',
  ]);
  assert.equal(sent(), rules(r, 9500));
  for (const [what, text] of [
    ['text by hand', `${one('Forms', 'One button.', 'the owner, 2026-12-01')}\n# Colours\n\nWe never use blue.\n`],
    ['an entry with more than its fields', one('Forms', 'One button.', 'the owner, 2026-12-01', 'Except on the login page.\n')],
    ['a field of its own', one('Forms', 'One button.', 'the owner, 2026-12-01', '- except: the login page\n')],
    ['two status lines', one('Forms', 'One button.', 'the owner, 2026-12-01', '- status: narrowed 2026-12-02 by a: on the login page\n- status: expired 2026-12-03: over\n')],
    ['a heading with no quote', '### Forms\nOne button.\n'],
    ['a file too large to read', 'x'.repeat(5 << 20)],
    ['too many', Array.from({ length: 200 }, (_, i) => one(`Area ${i}`, 'A rule that is long enough to count.', 'the owner, 2026-12-01')).join('\n')],
  ]) {
    w('.project-map/more.md', text);
    assert.equal(rules(r, 9500), '', what);
    assert.equal(sent(), topics(r, 2000), what);
  }
  for (let n = 1, last = ''; ; n++) {
    w('.project-map/more.md', Array.from({ length: n * 10 }, (_, i) => one(`Area ${i}`, 'é'.repeat(60), 'the owner, 2026-12-01')).join('\n'));
    const now = rules(r, 9500);
    if (!now) { assert.ok(last.length > 8000, `${last.length} characters`); break; }
    assert.ok(now.length <= 9500, `${now.length} characters`);
    last = now;
  }
}

// 06, section 3, S8: setup's refusals
{
  // /code-review: right after setup the team memory holds no entry (the README's example is not one)
  const fresh = path.join(tmp, 's8-fresh');
  fs.mkdirSync(fresh, { recursive: true });
  spawnSync('git', ['init', '-q'], { cwd: fresh });
  assert.equal(spawnSync('node', [HOOK, 'setup'], { cwd: fresh, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: fresh } }).status, 0);
  assert.deepEqual(mapMd(fresh).flatMap((f) => entries(fs.readFileSync(path.join(fresh, f), 'utf8'))), []);
  // /code-review: a linked subfolder (.claude/skills to a folder outside the repo) takes no write from setup
  const linkedSetup = path.join(tmp, 's8-linked');
  const awaySkills = path.join(tmp, 's8-away-skills');
  fs.mkdirSync(path.join(linkedSetup, '.claude'), { recursive: true });
  fs.mkdirSync(awaySkills, { recursive: true });
  spawnSync('git', ['init', '-q'], { cwd: linkedSetup });
  fs.symlinkSync(awaySkills, path.join(linkedSetup, '.claude', 'skills'), 'junction');
  const linkedOut = spawnSync('node', [HOOK, 'setup'], { cwd: linkedSetup, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: linkedSetup } }).stdout;
  assert.match(linkedOut, /Refused, because a folder resolves outside the repo: \.claude\/skills\/check-decisions\/SKILL\.md/);
  assert.deepEqual(fs.readdirSync(awaySkills), []);
  // the devils-advocate review: setup outside a git repo creates nothing (a home folder's .claude/ is user config)
  const nogit = path.join(tmp, 's8-nogit');
  fs.mkdirSync(nogit, { recursive: true });
  const ng = spawnSync('node', [HOOK, 'setup'], { cwd: nogit, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: nogit } }).stdout;
  assert.match(ng, /This folder is not one, so nothing was created/);
  assert.ok(!fs.existsSync(path.join(nogit, '.claude')) && !fs.existsSync(path.join(nogit, 'CLAUDE.md')));
  // agy's release round: a home folder kept in git is still a home folder; a .claude that is a dangling link out of the
  // repo takes no write (mkdir would have followed it)
  const homeRepo = path.join(tmp, 's8-home');
  fs.mkdirSync(homeRepo, { recursive: true });
  spawnSync('git', ['init', '-q'], { cwd: homeRepo });
  const hm = spawnSync('node', [HOOK, 'setup'], { cwd: homeRepo, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: homeRepo, HOME: homeRepo, USERPROFILE: homeRepo } }).stdout;
  assert.match(hm, /not in your home folder/);
  assert.ok(!fs.existsSync(path.join(homeRepo, '.claude')));
  const dangling = path.join(tmp, 's8-dangling');
  const nowhere = path.join(tmp, 's8-nowhere');
  fs.mkdirSync(dangling, { recursive: true });
  spawnSync('git', ['init', '-q'], { cwd: dangling });
  let made = true;
  try { fs.symlinkSync(nowhere, path.join(dangling, '.claude'), 'junction'); } catch { made = false; }
  if (made) {
    const dg = spawnSync('node', [HOOK, 'setup'], { cwd: dangling, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dangling } }).stdout;
    assert.match(dg, /Refused, because a folder resolves outside the repo: .*\.claude\/skills\/check-decisions\/SKILL\.md/);
    assert.ok(!fs.existsSync(nowhere), 'nothing is made through a dangling link');
  }
}

// 06, section 8, 8k, group A: one case per item of the hook side (fix8k-hook.mjs, which also runs on its own)
{
  const f8 = spawnRaw('node', [path.join(PLUGIN, 'test', 'fix8k-hook.mjs')], { encoding: 'utf8', timeout: 600_000 });
  assert.equal(f8.status, 0, f8.stdout + f8.stderr);
}
{ const f8l = spawnRaw('node', [path.join(PLUGIN, 'test', 'fix8l.mjs')], { encoding: 'utf8', timeout: 600_000 }); assert.equal(f8l.status, 0, f8l.stdout + f8l.stderr); } // 8l: the text step
{ const f261 = spawnRaw('node', [path.join(PLUGIN, 'test', 'fix261.mjs')], { encoding: 'utf8', timeout: 600_000 }); assert.equal(f261.status, 0, f261.stdout + f261.stderr); } // 9: 2.6.1, the audit's fixes
{ const f19 = spawnRaw('node', [path.join(PLUGIN, 'test', 'fix19.mjs')], { encoding: 'utf8', timeout: 600_000 }); assert.equal(f19.status, 0, f19.stdout + f19.stderr); }

fs.rmSync(tmp, { recursive: true, force: true });
assert.deepEqual(markers(), []);
if (process.env.SELFTEST_TRACE) console.log(`calls: ${calls}`);

// 06, 8k (H7): no script starts git or claude by bare name, since on Windows a bare name runs a git.exe in the working
// folder first; map.mjs's exe() gives the full path
{
  const bare = fs.readdirSync(path.join(PLUGIN, 'scripts')).filter((f) => /(?<!exe\()['"`](git|claude)['"`]/.test(fs.readFileSync(path.join(PLUGIN, 'scripts', f), 'utf8')));
  assert.deepEqual(bare, [], `these scripts start git or claude by bare name: ${bare.join(', ')}`);
}
console.log('selftest ok');


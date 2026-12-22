import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MAP, toplevel, inRepo, configDir, exe, gitDir } from './map.mjs';
export const PRIVATE = /[\w.+-]+@(?!\d+x\.(?:png|jpe?g|gif|webp|svg|avif)\b)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}(?![\w-]|\.[\w-]|:[\w~.-]*\/)|(?<![a-z0-9])[a-z]:[\\/]|\\\\[\w.$-]+\\|(?:^|[\s([{`'"=:;,<>*_~|]|\/\/)\/(?:users\/[\w.+$-]|home\/[\w.+$-]+(?:\/|(?=["'`\\\r\n]|$))|(?:root|var|tmp|mnt|private|volumes)\/)|(?:^|[\s([{`'"=:;,<>*_~|]|\/\/)\/(?:cygdrive\/)?[a-z]\/(?:users|home)\/|(?<![a-z0-9])[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?![a-z0-9])|(?<![a-z0-9])(?:[sr]k[-_][a-z0-9_-]{10,}|sg\.[a-z0-9_-]{16,}\.[a-z0-9_-]{16,}|hf_[a-z0-9]{30,}|gh[pousr]_[a-z0-9]{10,}|github_pat_[a-z0-9_]{10,}|(?:akia|asia)[0-9a-z]{12,}|xox[abpr]-[a-z0-9-]{10,}|glpat-[a-z0-9_-]{15,}|npm_[a-z0-9]{30,}|aiza[0-9a-z_-]{30,}|eyj[a-z0-9_-]{10,}\.[a-z0-9_-]{10,})|(?<![a-z0-9])session_[a-z0-9]{20,}(?![a-z0-9])|begin [a-z0-9 ]*private key|hooks\.slack\.com\/services\/|:\/\/[^\s/:@]*:[^\s/@]+@|bearer\s+[a-z0-9._~+/=-]{16,}|\[private\]/i;
const front = (t) => /^---\n([\s\S]*?)\n---\n/.exec(t);
const plain = (t) => `${t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/^---[ \t]+$/gm, '---')}\n`;
const unread = (t) => { const fm = front(plain(t)); return fm ? /^---/m.test(fm[1]) || /^[ \t]/.test(fm[1].split('\n').find((l) => /^\s*[^\s#]/.test(l)) ?? '') : /^\s*---(?!-)/.test(t); };
const entry = (fm, k) => { let on = false; return (fm?.[1] ?? '').split('\n').filter((l) => (on = /^([ \t#-]|$)/.test(l) ? on : new RegExp(`^${k}[ \\t]*:`).test(l))).join('\n'); };
const POWERS = ['permissionMode', 'hooks', 'mcpServers'];
const odd = (fm) => !(fm?.[1] ?? '').split('\n').every((l) => /^([ \t#-]|$)|^[\w-]+[ \t]*:/.test(l));
const userMemory = (fm) => Boolean(entry(fm, 'memory')) && !/^memory[ \t]*:[ \t]*(["']?)(project|local)\1[ \t]*$/.test(entry(fm, 'memory'));
export function powersIn(kind, t) {
  const fm = front(plain(t));
  const set = POWERS.filter((k) => entry(fm, k));
  if (kind === 'skill' && entry(fm, 'allowed-tools')) set.push('allowed-tools');
  if (kind === 'agent' && userMemory(fm)) set.push('memory');
  if (odd(fm) || unread(t)) set.push('odd');
  return set;
}
export const commandLines = (t, fences = false) => {
  let fenced = false, open = false;
  return t.split('\n').filter((l) => {
    if (fenced) { fenced = !/^\s*```\s*$/.test(l); return true; }
    if (open) { open = !l.includes('`'); return true; }
    if (/^\s*```!/.test(l)) { fenced = true; return true; }
    if (/!`/.test(l)) { open = !l.slice(l.lastIndexOf('!`') + 2).includes('`'); return true; }
    return fences && /^\s*```/.test(l);
  });
};

export const casesFile = (root, name) => path.join(root, MAP, 'evals', `${name}.json`);
const CHECKS = `${MAP}/evals/checks/`;
const HOMES = /^\.claude\/(?:skills\/[\w.-]+\/SKILL\.md|agents\/[\w.-]+\.md|rules\/[\w.-]+\.md)(?:\.draft)?$/;
const FIELDS = ['artifact', 'cases', 'runs'];
const CASE_FIELDS = ['id', 'prompt', 'tools', 'check', 'use', 'runs'];
export const DEFAULT_TOOLS = ['Read', 'Write', 'Edit', 'Glob', 'Grep'];
const NEEDS = { skill: ['Skill'], agent: ['Agent', 'Task'], rule: [] };
const kindOf = (a) => (a.startsWith('.claude/skills/') ? 'skill' : a.startsWith('.claude/agents/') ? 'agent' : 'rule');
const TOOL = /^ *(?!default *(?:\(|$))\w[\w-]*(?:\([^(),\x00-\x1f\x7f]*\))? *$/i;
const CONTROL = /[\x00-\x08\x0b-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g;
const visible = (t) => t.replace(CONTROL, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
const inline = (t) => visible(t).replaceAll('\n', '\\u000a');
const plainFile = (p) => { try { return fs.lstatSync(p).isFile(); } catch { return false; } };
const runsOk = (n) => Number.isInteger(n) && n >= 3 && n <= 5;

const git = (cwd, ...args) => spawnSync(exe('git'), args, { cwd, encoding: 'utf8', maxBuffer: 64 << 20, windowsHide: true });
const blob = (root, commit, rel) => spawnSync(exe('git'), ['show', `${commit}:${rel}`], { cwd: root, maxBuffer: 64 << 20, windowsHide: true });
const committed = (root, commit, rel) => { const at = git(root, 'rev-parse', '--verify', '-q', `${commit}:${rel}`); return at.status === 0 && at.stdout.trim() === git(root, 'hash-object', '--', rel).stdout.trim(); };

export function validate(root, spec, text = JSON.stringify(spec)) {
  const errs = [];
  const unknown = (o, known) => Object.keys(o ?? {}).filter((k) => !known.includes(k));
  if (unknown(spec, FIELDS).length) errs.push(`fields it does not know: ${unknown(spec, FIELDS).join(', ')}`);
  const a = String(spec?.artifact ?? '');
  let art = null;
  if (!HOMES.test(a) || a.split('/').includes('..')) errs.push('the artifact must be a skill, agent or rule file under .claude/, a draft or live');
  else if (!plainFile(path.join(root, a)) || !inRepo(root, path.join(root, a))) errs.push(`the artifact is not a plain file in the repo: ${a}`);
  else if (kindOf(a) === 'skill') try { art = fs.readFileSync(path.join(root, a), 'utf8'); } catch { errs.push(`the artifact cannot be read: ${a}`); }
  const cases = Array.isArray(spec?.cases) ? spec.cases : [];
  if (art !== null) {
    const fm = art.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    const n = fm.match(/^name:[ \t]*["']?([^"'\r\n]+?)["']?[ \t]*$/m)?.[1] || a.split('/')[2];
    const e = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const flagged = /^disable-model-invocation:[ \t]*true[ \t]*$/m.test(fm);
    for (const c of cases.filter((x) => x?.use !== false && typeof x?.prompt === 'string')) {
      if (flagged && !new RegExp(`^/${e}(?![\\w.-])`).test(c.prompt.trim())) errs.push(`case ${c.id}: only a person starts ${n}, so the prompt starts with /${n}`);
      else if (!flagged && new RegExp(`(?:^|\\s)/${e}(?![\\w-]|[./]\\w)|\`${e}\`|(?<![\\w.-])["']?${e}["']?\\s+skill\\b|\\bskill\\s+["'\`]?${e}(?![\\w.-])|skills/${e}/`, 'i').test(c.prompt)) errs.push(`case ${c.id}: the prompt names the skill ${n}; say the task as a person would`);
    }
  }
  if (cases.length < 3) errs.push('three cases or more');
  if (!cases.some((c) => c?.use === false)) errs.push('one case where it should not be used (use: false)');
  const ids = new Set();
  for (const c of cases) {
    if (unknown(c, CASE_FIELDS).length) errs.push(`case ${c?.id}: fields it does not know: ${unknown(c, CASE_FIELDS).join(', ')}`);
    if (!/^[\w-]+$/.test(String(c?.id ?? '')) || ids.has(c.id)) errs.push(`case id: ${c?.id}`);
    ids.add(c?.id);
    if (typeof c?.prompt !== 'string' || !c.prompt.trim() || c.prompt.trim().startsWith('-')) errs.push(`case ${c?.id}: a prompt, not starting with -`);
    if (c?.tools !== undefined && (!Array.isArray(c.tools) || c.tools.some((t) => typeof t !== 'string' || !TOOL.test(t)))) errs.push(`case ${c?.id}: tools must be a list, each entry one tool name with at most one pattern, such as Bash(git status)`);
    else if (NEEDS[kindOf(a)].length && !(c?.tools ?? DEFAULT_TOOLS).some((t) => NEEDS[kindOf(a)].includes(t.trim()))) errs.push(`case ${c?.id}: tools must list ${NEEDS[kindOf(a)].join(' or ')}`);
    const k = String(c?.check ?? '');
    if (!k.startsWith(CHECKS) || k.split('/').includes('..') || !k.endsWith('.mjs') || !plainFile(path.join(root, k)) || !inRepo(root, path.join(root, k))) errs.push(`case ${c?.id}: a check script under ${CHECKS}`);
    if (c?.runs !== undefined && !runsOk(c.runs)) errs.push(`case ${c?.id}: runs from 3 to 5`);
  }
  if (spec?.runs !== undefined && !runsOk(spec.runs)) errs.push('runs from 3 to 5');
  if (PRIVATE.test(text)) errs.push('it holds private data: a secret, a session id, an email address or an absolute path');
  return errs;
}

function extrasOf(root, dir) {
  const out = [];
  const walk = (d) => { for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (e.isFile() && !/^SKILL\.md(\.draft)?$/.test(p.slice(dir.length + 1))) out.push({ rel: p, body: fs.readFileSync(path.join(root, p)) }); } };
  if (fs.lstatSync(path.join(root, dir), { throwIfNoEntry: false })?.isDirectory()) walk(dir);
  return out.sort((x, y) => (x.rel < y.rel ? -1 : 1));
}

export function describe(root, commit, artifact) {
  const live = artifact.replace(/\.draft$/, '');
  const kind = kindOf(live);
  const draft = artifact !== live;
  if (!draft && !committed(root, commit, artifact)) throw new Error(`${artifact} must be committed and unchanged: a live artifact runs as the commit holds it`);
  const text = draft ? fs.readFileSync(path.join(root, artifact), 'utf8') : blob(root, commit, artifact).stdout.toString('utf8');
  const named = (text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '').match(/^name:[ \t]*["']?([^"'\r\n]+?)["']?[ \t]*$/m)?.[1];
  const name = kind === 'skill' ? named || live.split('/')[2] : kind === 'agent' ? named || path.basename(live, '.md') : null;
  const change = draft && git(root, 'cat-file', '-e', `${commit}:${live}`).status === 0;
  const extras = kind === 'skill' && draft ? extrasOf(root, path.posix.dirname(live)) : [];
  return { live, kind, name, text, draft, change, extras };
}

export function casesFor(root, a) {
  if (!HOMES.test(a) || a.split('/').includes('..')) throw new Error('cases takes the path of a skill, agent or rule file under .claude/, a draft or live');
  if (!plainFile(path.join(root, a)) || !inRepo(root, path.join(root, a))) throw new Error(`not a plain file in the repo: ${a}`);
  const live = a.replace(/\.draft$/, '');
  const name = kindOf(live) === 'skill' ? live.split('/')[2] : path.posix.basename(live, '.md');
  return `Tailor: write only the cases for ${a}, a ${kindOf(live)}: step 5 below, in ${MAP}/evals/${name}.json, then step 6. Make no draft, and change no artifact.`;
}

function load(root, name) {
  if (!/^[\w.-]+$/.test(String(name ?? ''))) throw new Error(`a name of letters, digits, dots and dashes: ${name}`);
  const commit = git(root, 'rev-parse', '--verify', '-q', 'HEAD^{commit}').stdout.trim();
  if (!commit) throw new Error('the repo has no commit yet');
  const file = casesFile(root, name);
  const rel = path.relative(root, file).split(path.sep).join('/');
  if (!plainFile(file) || !inRepo(root, file)) throw new Error(`no case file at ${rel} (a plain file, not a link)`);
  if (!committed(root, commit, rel)) throw new Error(`${rel} must be committed and unchanged since: only what a commit has seen runs`);
  const text = blob(root, commit, rel).stdout.toString('utf8');
  let spec;
  try { spec = JSON.parse(text); } catch { throw new Error(`${rel} is not JSON`); }
  const errs = validate(root, spec, text);
  if (errs.length) throw new Error(`the case file needs: ${errs.join('; ')}`);
  const checks = {};
  for (const k of [...new Set(spec.cases.map((c) => c.check))].sort()) {
    if (!committed(root, commit, k)) throw new Error(`${k} must be committed and unchanged since: only what a commit has seen runs`);
    checks[k] = blob(root, commit, k).stdout.toString('utf8');
  }
  const info = describe(root, commit, spec.artifact);
  const h = crypto.createHash('sha256').update(`${commit}\0`).update(info.text);
  for (const e of info.extras) h.update(`\0${e.rel}\0`).update(e.body);
  return { spec, info, commit, checks, rel, hash: h.digest('hex').slice(0, 12), runs: (c) => c.runs ?? spec.runs ?? 3 };
}

const POWER = { permissionMode: 'permissionMode, so its sessions may skip permission prompts', hooks: 'hooks, commands that run as you on Claude Code\'s events',
  mcpServers: 'mcpServers, servers its sessions start', 'allowed-tools': 'allowed-tools, what it runs without asking', memory: 'a memory other than project or local, so its notes are written outside the repo (memory: user is your home folder)',
  odd: 'a top-level line that is not a plain key, or front matter that cannot be read as plain lines, which can spell any power unseen' };
const quote = (t) => t.split(/\r?\n/).map((l) => `  | ${l}`).join('\n');
export function show(root, name, self = fileURLToPath(import.meta.url)) {
  const { spec, info, checks, hash, runs } = load(root, name);
  const fm = info.text.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  const bangs = commandLines(info.text);
  const sessions = spec.cases.reduce((s, c) => s + runs(c) * 2, 0);
  return visible([`Trial of ${spec.artifact} (${info.kind}${info.name ? ` "${info.name}"` : ''}): "with" ${info.draft ? 'has the draft in place' : 'has it as the commit holds it'}, "without" ${info.change ? 'has the file as the commit holds it' : info.draft ? 'has nothing there' : 'has it removed'}.`,
    `${sessions} sessions, each in its own copy of the last commit outside the repo, as claude -p with acceptEdits, only the case's tools, project settings only, every hook off, no MCP server and no transcript kept. Each one costs usage. Each case's check script decides a pass.`,
    fm ? `Its front matter:\n${fm.split(/\r?\n/).map((l) => `  ${l}`).join('\n')}` : 'It has no front matter.',
    ...(info.kind === 'rule' ? [] : powersIn(info.kind, info.text).map((k) => `Warning: it sets ${POWER[k]}. "with" runs that way, and promoting it keeps it.`)),
    bangs.length ? `Its command lines:\n${bangs.map((l) => `  ${l.trim()}`).join('\n')}` : 'It runs no command lines.',
    `Its whole text, which "with" runs:\n${quote(info.text)}`,
    ...(info.extras.length ? [`Files beside it, which "with" adds: ${info.extras.map((e) => inline(e.rel)).join(', ')}`, ...info.extras.map((e) => (e.body.includes(0) ? `The file ${inline(e.rel)} is binary (${e.body.length} bytes), so it is not shown.` : `The file ${inline(e.rel)}:\n${quote(e.body.toString('utf8'))}`))] : []),
    ...spec.cases.map((c) => `- case ${c.id} (${c.use === false ? 'should not be used' : 'should be used'}), ${runs(c)} run(s) per arm\n  prompt:\n${quote(c.prompt)}\n  tools: ${(c.tools ?? DEFAULT_TOOLS).join(', ')}${[...new Set((c.tools ?? []).map((t) => /^(Bash|PowerShell)(?:\([\s:]*(?:\*.*)?\))?$/.exec(t.trim())?.[1]).filter(Boolean))].map((s) => `\n  ${s} with no pattern: its sessions may run any command as you, outside the copy too.`).join('')}\n  check: ${inline(c.check)}`),
    ...Object.entries(checks).map(([k, t]) => `The check script ${inline(k)}, which runs with node on each session's work:\n${quote(t)}`),
    'To run it, type this line yourself; the ! runs it in your shell, so no model starts it:',
    `! node "${self.split(path.sep).join('/')}" run ${name} ${hash}`].join('\n'));
}

export function start(root, name, hash, self = fileURLToPath(import.meta.url)) {
  const { hash: now } = load(root, name);
  if (hash !== now) throw new Error(`the hash ${hash || '(none)'} is not this case file and artifact as they are now: type /second-brain:tailor show ${name} again`);
  const lock = take(root);
  const c = spawn(process.execPath, [self, 'exec', name, hash, String(process.pid)], { cwd: root, detached: true, stdio: 'ignore', windowsHide: true, env: unlinked() });
  fs.writeFileSync(lock, String(c.pid));
  c.unref();
  return `The trial of ${name} started. Its verdict lands in ${MAP}/.trial/${name}.json when it ends, and /map-review shows it.`;
}

const FILE_TOOLS = ['Read', 'Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'Glob', 'Grep'];
export const childArgs = (prompt, tools) => {
  const allowed = tools.filter((t) => !FILE_TOOLS.includes(t.replace(/\(.*$/s, '').trim()));
  return ['-p', prompt, '--output-format', 'json', '--permission-mode', 'acceptEdits', '--setting-sources', 'project,local', '--no-session-persistence',
    '--settings', JSON.stringify({ disableAllHooks: true }), '--strict-mcp-config', '--tools', ...new Set(tools.map((t) => t.replace(/\(.*$/s, '').trim())), ...(allowed.length ? ['--allowedTools', ...allowed] : [])];
};
const LINKS = /^(CLAUDECODE|CLAUDE_PID|CLAUDE_EFFORT|CLAUDE_CODE_(ENTRYPOINT|SESSION_\w+|BRIDGE_\w+|CHILD_\w+|MESSAGING_\w+))$/i;
const unlinked = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !LINKS.test(k)));
const KEEP = /^(PATH|PATHEXT|SYSTEMROOT|SYSTEMDRIVE|WINDIR|COMSPEC|HOME|USERPROFILE|HOMEDRIVE|HOMEPATH|APPDATA|LOCALAPPDATA|PROGRAMDATA|PROGRAMFILES|PROGRAMFILES\(X86\)|TEMP|TMP|TMPDIR|LANG|LANGUAGE|LC_\w+|TZ|TERM|SHELL|USER|USERNAME|LOGNAME|XDG_\w+|(HTTPS?|ALL|NO)_PROXY|NODE_EXTRA_CA_CERTS|SSL_CERT_(FILE|DIR)|ANTHROPIC_\w+|CLAUDE_CONFIG_DIR|CLAUDE_CODE_\w+|DISABLE_\w+)$/i;
const on = (v) => Boolean(v) && !/^(0|false)$/i.test(v);
const cloud = (k) => (on(process.env.CLAUDE_CODE_USE_BEDROCK) && /^AWS_/i.test(k)) || (on(process.env.CLAUDE_CODE_USE_VERTEX) && /^(GOOGLE_|CLOUD_ML_|VERTEX_)/i.test(k));
export const childEnv = () => Object.fromEntries(Object.entries(unlinked()).filter(([k]) => KEEP.test(k) || cloud(k)));
const checkEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(PATH|PATHEXT|SYSTEMROOT|WINDIR|COMSPEC|HOME|USERPROFILE|TEMP|TMP|TMPDIR|LANG|LC_ALL)$/i.test(k)));

const GIT_COPY = ['-c', 'user.name=trial', '-c', 'user.email=trial@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=.git/no-hooks', '-c', 'core.autocrlf=false'];
const commit = (dir) => { for (const a of [['add', '-A', '-f'], ['commit', '-qm', 'trial copy', '--allow-empty']]) { const r = git(dir, ...GIT_COPY, ...a); if (r.status !== 0) throw new Error(`git ${a[0]} failed in a copy: ${String(r.stderr).trim()}`); } };
export function copyHead(root, commitId, to) {
  const tree = git(root, 'ls-tree', '-r', '-z', commitId).stdout.split('\0').filter(Boolean).map((l) => { const t = l.indexOf('\t'); const [mode, type, oid] = l.slice(0, t).split(' '); return { mode, type, oid, p: l.slice(t + 1) }; })
    .filter((e) => e.type === 'blob' && e.mode !== '120000' && !`${e.p}/`.startsWith(`${MAP}/evals/`) && !`${e.p}/`.startsWith(`${MAP}/drafts/`) && !/[\\:]/.test(e.p) && !e.p.split('/').some((s) => s === '..' || s.toLowerCase() === '.git'));
  const out = spawnSync(exe('git'), ['cat-file', '--batch'], { cwd: root, input: tree.map((e) => e.oid).join('\n') + '\n', maxBuffer: 1 << 30, windowsHide: true }).stdout;
  let at = 0;
  for (const e of tree) {
    const nl = out.indexOf(10, at);
    const size = Number(out.toString('latin1', at, nl).split(' ')[2]);
    const body = out.subarray(nl + 1, nl + 1 + size);
    if (body.length !== size) throw new Error(`git cat-file could not read ${e.p} in a copy`);
    at = nl + 1 + size + 1;
    fs.mkdirSync(path.dirname(path.join(to, e.p)), { recursive: true });
    fs.writeFileSync(path.join(to, e.p), body, { mode: e.mode === '100755' ? 0o755 : 0o644 });
  }
  fs.mkdirSync(to, { recursive: true });
  const r = git(to, ...GIT_COPY, 'init', '-q');
  if (r.status !== 0) throw new Error(`git init failed in a copy: ${String(r.stderr).trim()}`);
  commit(to);
}

export function place(copy, info, arm) {
  const live = path.join(copy, info.live);
  fs.rmSync(`${live}.draft`, { force: true });
  if (arm === 'with' && info.draft) {
    for (const e of info.extras) { fs.mkdirSync(path.dirname(path.join(copy, e.rel)), { recursive: true }); fs.writeFileSync(path.join(copy, e.rel), e.body); }
    fs.mkdirSync(path.dirname(live), { recursive: true });
    fs.writeFileSync(live, info.text);
  } else if (arm === 'without' && !info.change) {
    if (info.kind === 'skill' && info.draft) fs.rmSync(path.dirname(live), { recursive: true, force: true });
    else fs.rmSync(live, { force: true });
  }
  commit(copy);
}

function session(cwd, prompt, tools) {
  const stub = process.env.SECOND_BRAIN_TRIAL_CLAUDE;
  const [cmd, args] = stub ? [process.execPath, [stub, ...childArgs(prompt, tools)]] : [exe('claude'), childArgs(prompt, tools)];
  return new Promise((done, fail) => {
    let out = '';
    let killed = false;
    const c = spawn(cmd, args, { cwd, env: childEnv(), stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
    c.stdout.on('data', (d) => { if (out.length < 1 << 22) out += d; });
    const stop = setTimeout(() => { killed = true; c.kill(); }, 900_000);
    c.on('error', (e) => { clearTimeout(stop); fail({ why: `claude could not be started (${e.code}). On Windows, an npm install puts only claude.cmd on the PATH, which a trial cannot start` }); });
    c.on('close', (code) => {
      clearTimeout(stop);
      let r = null;
      try { r = JSON.parse(out); } catch {}
      done(!killed && code === 0 && r?.type === 'result' && r.is_error === false);
    });
  });
}

function forget(copy) {
  try {
    const dir = path.join(configDir(), 'projects', fs.realpathSync.native(copy).replace(/[^A-Za-z0-9]/g, '-'));
    if (!fs.readdirSync(dir, { recursive: true }).some((f) => String(f).endsWith('.jsonl'))) fs.rmSync(dir, { recursive: true, force: true });
  } catch {}
}

const judged = (text, copy) => spawnSync(process.execPath, ['--input-type=module', '-'], { cwd: copy, input: text, env: checkEnv(), timeout: 120_000, windowsHide: true }).status === 0;

export function verdict(rows, failed = 0) {
  if (failed || rows.some((r) => !r.use && r.without < r.runs)) return 'not judged';
  if (rows.some((r) => !r.use && r.with < r.runs)) return 'hurts';
  const margin = (r) => Math.ceil(r.runs / 2);
  const better = rows.some((r) => r.with - r.without >= margin(r));
  const worse = rows.some((r) => r.without - r.with >= margin(r));
  return better && worse ? 'mixed' : better ? 'helps' : worse ? 'hurts' : 'adds nothing';
}

function put(root, files) {
  const dir = path.join(root, MAP, '.trial');
  if (!inRepo(root, dir)) throw new Error(`${MAP}/.trial is a link out of the repo`);
  fs.mkdirSync(dir, { recursive: true });
  for (const [f, body] of [['.gitignore', '*\n'], ...files]) { const p = path.join(dir, f); fs.rmSync(p, { force: true }); fs.writeFileSync(p, body, { flag: 'wx' }); }
  return dir;
}
export function record(root, name, out) {
  const text = `${JSON.stringify(out, null, 1)}\n`;
  if (PRIVATE.test(text)) throw new Error('the verdict would hold private data');
  put(root, [[`${name}.json`, text]]);
}

const RUNNING = 'another trial is running in this repo: type the line again once its verdict lands';
const lockOf = (root) => path.join(gitDir(root), 'second-brain-trial.lock');
function holder(root) {
  let pid = 0;
  try { pid = Number(fs.readFileSync(lockOf(root), 'utf8')); } catch {}
  try { return pid > 0 && process.kill(pid, 0) ? pid : 0; } catch (e) { return e.code === 'EPERM' ? pid : 0; }
}
function take(root) {
  const lock = lockOf(root);
  if (!holder(root)) fs.rmSync(lock, { force: true });
  try { fs.writeFileSync(lock, String(process.pid), { flag: 'wx' }); } catch { throw new Error(RUNNING); }
  return lock;
}

const clear = (dir) => { try { for (const e of fs.readdirSync(dir)) try { fs.rmSync(path.join(dir, e), { recursive: true, force: true }); } catch {} fs.rmSync(dir, { recursive: true, force: true }); return true; } catch (e) { return e.code === 'ENOENT'; } };

export async function exec(root, name, hash, token) {
  const t = load(root, name);
  if (hash !== t.hash) throw new Error('the case file or the artifact changed after the run started');
  const hashOf = (rel, body) => spawnSync(exe('git'), ['hash-object', '--stdin', `--path=${rel}`], { cwd: root, input: body, encoding: 'utf8', windowsHide: true }).stdout.trim();
  const at = (rel) => git(root, 'rev-parse', `${t.commit}:${rel}`).stdout.trim();
  const artifactBlob = hashOf(t.spec.artifact, t.info.text);
  const casesBlob = at(t.rel);
  const blobs = { [t.spec.artifact]: artifactBlob, [t.rel]: casesBlob, ...Object.fromEntries(Object.keys(t.checks).map((k) => [k, at(k)])), ...Object.fromEntries(t.info.extras.map((e) => [e.rel, hashOf(e.rel, e.body)])) };
  let held = '';
  try { held = fs.readFileSync(lockOf(root), 'utf8'); } catch {}
  const lock = token && [token, String(process.pid)].includes(held) ? lockOf(root) : take(root);
  const jobs = ['with', 'without'].flatMap((arm) => t.spec.cases.flatMap((c) => Array.from({ length: t.runs(c) }, () => ({ arm, c }))));
  const pass = {};
  const left = [];
  let failed = 0;
  let why;
  for (const { arm, c } of jobs) {
    let copy = null;
    try {
      copy = fs.mkdtempSync(path.join(os.tmpdir(), 'second-brain-trial-'));
      if (inRepo(root, copy)) throw new Error('the temporary folder lies inside the repo');
      copyHead(root, t.commit, copy);
      place(copy, t.info, arm);
      if (!(await session(copy, c.prompt, c.tools ?? DEFAULT_TOOLS))) { failed++; continue; }
      if (judged(t.checks[c.check], copy)) pass[`${c.id}\0${arm}`] = (pass[`${c.id}\0${arm}`] ?? 0) + 1;
    } catch (e) { failed++; why ??= e.why; } finally {
      if (copy) forget(copy);
      if (copy && !clear(copy)) {
        await new Promise((ok) => setTimeout(ok, 1000));
        if (!clear(copy)) left.push(path.basename(copy));
      }
    }
  }
  const rows = t.spec.cases.map((c) => ({ id: c.id, use: c.use !== false, runs: t.runs(c), with: pass[`${c.id}\0with`] ?? 0, without: pass[`${c.id}\0without`] ?? 0 }));
  const out = { artifact: t.spec.artifact, kind: t.info.kind, hash, artifactBlob, casesBlob, blobs, date: new Date().toISOString().slice(0, 10), failed, ...(why && { why }), ...(left.length && { copiesLeft: left }), cases: rows, verdict: verdict(rows, failed) };
  record(root, name, out);
  fs.rmSync(lock, { force: true });
  return out;
}

const HOME = { skill: (n) => [`.claude/skills/${n}/SKILL.md.draft`, 'SKILL.md'], agent: (n) => [`.claude/agents/${n}.md.draft`, 'agent.md'], rule: (n) => [`.claude/rules/${n}.md.draft`, 'rule.md'] };
export function draft(root, name, kind) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(String(name))) throw new Error(`a name of lowercase letters, digits and dashes: ${name}`);
  if (!HOME[kind]) throw new Error('the kind is skill, agent or rule');
  const src = path.join(root, MAP, 'drafts', name);
  if (!fs.lstatSync(src, { throwIfNoEntry: false })?.isDirectory() || !inRepo(root, src)) throw new Error(`no folder ${MAP}/drafts/${name} (a plain folder, not a link)`);
  const [target, main] = HOME[kind](name);
  const names = fs.readdirSync(src);
  if (!names.includes(main) || !plainFile(path.join(src, main))) throw new Error(`no ${MAP}/drafts/${name}/${main}, by that exact name`);
  const beside = kind === 'skill' ? names.filter((f) => f !== main) : [];
  const odd = beside.find((f) => f.toLowerCase() === main.toLowerCase() || /\.draft$/i.test(f));
  if (odd) throw new Error(`a file beside ${main} may not be named ${odd}`);
  const text = fs.readFileSync(path.join(src, main), 'utf8');
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  for (const k of kind === 'rule' ? ['paths'] : kind === 'agent' ? ['name', 'description', 'tools'] : ['name', 'description']) if (!new RegExp(`^${k}:[ \\t]*(?:\\S|\\r?\\n[ \\t]*-[ \\t]+\\S)`, 'm').test(fm)) throw new Error(`the front matter needs ${k}`);
  if (unread(text)) throw new Error('the front matter cannot be read as plain lines: start each key at the line\'s start, and close with a line that is only ---');
  if (kind !== 'rule' && fm.match(/^name:[ \t]*["']?([^"'\r\n]+?)["']?[ \t]*$/m)?.[1] !== name) throw new Error(`the front matter's name must be ${name}`);
  const files = [[path.join(src, main), target], ...beside.map((f) => [path.join(src, f), `.claude/skills/${name}/${f}`])];
  for (const [from, to] of files) {
    if (!plainFile(from)) throw new Error(`not a plain file: ${path.basename(from)}`);
    if (PRIVATE.test(fs.readFileSync(from, 'utf8'))) throw new Error(`${path.basename(from)} holds private data`);
    if (!inRepo(root, path.join(root, to))) throw new Error(`${to} resolves outside the repo`);
    if (fs.existsSync(path.join(root, to)) || fs.existsSync(path.join(root, to.replace(/\.draft$/, '')))) throw new Error(`${to} or its live file exists; nothing is overwritten`);
  }
  for (const [from, to] of files) {
    fs.mkdirSync(path.dirname(path.join(root, to)), { recursive: true });
    fs.writeFileSync(path.join(root, to), fs.readFileSync(from), { flag: 'wx' });
  }
  fs.rmSync(src, { recursive: true, force: true });
  return files.map(([, to]) => to);
}

if (path.basename(process.argv[1] ?? '') === 'trial.mjs') {
  const [cmd, ...rest] = process.argv.slice(2);
  const root = toplevel(process.cwd());
  try {
    if (cmd === 'cli') {
      const words = process.stdin.isTTY ? '' : fs.readFileSync(0, 'utf8').trim();
      const m = /^show\s+(\S+)$/.exec(words);
      const c = /^cases\s+(\S+)$/.exec(words);
      const guide = () => fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'tailor', 'guidelines.md'), 'utf8');
      if (m) console.log(show(root, m[1]));
      else if (/^run\b/.test(words)) console.log('A trial starts only from the line that /second-brain:tailor show <name> prints, typed by you with its ! at the start.');
      else if (c) console.log(`${casesFor(root, c[1])}\n\n${guide()}`);
      else if (/^cases\b/.test(words)) console.log('Use: /second-brain:tailor cases <the path of a skill, agent or rule file under .claude/, a draft or live>');
      else console.log(`Tailor: make one agent, skill or path rule for a gap this repo shows. Follow the steps below.\n\n${guide()}`);
    } else if (cmd === 'run') console.log(start(root, rest[0], rest[1]));
    else if (cmd === 'exec') {
      try { await exec(root, rest[0], rest[1], rest[2]); } catch (e) {
        if (e.message !== RUNNING && /^[\w.-]+$/.test(String(rest[0] ?? ''))) try { record(root, rest[0], { date: new Date().toISOString().slice(0, 10), verdict: 'not judged', stopped: true }); } catch {}
        throw e;
      }
    } else if (cmd === 'draft') console.log(`Written, as drafts: ${draft(root, rest[0], rest[1]).join(', ')}`);
    else throw new Error('use: trial.mjs cli (words on stdin) | run <name> <hash> | draft <name> <skill|agent|rule>');
  } catch (e) {
    console.log(`The trial stopped: ${inline(e.message)}`);
    process.exitCode = cmd === 'cli' ? 0 : 1;
  }
}

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..', '..', '..', '..');
const git = (...a) => spawnSync('git', a, { cwd: ROOT, encoding: 'buffer', maxBuffer: 1 << 28 });
const BASE = '143528b0';
const old = (f) => { const x = git('show', `${f.startsWith('plugin/test/') ? BASE : 'v2.7.0'}:${f}`); return x.status === 0 ? x.stdout : null; };
const files = git('ls-files', '--', 'plugin', 'README.md').stdout.toString().split('\n').filter(Boolean);
const ALLOW = [/proposed: dream/, /origin: dream/, /[Pp]roposed by a dream/, /dreamLeft/, /dream\.lock/, /\.dream-run/, /undone/i,
  /a 2\.7\.0 dream stopped before it finished; see the README's "From 2\.7"/, /D-2 key shapes|Q-14 PRIVATE/];
const BENCH = /^plugin\/test\/bench(prep)?\.mjs$/;

export function d() {
  const readme = git('show', 'HEAD:README.md').stdout.toString('utf8').split('\n');
  const a = readme.indexOf('## From 2.7'), b = readme.findIndex((l, i) => i > a && l.startsWith('## '));
  const bad = [];
  for (const f of files) {
    const buf = git('show', `HEAD:${f}`).stdout;
    const prev = old(f), same = prev?.equals(buf);
    const was = new Set((prev?.toString('utf8') ?? '').split('\n'));
    const test = f.startsWith('plugin/test/') && !f.startsWith('plugin/test/earlier/');
    buf.toString('utf8').split('\n').forEach((l, i) => {
      if (test && was.has(l)) return;
      const n = l.replace(/\\/g, '').replace(/\[ \\?t\]\*/g, ' ').replace(/\[ t\]\*/g, ' ');
      const absent = test && (/!\/[^/]*(dream|Dreams)|!out\.includes\('\.gitattributes'\)|not: '\.gitattributes'|doesNotMatch/.test(l) || /lastDream/.test(l));
      const inFrom = f === 'README.md' && i > a && i < b;
      const early = f.startsWith('plugin/test/earlier/');
      if (/dream/i.test(l) && !same && !inFrom && !early && !BENCH.test(f) && !absent && !ALLOW.some((re) => re.test(n))) bad.push(`${f}:${i + 1}: ${l.trim().slice(0, 140)}`);
      if (/gitattributes|merge=union/.test(l) && !inFrom && !early && !absent) bad.push(`${f}:${i + 1} (gitattributes): ${l.trim().slice(0, 140)}`);
    });
  }
  return bad;
}

if (process.argv[2] === 'd') { const bad = d(); console.log(bad.join('\n')); console.log(bad.length ? `(d) fails: ${bad.length} lines` : '(d) passes'); process.exitCode = bad.length ? 1 : 0; }

if (!process.env.B16_BASE) throw new Error('set B16_BASE to a folder outside the home folder');
const OLD = path.join(process.env.B16_BASE, 'old');
const NEW = path.join(ROOT, 'plugin');
const NODE = process.execPath;
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^CLAUDE/i.test(k)));
const sh = (cwd, cmd, args, env = {}, input) => spawnSync(cmd, args, { cwd, encoding: 'utf8', input, env: { ...clean, ...env } });
const sha = (p) => { try { return fs.readFileSync(p).toString('base64'); } catch { return null; } };

function oldPlugin() {
  if (fs.existsSync(OLD)) return;
  fs.mkdirSync(OLD, { recursive: true });
  const tar = git('archive', '--format=tar', 'v2.7.0', 'plugin').stdout;
  spawnSync('tar', ['-x', '-C', OLD], { input: tar });
}

export async function e() {
  oldPlugin();
  const out = [];
  const src = (p) => fs.readFileSync(p, 'utf8').split('\n');
  const oldLines = new Set(src(path.join(OLD, 'plugin', 'scripts', 'dream.mjs')));
  const t = src(path.join(NEW, 'scripts', 'trial.mjs'));
  const a = t.findIndex((l) => l.startsWith('export const PRIVATE = ')), b = t.findIndex((l, i) => i > a && l === '};');
  const moved = t.slice(a, b + 1).filter((l) => !oldLines.has(l));
  if (moved.length) out.push(`moved text differs from 2.7.0: ${moved.join(' | ').slice(0, 300)}`);
  const O = await import(pathToFileURL(path.join(OLD, 'plugin', 'scripts', 'dream.mjs')).href);
  const N = await import(pathToFileURL(path.join(NEW, 'scripts', 'trial.mjs')).href);
  const strings = ['Ask team@corp.io', 'Pin react@18.3.1', 'see /Users/alice/x', 'C:\\Users\\a\\x', 'session_01HQ8ZK3XJ5V9N2B7C4D6E8F0G', 'plain text', 'sk_live_51HxYzAbCdEfGhIjKl', 'GET /users/:id'];
  for (const s of strings) if (O.PRIVATE.test(s) !== N.PRIVATE.test(s)) out.push(`PRIVATE differs on ${s}`);
  const fms = ['---\nname: x\n---\nbody\n', '---\nname: x\nhooks:\n  Stop: []\npermissionMode: plan\n---\n', '---\nname: x\nallowed-tools: Bash(*)\nmemory: user\n---\n',
    '---\nname: x\nmemory: project\nmcpServers: {}\n---\n', '---\nname: x\n weird line\n---\n', 'no front matter\n', '---  \r\nname: x\r\nmemory: "local"\r\n---\r\n'];
  for (const kind of ['skill', 'agent', 'rule']) for (const f of fms) if (JSON.stringify(O.powersIn(kind, f)) !== JSON.stringify(N.powersIn(kind, f))) out.push(`powersIn differs: ${kind} ${JSON.stringify(f)}`);
  const docs = ['a\n```!\nnode x\n```\nb', 'run !`git status` now', 'open !`multi\nline` end', '```bash\nls\n```', 'plain'];
  for (const d of docs) for (const fences of [false, true]) if (JSON.stringify(O.commandLines(d, fences)) !== JSON.stringify(N.commandLines(d, fences))) out.push(`commandLines differs: ${JSON.stringify(d)} ${fences}`);
  for (const f of ['skills/tailor/SKILL.md', 'skills/tailor/guidelines.md']) if (sha(path.join(OLD, 'plugin', f)) !== sha(path.join(NEW, f))) out.push(`${f} changed`);
  return out;
}

const DUE = "A dream is due for this project's team memory. After the person's current task, say so, then start the second-brain:dream skill unless they decline.";
const ENTRY = '\n### buttons\n> Buttons use the accent colour.\n\n- id: buttons-accent\n- proposed: dream 2026-12-01\n- source: the lead developer, 2026-12-01\n- when: ["ui"]\n';
function fixture(name, plugin) {
  const r = path.join(process.env.B16_BASE, 'fx', name);
  fs.rmSync(r, { recursive: true, force: true });
  fs.mkdirSync(r, { recursive: true });
  const g = (...a) => { const x = sh(r, 'git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a]); if (x.status) throw new Error(x.stderr); };
  g('init', '-q');
  fs.writeFileSync(path.join(r, 'README.md'), '# r\n');
  g('add', '-A'); g('commit', '-qm', 'base');
  const setup = sh(r, NODE, [path.join(plugin, 'scripts', 'hook.mjs'), 'setup'], { CLAUDE_PROJECT_DIR: r, CLAUDE_CONFIG_DIR: path.join(r, '..', `${name}-cfg`) });
  return { r, g, setup: setup.stdout };
}
const snap = (r) => { const m = {}; const w = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === '.git') continue; const p = path.join(d, e.name); if (e.isDirectory()) w(p); else m[path.relative(r, p).replace(/\\/g, '/')] = sha(p); } }; w(r); return m; };

export async function fg() {
  oldPlugin();
  const P = { old: path.join(OLD, 'plugin'), new: NEW };
  const { repoKey } = await import(pathToFileURL(path.join(NEW, 'scripts', 'map.mjs')).href);
  const out = [];
  const res = {};
  for (const v of ['old', 'new']) {
    const { r, g } = fixture(`f-${v}`, P.old);
    fs.appendFileSync(path.join(r, '.project-map', 'decisions.md'), ENTRY);
    g('add', '-A'); g('commit', '-qm', 'setup by 2.7.0');
    const data = path.join(process.env.B16_BASE, 'fx', `f-${v}-data`);
    const tdir = path.join(process.env.B16_BASE, 'fx', `f-${v}-t`);
    fs.rmSync(data, { recursive: true, force: true }); fs.rmSync(tdir, { recursive: true, force: true });
    fs.mkdirSync(tdir, { recursive: true });
    for (let k = 0; k < 10; k++) fs.writeFileSync(path.join(tdir, `s${k}.jsonl`), '{}\n');
    const sd = path.join(data, 'repos', repoKey(r));
    fs.mkdirSync(sd, { recursive: true });
    fs.writeFileSync(path.join(sd, 'dirs.log'), `${tdir}\n`);
    fs.writeFileSync(path.join(sd, 'state.json'), JSON.stringify({ seen: {}, lastDream: '2026-12-01T10:00:00.000Z' }));
    const env = { CLAUDE_PROJECT_DIR: r, CLAUDE_PLUGIN_DATA: data, CLAUDE_CODE_ENTRYPOINT: 'cli' };
    const hook = (sub, input) => sh(r, NODE, [path.join(P[v], 'scripts', 'hook.mjs'), sub], env, JSON.stringify({ session_id: `f-${v}`, cwd: r, ...input }));
    const start = () => JSON.parse(hook('session-start', { source: 'startup', transcript_path: path.join(tdir, 'now.jsonl') }).stdout || '{}');
    const st = start();
    const read = hook('read', { tool_input: { file_path: path.join(r, '.project-map', 'decisions.md') } }).stdout;
    const bash = hook('bash', { tool_input: { command: 'cat .project-map/decisions.md' }, tool_response: { stdout: fs.readFileSync(path.join(r, '.project-map', 'decisions.md'), 'utf8'), stderr: '', interrupted: false, isImage: false } }).stdout;
    const status = sh(r, NODE, [path.join(P[v], 'scripts', 'status.mjs'), data], env);
    fs.writeFileSync(path.join(sd, 'dream.lock'), r);
    const locked = start();
    fs.rmSync(path.join(sd, 'dream.lock'));
    fs.writeFileSync(path.join(sd, 'undone.txt'), 'Undone, because they changed during the dream: CLAUDE.md.\n');
    const undone = start();
    res[v] = { r, st, read, bash, status, locked, undone, ctx: st.hookSpecificOutput?.additionalContext ?? '', msg: st.systemMessage ?? '' };
  }
  const { old: o, new: n } = res;
  const oldMsg = o.msg.split('\n'), dueNote = oldMsg.filter((l) => l.startsWith('second-brain: a dream is due'));
  if (!o.ctx.endsWith(`\n${DUE}`) || dueNote.length !== 1) out.push('VOID: 2.7.0 printed no due line');
  if (n.ctx !== o.ctx.slice(0, -DUE.length - 1)) out.push('(f) context differs beyond the due line');
  if (n.msg !== oldMsg.filter((l) => !dueNote.includes(l)).join('\n')) out.push(`(f) systemMessage differs: ${JSON.stringify([o.msg, n.msg])}`);
  if (!n.read || n.read.replaceAll(n.r, '') !== o.read.replaceAll(o.r, '')) out.push(`(f) Read labels differ: ${JSON.stringify([o.read, n.read]).slice(0, 400)}`);
  if (!n.bash || n.bash.replaceAll(n.r, '') !== o.bash.replaceAll(o.r, '')) out.push('(f) Bash labels differ');
  const line = (s, re) => s.split('\n').find((l) => re.test(l)) ?? '';
  if (n.status.status !== 0 || /Dreams:/.test(n.status.stdout) || !/Proposed by a dream: 1\./.test(n.status.stdout) || !/Waiting for review: 1 proposed entry/.test(n.status.stdout)) out.push(`(f) status: ${n.status.stdout}`);
  if (line(n.status.stdout, /Team memory:/) !== line(o.status.stdout, /Team memory:/)) out.push('(f) status counts differ');
  if (!(n.locked.systemMessage ?? '').includes('second-brain: a 2.7.0 dream stopped before it finished; see the README\'s "From 2.7".') || /dream is due/.test(n.locked.systemMessage ?? '')) out.push('(f) lock note');
  if (!(n.undone.systemMessage ?? '').includes('Undone, because they changed during the dream: CLAUDE.md.') || !(o.undone.systemMessage ?? '').includes('Undone, because')) out.push('(f) undone note');
  const before = snap(n.r);
  const su = sh(n.r, NODE, [path.join(NEW, 'scripts', 'hook.mjs'), 'setup'], { CLAUDE_PROJECT_DIR: n.r, CLAUDE_CONFIG_DIR: path.join(n.r, '..', 'f-new-cfg') }).stdout;
  const after = snap(n.r);
  const changed = Object.keys(after).filter((k) => after[k] !== before[k]);
  if (JSON.stringify(changed) !== '[".project-map/README.md"]') out.push(`(f) setup changed ${JSON.stringify(changed)}`);
  if (!/Updated to this version's templates[^\n]*\(1\)[^\n]*\.project-map\/README\.md/.test(su) || /Differ from|For you/.test(su)) out.push(`(f) setup report: ${su}`);
  const fo = fixture('g-old', P.old), fn = fixture('g-new', P.new);
  const created = (s) => (/^Created \(\d+\): (.*)$/m.exec(s)?.[1] ?? '').split(', ');
  const want = created(fo.setup).filter((f) => !['.project-map/dreams.md', '.gitattributes'].includes(f));
  if (JSON.stringify(created(fn.setup)) !== JSON.stringify(want)) out.push(`(g) created ${JSON.stringify([created(fo.setup), created(fn.setup)])}`);
  const so = snap(fo.r), sn = snap(fn.r);
  for (const f of want) if (f !== '.project-map/README.md' && so[f] !== sn[f]) out.push(`(g) ${f} differs`);
  if (sn['.project-map/dreams.md'] || sn['.gitattributes']) out.push('(g) dreams.md or .gitattributes created');
  return out;
}

if (process.argv[2] === 'e' || process.argv[2] === 'fg') {
  const out = await (process.argv[2] === 'e' ? e() : fg());
  console.log(out.join('\n'));
  console.log(out.length ? `(${process.argv[2]}) fails` : `(${process.argv[2]}) passes`);
  process.exitCode = out.length ? 1 : 0;
}

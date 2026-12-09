import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawnSync } from 'node:child_process';
import { MAP, entries, foundIn, stateDir, loadState, knownDirs, localDate, toplevel, decode, dreamDate, reviewStep, git, exe, quoteOf, idsIn, utf16, inRepo, words, configDir, readMapFile, lastDream } from './map.mjs';
import { FILES } from './setup.mjs';

const RUN = `${MAP}/.dream-run`;
const MAX_SESSIONS = 30;
const MAX_BYTES = 5 << 20;
const PKG = ['package.json', 'pyproject.toml', 'Cargo.toml', 'go.mod', 'pom.xml', 'build.gradle'];
const STALE_LOCK_MS = 2 * 3600e3;
const enc = (p) => p.replace(/[^A-Za-z0-9]/g, '-');
const real = (p) => fs.realpathSync.native(p);
export const topic = (f) => f.endsWith('.md') && !['readme.md', 'dreams.md', 'steering.md', 'claude.md', 'claude.local.md', 'agents.md'].includes(f.toLowerCase());
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

const plain = (root, p) => {
  const rel = path.relative(root, p);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return false;
  let q = root;
  for (const s of rel.split(path.sep).slice(0, -1)) {
    q = path.join(q, s);
    const st = lstat(q);
    if (!st) return true;
    if (st.isSymbolicLink() || !st.isDirectory()) return false;
  }
  return true;
};
const scan = (root, d) => {
  const files = [];
  const links = [];
  const top = path.join(root, d);
  if (!lstat(top)?.isDirectory() || !plain(root, top) || !inRepo(root, top)) return { files, links };
  const walk = (rel) => { let es = []; try { es = fs.readdirSync(path.join(root, rel), { withFileTypes: true }); } catch { return; } for (const e of es) { const p = `${rel}/${e.name}`; if (p === RUN) continue; if (e.isSymbolicLink()) links.push(p); else if (e.isDirectory()) walk(p); else if (e.isFile()) files.push(p); } };
  walk(d);
  return { files, links };
};
const DIRS = ['.claude/rules', '.claude/skills', '.claude/agents', '.claude/commands', '.claude/output-styles', '.claude/hooks'];
const TOP = ['CLAUDE.md', 'CLAUDE.local.md', '.claude/CLAUDE.md', '.mcp.json'];
const SETTINGS = ['.claude/settings.json', '.claude/settings.local.json'];
const lstat = (p) => { try { return fs.lstatSync(p); } catch { return null; } };
const sha = (p) => { try { return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); } catch { return null; } };
const settingsNow = (root) => Object.fromEntries(SETTINGS.map((f) => [f, sha(path.join(root, f))]));
const mapFiles = (root) => scan(root, MAP).files.filter((p) => p.endsWith('.md')).sort();
const watched = (root) => [...new Set([...mapFiles(root), ...DIRS.flatMap((d) => scan(root, d).files), ...TOP.filter((f) => plain(root, path.join(root, f)) && lstat(path.join(root, f))?.isFile())])].sort();
const FOLDERS = [MAP, '.claude', ...DIRS];
const linkAt = (root, f) => plain(root, path.join(root, f)) && lstat(path.join(root, f))?.isSymbolicLink();
const links = (root) => Object.fromEntries([...FOLDERS.filter((f) => linkAt(root, f)), ...scan(root, MAP).links, ...DIRS.flatMap((d) => scan(root, d).links), ...TOP.filter((f) => linkAt(root, f))]
  .map((f) => [f, (() => { try { return fs.readlinkSync(path.join(root, f)); } catch { return ''; } })()]));
const watchable = (f) => typeof f === 'string' && !f.includes('\\') && !f.split('/').some((s) => !s || s === '.' || s === '..')
  && ((f.startsWith(`${MAP}/`) && f.endsWith('.md') && !f.startsWith(`${RUN}/`)) || DIRS.some((d) => f.startsWith(`${d}/`)) || TOP.includes(f));
const inside = (root, p) => plain(root, p) && !lstat(p)?.isSymbolicLink() && inRepo(root, path.dirname(p));
const watchedBy = (dirs) => (f) => (dirs ?? []).includes('.claude/hooks') || (f !== '.claude/hooks' && !f.startsWith('.claude/hooks/'));
function restore(root, dir, runDir, list, before, dirs) {
  const theirs = watchedBy(dirs);
  const snap = path.join(runDir, 'snapshot');
  const keep = new Set(list);
  const undone = path.join(dir, 'undone', stamp());
  const changed = [];
  const save = (f) => { const to = path.join(undone, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(path.join(root, f), to, { recursive: true }); };
  for (const [f, to] of Object.entries(links(root))) {
    if (!theirs(f) || before[f] === to) continue;
    fs.mkdirSync(path.dirname(path.join(undone, f)), { recursive: true });
    fs.writeFileSync(path.join(undone, `${f}.link`), `${to}\n`);
    fs.rmSync(path.join(root, f), { force: true });
    changed.push(`removed the link ${f}`);
  }
  for (const f of watched(root)) if (!keep.has(f) && theirs(f) && plain(root, path.join(root, f))) { save(f); fs.rmSync(path.join(root, f), { force: true }); changed.push(`removed ${f}`); }
  for (const f of list) {
    const p = path.join(root, f);
    if (!plain(root, p) || !inRepo(root, path.dirname(p))) { changed.push(`not restored ${f} (a link is on its path)`); continue; }
    const bytes = fs.readFileSync(path.join(snap, f));
    let link = false, now = null;
    try { link = fs.lstatSync(p).isSymbolicLink(); if (!link) now = fs.readFileSync(p); } catch {}
    if (now?.equals(bytes)) continue;
    if (!link && fs.existsSync(p)) save(f);
    fs.rmSync(p, { force: true, recursive: true });
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, bytes);
    changed.push(`restored ${f}`);
  }
  return { changed, undone: fs.existsSync(undone) ? undone : null };
}
const tell = (dir, s) => { if (s) fs.appendFileSync(path.join(dir, 'undone.txt'), `${s}\n`); return s; };
function record(root, dir, step) {
  const runDir = path.join(dir, 'run');
  const job = readJson(path.join(runDir, 'run.json'), null);
  if (!job) return { runDir, job: null, whole: false };
  if (job.root !== real(root)) throw new Error(`this dream was prepared in another worktree of this repo: run ${step} there`);
  const forged = !Array.isArray(job.watched) || !job.watched.every(watchable) || Object.keys(job.links ?? {}).some((f) => !FOLDERS.includes(f) && !watchable(f));
  const whole = !forged && fs.existsSync(path.join(runDir, 'snapshot')) && job.watched.every((f) => lstat(path.join(runDir, 'snapshot', f))?.isFile());
  return { runDir, job, whole, forged };
}
function ours(job, id) {
  if (!job?.id || id === undefined || job.id === id) return;
  if (id === null) throw new Error('finish needs the run id that prepare printed ("Run id: <id>"): run it as the dream skill says');
  throw new Error('this is not the run that was prepared for this dream: a newer dream took its lock over, so nothing of this one is applied, and the newer dream finishes on its own');
}
const dataOk = (root, data) => inRepo(path.join(configDir(), 'plugins', 'data'), data) && !inRepo(root, data);

function lock(dir, root) {
  const f = path.join(dir, 'dream.lock');
  fs.mkdirSync(dir, { recursive: true });
  try { fs.writeFileSync(f, real(root), { flag: 'wx' }); return; } catch (e) { if (e.code !== 'EEXIST') throw e; }
  if (Date.now() - fs.statSync(f).mtimeMs < STALE_LOCK_MS) throw new Error('another dream is running in this repo (or one stopped less than two hours ago: run abort)');
  const away = `${f}.${process.pid}.${Date.now()}`;
  try { fs.renameSync(f, away); } catch { throw new Error('another dream is running in this repo'); }
  if (Date.now() - fs.statSync(away).mtimeMs < STALE_LOCK_MS) { try { fs.renameSync(away, f); } catch {} throw new Error('another dream is running in this repo'); }
  fs.rmSync(away, { force: true });
  try { fs.writeFileSync(f, real(root), { flag: 'wx' }); } catch { throw new Error('another dream is running in this repo'); }
}
const unlock = (dir) => fs.rmSync(path.join(dir, 'dream.lock'), { force: true });

const parse = (l) => { try { return JSON.parse(l); } catch { return null; } };
const one = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => x.text ?? (typeof x.content === 'string' ? x.content : '')).join(' ') : '');
const CUT = / …\[cut at \d+ of \d+ characters\]$/;
const SDK = "[sdk-cli: not shown to be the person's] ";
const whole = (s, n) => { const t = one(s, Infinity); return t.length > n ? `${t.slice(0, n)} …[cut at ${n} of ${t.length} characters]` : t; };
const WRAPPER = /^<(command-(name|message|args)|local-command-[a-z]+|system-reminder|task-notification|persisted-output|bash-(input|stdout|stderr))>/;
export function tag(r, names = new Map(), rel = (s) => s) {
  if (!r || typeof r !== 'object') return [];
  const sdk = r.entrypoint === 'sdk-cli' ? SDK : '';
  if (r.type === 'user' && !r.isMeta && !r.isSidechain) {
    const c = r.message?.content;
    if (typeof c === 'string' || (Array.isArray(c) && c.some((x) => x?.type === 'text') && c.every((x) => x?.type === 'text' || x?.type === 'image'))) {
      const t = textOf(c);
      const typed = ['sdk', 'typed'].includes(r.promptSource) || r.origin?.kind === 'human';
      return typed && !WRAPPER.test(t.trimStart()) ? [`U: ${sdk}${whole(t, 4000)}`] : [];
    }
    if (!Array.isArray(c)) return [];
    return c.filter((x) => x?.type === 'tool_result').flatMap((x) => {
      const a = r.toolUseResult?.answers;
      if (names.get(x.tool_use_id) === 'AskUserQuestion' && a && typeof a === 'object' && !Array.isArray(a)) return Object.entries(a).map(([q, v]) => `Q: ${sdk}${whole(q, 300)} = ${whole(v, 300)}`);
      return [`R${x.is_error ? '!' : ''}: ${one(textOf(x.content) || x.content, 300)}`];
    });
  }
  if (r.type === 'assistant' && !r.isSidechain) {
    return (r.message?.content ?? []).flatMap((x) => {
      if (x?.type === 'text') return [`A: ${one(x.text, 600)}`];
      if (x?.type === 'tool_use') { const k = used(x)?.name; return [`T: ${x.name}${k ? ` ${one(k, 80)}` : ''} ${one(rel(JSON.stringify(x.input) ?? ''), 80)}`]; }
      return [];
    });
  }
  return [];
}
const MAP_FILE = /\.project-map[\\/]([\w.-]+\.md)\b/g;
export const mapReads = (x) => [...String((x.name === 'Read' ? x.input?.file_path : x.name === 'Bash' ? x.input?.command : '') ?? '').matchAll(MAP_FILE)].map((m) => m[1]);
const used = (x) => { const s = x?.name === 'Skill' && (x.input?.skill ?? x.input?.command); return s ? { kind: 'skill', name: String(s) }
  : /^(Agent|Task)$/.test(x?.name) && x.input?.subagent_type ? { kind: 'agent', name: String(x.input.subagent_type) } : null; };
export async function digestFrom(file, start, accept, skills = new Set(), end = Infinity, rel) {
  const lines = [];
  const names = new Map();
  const reads = new Set();
  const uses = [], fails = {};
  let open = [];
  let first = null, last = null, cwd = null, inDream = false, endId = null, shown = null;
  const input = fs.createReadStream(file, { start, ...(end !== Infinity && { end: end - 1 }), encoding: 'utf8' });
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  const use = (u, ends) => { const e = { ...u, after: false }; open = ends ? [e] : [...open, e]; uses.push(e); };
  const agentCalls = new Set();
  const touched = new Set();
  const mapAt = [];
  for await (const l of rl) {
    const r = parse(l);
    if (!r) continue;
    if (cwd === null && typeof r.cwd === 'string') { cwd = r.cwd; if (!accept(cwd)) break; }
    const content = Array.isArray(r.message?.content) ? r.message.content : [];
    const calls = r.type === 'assistant' ? content.filter((x) => x?.type === 'tool_use') : [];
    const cmd = r.type === 'user' && typeof r.message?.content === 'string' ? /<command-name>\/([^<\s]+)<\/command-name>/.exec(r.message.content)?.[1] : null;
    let t = tag(r, names, rel);
    const meta = r.type === 'user' && r.isMeta ? textOf(r.message?.content) : '';
    if (cmd === 'second-brain:dream' || calls.some((x) => used(x)?.name === 'second-brain:dream') || t.some((l) => /^U: (\[sdk-cli[^\]]*\] )?\/second-brain:dream(\s|$)/.test(l)) || /^Dream prepared: /m.test(meta)) { inDream = true; endId = null; continue; }
    if (inDream) {
      const fin = calls.find((x) => x.name === 'Bash' && /\bnode\b.*dream\.mjs["']?\s+(finish|abort)\b/.test(x.input?.command ?? ''));
      if (fin) endId = fin.id;
      else if (endId ? r.type === 'user' && content.some((x) => x?.type === 'tool_result' && x.tool_use_id === endId) : /^The dream stopped: /m.test(meta)) inDream = false;
      continue;
    }
    if (r.timestamp) { first ??= r.timestamp; last = r.timestamp; }
    if (cmd && (skills.has(cmd) || cmd.includes(':')) && !t.length) t = [`T: Skill ${one(cmd, 80)}`];
    const day = t.length && typeof r.timestamp === 'string' ? r.timestamp.slice(0, 10) : null;
    if (day) { if (day !== (shown ?? String(first).slice(0, 10))) lines.push(`D: ${day}`); shown = day; }
    const at = lines.length;
    let off = 0;
    if (r.type === 'assistant') for (const x of content) {
      if (x?.type === 'text') { off++; continue; }
      if (x?.type !== 'tool_use') continue;
      names.set(x.id, x.name);
      const read = mapReads(x);
      for (const f of read) reads.add(f);
      if (read.length && !r.isSidechain) mapAt.push({ idx: at + off, files: read });
      off++;
      const u = !r.isSidechain && used(x);
      if (u) { use({ ...u, via: 'call' }, true); if (u.kind === 'agent') agentCalls.add(x.id); }
      const fp = x.input?.file_path ?? x.input?.notebook_path;
      if (!r.isSidechain && /^(Read|Edit|Write|MultiEdit|NotebookEdit)$/.test(x.name) && typeof fp === 'string') touched.add(fp);
    }
    if (cmd && (skills.has(cmd) || cmd.includes(':'))) use({ kind: 'skill', name: cmd, via: 'typed' }, false);
    if (r.type === 'user' && !r.isSidechain) for (const x of content) if (x?.type === 'tool_result' && x.is_error) { const t = names.get(x.tool_use_id) ?? 'unknown'; fails[t] = (fails[t] ?? 0) + 1; }
    if (t.some((x) => x.startsWith('U: '))) { for (const u of open) u.after = true; open = []; }
    lines.push(...t);
  }
  input.destroy();
  return { lines, first, last, cwd, reads, uses, fails, agentCalls, touched, mapAt };
}

export function trim(lines, keepAt = new Set()) {
  const tool = (l) => /^(T|R!?): /.test(l);
  const keep = lines.map((l, i) => !tool(l) || keepAt.has(i) || /^(T: (Skill|Agent|Task) |R!: )/.test(l));
  lines.forEach((l, i) => {
    if (!/^(U|Q): /.test(l)) return;
    for (let k = i - 1, n = 0; k >= 0 && n < 4; k--) if (tool(lines[k])) { keep[k] = true; n++; }
  });
  const out = [];
  const at = new Map();
  let gap = 0;
  lines.forEach((l, i) => {
    if (!keep[i]) { gap++; return; }
    if (gap) { out.push(`…: ${gap} tool lines`); gap = 0; }
    out.push(l);
    at.set(i, out.length);
  });
  if (gap) out.push(`…: ${gap} tool lines`);
  return { out, at };
}
async function subagentRuns(transcript, calls) {
  const d = path.join(transcript.replace(/\.jsonl$/, ''), 'subagents');
  const runs = [];
  let files = [];
  try { files = fs.readdirSync(d).filter((f) => f.endsWith('.meta.json')).sort(); } catch { return runs; }
  const meta = new Map(files.map((f) => { try { return [f.slice(0, -'.meta.json'.length).replace(/^agent-/, ''), JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')) ?? {}]; } catch { return [f, {}]; } }));
  const counted = new Set();
  for (let grew = true; grew;) {
    grew = false;
    for (const [id, m] of meta) if (!counted.has(id) && ((typeof m.toolUseId === 'string' && calls.has(m.toolUseId)) || counted.has(m.parentAgentId))) { counted.add(id); grew = true; }
  }
  for (const id of [...counted].sort()) {
    const m = meta.get(id);
    const type = typeof m.agentType === 'string' && m.agentType ? m.agentType : 'unknown';
    const p = path.join(d, `agent-${id}.meta.json`);
    let failed = 0;
    try {
      const rl = readline.createInterface({ input: fs.createReadStream(p.replace(/\.meta\.json$/, '.jsonl'), 'utf8'), crlfDelay: Infinity });
      for await (const l of rl) { const r = parse(l); if (r?.type === 'user' && Array.isArray(r.message?.content)) failed += r.message.content.filter((x) => x?.type === 'tool_result' && x.is_error).length; }
    } catch {}
    runs.push({ meta: p, type, failed });
  }
  return runs;
}
function lineEnd(p, from, size) {
  if (size <= from) return from;
  const fd = fs.openSync(p, 'r');
  try {
    const b = Buffer.alloc(64 << 10);
    for (let at = size; at > from;) {
      const k = Math.min(b.length, at - from);
      at -= k;
      const nl = b.subarray(0, fs.readSync(fd, b, 0, k, at)).lastIndexOf(10);
      if (nl >= 0) return at + nl + 1;
    }
    return from;
  } finally { fs.closeSync(fd); }
}
const worktrees = (root) => [root, ...git(root, 'worktree', 'list', '--porcelain').stdout.split('\n').filter((l) => l.startsWith('worktree ')).map((l) => l.slice(9))]
  .map((r) => { try { return real(r); } catch { return path.resolve(r); } });
function folders(dir, rootsReal) {
  const projects = path.join(configDir(), 'projects');
  const prefixes = [...new Set(rootsReal.map(enc))];
  let names = [];
  try { names = fs.readdirSync(projects); } catch {}
  const found = names.filter((n) => prefixes.some((p) => n === p || n.startsWith(`${p}-`))).map((n) => path.join(projects, n));
  return [...new Set([...knownDirs(dir), ...found])].filter((d) => fs.existsSync(d));
}
export async function prepare(root, data) {
  const dir = stateDir(root, data);
  if (!inRepo(root, path.join(root, MAP))) throw new Error(`${MAP}/ is a link that leads outside the repo: the dream writes nothing through it`);
  if (!inside(root, path.join(root, MAP, 'dreams.md'))) throw new Error(`${MAP}/ or its log is a link: the dream writes nothing through it`);
  lock(dir, root);
  try {
    const st = loadState(dir);
    if (st.pending) {
      const { at, here, kept, waits } = lastDream(root, st);
      if (waits) {
        throw new Error(`the last dream is still waiting for review${at === here ? '' : ` in the worktree ${at}`}: accept or reject its proposals and commit them with ${MAP}/dreams.md, or discard them, then dream again. ${reviewStep(root)}`);
      }
      if (!kept) { st.seen = st.pending.prevSeen; st.lastDream = st.pending.prevLastDream ?? null; st.lastDreamDate = st.pending.prevLastDreamDate ?? null; }
      st.pending = null;
      fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify(st, null, 1));
    }
    const run = path.join(root, RUN);
    if (!clearRun(run)) throw new Error(STUCK);
    const runDir = path.join(dir, 'run');
    let leftover = '';
    const old = readJson(path.join(runDir, 'run.json'), null);
    if (old) {
      const to = path.join(dir, 'undone', `${stamp()}-stale`);
      const snap = path.join(runDir, 'snapshot');
      const here = old.root === real(root);
      const differ = here
        ? [...new Set([...watched(root).filter(watchedBy(old.dirs)), ...old.watched])].filter((f) => { try { return !fs.readFileSync(path.join(root, f)).equals(fs.readFileSync(path.join(snap, f))); } catch { return true; } })
        : [];
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.renameSync(runDir, to);
      leftover = here
        ? `A dream of ${old.date} did not finish. ${differ.length ? `These files differ from its snapshot; check them with git diff: ${differ.join(', ')}.` : 'Nothing here differs from its snapshot.'} Its snapshot is saved in ${to}.`
        : `A dream of ${old.date} in the worktree ${old.root} did not finish; check that worktree with git diff. Its snapshot is saved in ${to}.`;
    }
    fs.rmSync(runDir, { recursive: true, force: true });
    fs.mkdirSync(path.join(run, 'digests'), { recursive: true });
    fs.mkdirSync(path.join(run, 'proposals'), { recursive: true });
    fs.writeFileSync(path.join(run, '.gitignore'), '*\n');
    const list = watched(root);
    const linked = links(root);
    const snap = path.join(runDir, 'snapshot');
    fs.mkdirSync(snap, { recursive: true });
    for (const f of list) { fs.mkdirSync(path.dirname(path.join(snap, f)), { recursive: true }); fs.copyFileSync(path.join(root, f), path.join(snap, f)); }
    const rootsReal = worktrees(root);
    const known = new Set(knownDirs(dir));
    const owners = new Map();
    const spellings = [];
    const owner = (cwd) => {
      if (!owners.has(cwd)) {
        let q = path.resolve(cwd);
        while (!fs.existsSync(q) && path.dirname(q) !== q) q = path.dirname(q);
        let o = null;
        try { o = real(toplevel(q)); } catch {}
        let a = path.resolve(cwd), b = a;
        try { b = path.join(real(q), path.relative(q, a)); } catch {}
        while (path.basename(a) && path.basename(a) === path.basename(b)) { a = path.dirname(a); b = path.dirname(b); }
        if (a !== b) { spellings.push([a, b]); spellings.sort((x, y) => y[0].length - x[0].length); }
        owners.set(cwd, { ours: Boolean(o) && rootsReal.includes(o), gone: q !== path.resolve(cwd) });
      }
      const { ours, gone } = owners.get(cwd);
      return ours ? 'ours' : gone ? 'gone' : 'foreign';
    };
    const candidates = [];
    for (const d of folders(dir, rootsReal)) {
      for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.jsonl'))) {
        if (candidates.some((c) => c.f === f)) continue;
        const p = path.join(d, f);
        const from = st.seen[f] ?? 0;
        const size = lineEnd(p, from, fs.statSync(p).size);
        if (size > from) candidates.push({ p, f, d, from, size, mtime: fs.statSync(p).mtimeMs });
      }
    }
    candidates.sort((a, b) => a.mtime - b.mtime);
    const manifest = [];
    let bytes = 0;
    const left = [];
    const bag = () => Object.create(null);
    const usage = { sessions: 0, skill: bag(), agent: bag(), failed: bag(), subagents: bag(), digests: bag() };
    const realDir = (a) => { for (const [s, r] of spellings) { const q = path.relative(s, a); if (!q.startsWith('..') && !path.isAbsolute(q)) return path.join(r, q); } return a; };
    const roots = [...new Set([path.resolve(root), ...rootsReal])].sort((a, b) => b.length - a.length);
    const inRoot = (p, cwd) => { const a = realDir(path.resolve(cwd ?? root, p)); for (const r of roots) { const q = path.relative(r, a); if (q && !q.startsWith('..') && !path.isAbsolute(q)) return q.split(path.sep).join('/'); } return null; };
    const SEP = String.raw`(?:\\\\|\\|/)`;
    const rootsIn = () => {
      const all = [...new Set([...roots, ...spellings.flatMap(([s, r]) => roots.filter((x) => `${x}${path.sep}`.startsWith(`${r}${path.sep}`)).map((x) => s + x.slice(r.length)))])];
      if (process.platform === 'win32') all.push(...all.filter((x) => /^[a-z]:[\\/]/i.test(x)).map((x) => `/${x[0]}${x.slice(2)}`));
      const alt = all.sort((a, b) => b.length - a.length).map((x) => x.split(/[\\/]/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(SEP));
      return new RegExp(`(?:${alt.join('|')})(${SEP}(?!\\.\\.(?:[\\\\/]|$))|(?=[\\s"'\`<>|:;,)\\]}]|$))`, process.platform === 'win32' ? 'gi' : 'g');
    };
    const pkgs = new Map();
    const packageOf = (rel) => {
      for (let d = path.posix.dirname(rel); d && d !== '.'; d = path.posix.dirname(d)) {
        if (!pkgs.has(d)) pkgs.set(d, PKG.some((f) => fs.existsSync(path.join(root, d, f))));
        if (pkgs.get(d)) return d;
      }
      return null;
    };
    const own = (d, re) => { try { return fs.readdirSync(path.join(root, '.claude', d), { withFileTypes: true }).flatMap((e) => re(e)); } catch { return []; } };
    usage.ownSkills = own('skills', (e) => (e.isDirectory() && fs.existsSync(path.join(root, '.claude', 'skills', e.name, 'SKILL.md')) ? [e.name] : []));
    usage.ownAgents = own('agents', (e) => (e.isFile() && e.name.endsWith('.md') ? [e.name.slice(0, -3)] : []));
    for (const c of candidates) {
      if (manifest.filter((m) => m.digest).length >= MAX_SESSIONS || bytes >= MAX_BYTES) { left.push(c.f); continue; }
      let kind = 'none', re = null;
      const dg = await digestFrom(c.p, c.from, (cwd) => {
        kind = owner(cwd);
        if (kind === 'gone' && known.has(c.d)) kind = 'ours';
        return kind === 'ours';
      }, new Set(usage.ownSkills), c.size, (s) => s.replace((re ??= rootsIn()), (m, sep) => (sep ? '' : '.')));
      if (kind === 'foreign') { manifest.push({ f: c.f, end: c.size, skipped: 'another repo' }); continue; }
      if (kind === 'gone') { manifest.push({ f: c.f, end: c.size, skipped: 'its folder is gone' }); continue; }
      if (kind === 'none') { manifest.push({ f: c.f, end: c.size, skipped: 'no working folder recorded' }); continue; }
      for (const u of dg.uses) { const e = (usage[u.kind][u.name] ??= { uses: 0, sessions: 0, after: 0 }); e.uses++; if (u.after) e.after++; }
      for (const k of new Set(dg.uses.map((u) => `${u.kind}\0${u.name}`))) { const [kind, n] = k.split('\0'); usage[kind][n].sessions++; }
      for (const [t, n] of Object.entries(dg.fails)) usage.failed[t] = (usage.failed[t] ?? 0) + n;
      for (const s of await subagentRuns(c.p, dg.agentCalls)) { const e = (usage.subagents[s.type] ??= { runs: 0, failed: 0 }); e.runs++; e.failed += s.failed; }
      if (!dg.lines.some((l) => /^(U|Q): /.test(l))) { manifest.push({ f: c.f, end: c.size, skipped: 'nothing typed' }); continue; }
      const name = `d${manifest.filter((m) => m.digest).length + 1}.digest`;
      const { out, at } = trim(dg.lines.map(redact(rootsIn())), new Set(dg.mapAt.map((m) => m.idx)));
      const readsAt = dg.mapAt.flatMap((m) => m.files.map((file) => ({ file, line: at.get(m.idx) })));
      const text = `${out.join('\n')}\n`;
      fs.writeFileSync(path.join(run, 'digests', name), text);
      bytes += Buffer.byteLength(text);
      const files = [...new Set([...dg.touched].map((p) => inRoot(p, dg.cwd)).filter(Boolean))].sort();
      const its = [...new Set(dg.uses.map((u) => `${u.kind}\0${u.name}`))].map((k) => { const [kind, n] = k.split('\0'); return { kind, name: n }; });
      manifest.push({ f: c.f, end: c.size, digest: name, sha: crypto.createHash('sha256').update(text).digest('hex'), first: dg.first?.slice(0, 10), last: dg.last?.slice(0, 10), reads: [...dg.reads], readsAt, uses: its, touched: files });
      usage.sessions++;
    }
    const kept = new Set();
    const rest = [...new Set(manifest.flatMap((m) => m.touched ?? []))].filter((f) => !f.startsWith(':') && plain(root, path.join(root, f)) && !f.split('/').slice(0, -1).some((s, i, a) => lstat(path.join(root, ...a.slice(0, i + 1), '.git'))));
    if (rest.length) {
      const x = spawnSync(exe('git'), ['check-ignore', '-z', '-v', '-n', '--stdin'], { cwd: root, input: rest.join('\0'), encoding: 'utf8' });
      const f = (x.stdout ?? '').split('\0');
      for (let k = 0; k + 3 < f.length; k += 4) if (!f[k + 2] || f[k + 2].startsWith('!')) kept.add(f[k + 3]);
    }
    for (const m of manifest.filter((x) => x.digest)) {
      const files = (m.touched = m.touched.filter((f) => kept.has(f)));
      usage.digests[m.digest] = { uses: m.uses, touched: files, packages: [...new Set(files.map(packageOf).filter(Boolean))].sort() };
    }
    fs.writeFileSync(path.join(run, 'usage.json'), JSON.stringify(usage, null, 1));
    const steer = git(root, 'show', `HEAD:./${MAP}/steering.md`);
    if (steer.status === 0) fs.writeFileSync(path.join(run, 'steering.md'), steer.stdout);
    fs.copyFileSync(new URL('../skills/tailor/guidelines.md', import.meta.url), path.join(run, 'guidelines.md'));
    const pinned = git(root, 'rev-parse', '--verify', '-q', 'HEAD');
    const id = crypto.randomBytes(4).toString('hex');
    fs.writeFileSync(path.join(runDir, 'run.json'), JSON.stringify({ id, dirs: DIRS, root: real(root), head: pinned.status === 0 ? pinned.stdout.trim() : '', watched: list, links: linked, settings: settingsNow(root), manifest, left: left.length, date: localDate(), usage }, null, 1));
    const digests = manifest.filter((m) => m.digest);
    let topics = [];
    try { topics = fs.readdirSync(path.join(root, MAP)).filter(topic); } catch {}
    const read = new Set(digests.flatMap((m) => m.reads));
    const byPkg = new Map();
    for (const m of digests) for (const f of m.touched) { const k = packageOf(f) ?? '(no package)'; byPkg.set(k, (byPkg.get(k) ?? 0) + 1); }
    return [
      `Dream prepared: ${digests.length} session digest(s) in ${RUN}/digests/: ${digests.map((m) => `${m.digest} (${m.first}${m.last && m.last !== m.first ? ` to ${m.last}` : ''})`).join(', ') || 'none'}.`,
      digests.length ? `Map files these sessions read: ${digests.map((m) => `${m.digest}: ${m.reads.join(', ') || 'none'}`).join('; ')}. Topic files no session read: ${topics.filter((f) => !read.has(f)).join(', ') || 'none'}.` : '',
      [...byPkg.keys()].some((k) => k !== '(no package)') ? `Files these sessions touched, by package: ${[...byPkg].sort().map(([k, v]) => `${k} ${v}`).join(', ')}. Each digest's packages are in ${RUN}/usage.json.` : '',
      left.length ? `${left.length} more session(s) wait for the next dream (the cap is ${MAX_SESSIONS} sessions or ${MAX_BYTES >> 20} MB a run).` : '',
      digests.length ? '' : 'Nothing new to read since the last dream: run finish now to close it.',
      `Run id: ${id} (finish and abort take it).`,
      steer.status === 0 ? `Steering: ${RUN}/steering.md, the team's word on what matters here, as HEAD holds it.` : '',
      `Guidelines: ${RUN}/guidelines.md, how to make a rule, skill or agent; read it before you write a draft.`,
      leftover,
    ].filter(Boolean).join('\n');
  } catch (e) { unlock(dir); throw e; }
}

export const PRIVATE = /[\w.+-]+@(?!\d+x\.(?:png|jpe?g|gif|webp|svg|avif)\b)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}(?![\w-]|\.[\w-]|:[\w~.-]*\/)|(?<![a-z0-9])[a-z]:[\\/]|\\\\[\w.$-]+\\|(?:^|[\s([{`'"=:;,<>*_~|]|\/\/)\/(?:users\/[\w.+$-]|home\/[\w.+$-]+(?:\/|(?=["'`\\\r\n]|$))|(?:root|var|tmp|mnt|private|volumes)\/)|(?:^|[\s([{`'"=:;,<>*_~|]|\/\/)\/(?:cygdrive\/)?[a-z]\/(?:users|home)\/|(?<![a-z0-9])[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?![a-z0-9])|(?<![a-z0-9])(?:[sr]k[-_][a-z0-9_-]{10,}|sg\.[a-z0-9_-]{16,}\.[a-z0-9_-]{16,}|hf_[a-z0-9]{30,}|gh[pousr]_[a-z0-9]{10,}|github_pat_[a-z0-9_]{10,}|(?:akia|asia)[0-9a-z]{12,}|xox[abpr]-[a-z0-9-]{10,}|glpat-[a-z0-9_-]{15,}|npm_[a-z0-9]{30,}|aiza[0-9a-z_-]{30,}|eyj[a-z0-9_-]{10,}\.[a-z0-9_-]{10,})|(?<![a-z0-9])session_[a-z0-9]{20,}(?![a-z0-9])|begin [a-z0-9 ]*private key|hooks\.slack\.com\/services\/|:\/\/[^\s/:@]*:[^\s/@]+@|bearer\s+[a-z0-9._~+/=-]{16,}|\[private\]/i;
const PRIVATE_ALL = new RegExp(`(?:${PRIVATE.source})\\S*`, 'gi');
const redact = (roots) => (l) => {
  const tag = /^[A-Z]!?: /.exec(l)?.[0] ?? '';
  return tag + l.slice(tag.length).replace(roots, (m, sep) => (sep ? '' : '.')).replace(/begin [a-z0-9 ]*private key.*/i, '[private]').replace(PRIVATE_ALL, '[private]');
};
const front = (t) => /^﻿?---\n([\s\S]*?)\n---\n/.exec(t.replace(/\r/g, ''));
const field = (fm, k) => (new RegExp(`^${k}:[ \\t]*(\\S.*)$`, 'm').exec(fm?.[1] ?? '')?.[1]
  ?? new RegExp(`^${k}:[ \\t]*((?:\\n[ \\t]*-[ \\t]+\\S.*)+)`, 'm').exec(fm?.[1] ?? '')?.[1].split(/\n[ \t]*-[ \t]+/).slice(1).join(', ') ?? '').trim().replace(/^["']|["']$/g, '');
const entry = (fm, k) => { let on = false; return (fm?.[1] ?? '').split('\n').filter((l) => (on = /^([ \t#-]|$)/.test(l) ? on : new RegExp(`^${k}[ \\t]*:`).test(l))).join('\n'); };
const POWERS = ['permissionMode', 'hooks', 'mcpServers'];
const odd = (fm) => !(fm?.[1] ?? '').split('\n').every((l) => /^([ \t#-]|$)|^[\w-]+[ \t]*:/.test(l));
const powers = (fm) => POWERS.some((k) => entry(fm, k)) || odd(fm);
const userMemory = (fm) => Boolean(entry(fm, 'memory')) && !/^memory[ \t]*:[ \t]*(["']?)(project|local)\1[ \t]*$/.test(entry(fm, 'memory'));
export function powersIn(kind, t) {
  const fm = front(`${t.replace(/\r/g, '').replace(/^---[ \t]+$/gm, '---')}\n`);
  const set = POWERS.filter((k) => entry(fm, k));
  if (kind === 'skill' && entry(fm, 'allowed-tools')) set.push('allowed-tools');
  if (kind === 'agent' && userMemory(fm)) set.push('memory');
  if (odd(fm)) set.push('odd');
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
const MADE = new Set(FILES.map(([, to]) => to));
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'entry';
const provable = (q) => { const segs = q.split(/…|\.\.\./).map((s) => words(s)).filter((w) => w.length); return segs.length > 0 && segs.every((w) => w.length >= 3); };
const KEEP = /^- (id|source|when|review):/;
const tidy = (b) => b.split('\n').filter((l, k) => k === 0 || l.startsWith('>') || !l.trim() || KEEP.test(l))
  .map((l, k) => (k === 0 ? l.slice(0, 84) : l.startsWith('- source:') ? l.slice(0, 210) : l)).join('\n');
const STATUS = /^- status: (superseded|narrowed|expired|done) (\d{4}-\d{2}-\d{2}) by ([\w.-]+): (.+)$/;
const REF = String.raw`(?:[^|,]*[\\/])?(d\d+\.digest):(\d+)`;
const evidence = (t, digests) => {
  const m = /<!--\s*evidence:([^>]*)-->/.exec(t);
  return new Set((m?.[1] ?? '').split(',').map((ref) => {
    const r = new RegExp(`^\\s*${REF}\\s*$`).exec(ref);
    const line = r && digests[r[1]]?.[Number(r[2]) - 1];
    return line && /^(U|Q): /.test(line) ? r[1] : null;
  }).filter(Boolean));
};
const clearRun = (run) => {
  try {
    if (!lstat(run)?.isSymbolicLink()) for (const e of fs.readdirSync(run)) if (e !== '.gitignore') fs.rmSync(path.join(run, e), { recursive: true, force: true });
    fs.rmSync(run, { recursive: true, force: true });
    return true;
  } catch (e) { return e.code === 'ENOENT'; }
};
const STUCK = `${RUN}/ could not be removed (a program has it open, such as a shell whose working folder is inside it): delete that folder once nothing holds it.`;

export function finish(root, data, id) {
  const dir = stateDir(root, data);
  if (!fs.existsSync(path.join(dir, 'dream.lock'))) throw new Error('no dream is running here: run prepare first');
  const { runDir, job, whole, forged } = record(root, dir, 'finish');
  if (!job) throw new Error('the run record is missing: run abort, then dream again');
  ours(job, id);
  if (forged) throw new Error('the run record names a path a dream never watches: run abort, then dream again');
  if (!whole) throw new Error('the snapshot is incomplete: run abort, then dream again');
  if (!inside(root, path.join(root, MAP, 'dreams.md'))) throw new Error(`${MAP}/ or its log is a link: the dream writes nothing through it; run abort`);
  const run = path.join(root, RUN);
  const digests = {};
  for (const m of job.manifest.filter((x) => x.digest)) {
    let bytes;
    try { bytes = fs.readFileSync(path.join(run, 'digests', m.digest)); } catch { throw new Error(`the digest ${m.digest} is missing: run abort, then dream again`); }
    if (crypto.createHash('sha256').update(bytes).digest('hex') !== m.sha) throw new Error(`the digest ${m.digest} changed after prepare wrote it: run abort, then dream again`);
    digests[m.digest] = bytes.toString('utf8').split('\n');
  }
  const corrected = new Map();
  let cands = '';
  try { cands = fs.readFileSync(path.join(run, 'candidates.txt'), 'utf8'); } catch {}
  for (const l of cands.split(/\r?\n/)) {
    const c = new RegExp(`^CANDIDATE \\| correction \\| ${REF} \\|`).exec(l.trim());
    if (!c || !/^(U|Q): /.test(digests[c[1]]?.[Number(c[2]) - 1] ?? '')) continue;
    const named = /\| *(?:[\w.-]+[\\/])*([\w.-]+\.md) *$/.exec(l.trim())?.[1];
    for (const r of job.manifest.find((x) => x.digest === c[1])?.readsAt ?? []) if (topic(r.file) && r.line < Number(c[2]) && (!named || r.file === named)) { if (!corrected.has(r.file)) corrected.set(r.file, new Set()); corrected.get(r.file).add(c[1]); }
  }
  const { changed: strays, undone } = restore(root, dir, runDir, job.watched, job.links ?? {}, job.dirs);
  const settings = SETTINGS.filter((f) => (job.settings ?? {})[f] !== settingsNow(root)[f]);
  const lines = Object.values(digests).flat();
  const said = (l) => (l.startsWith(SDK, 3) ? l.slice(3 + SDK.length) : l.slice(3));
  const userTexts = Object.values(digests).map((d) => d.filter((l) => l.startsWith('U: ')).map((l) => said(l).replace(CUT, '')).join('\n').toLowerCase());
  const answers = lines.filter((l) => l.startsWith('Q: ') && l.includes(' = ')).map(said).map((l) => ({ question: l.slice(0, l.lastIndexOf(' = ')).replace(CUT, '').toLowerCase(), answer: words(l.slice(l.lastIndexOf(' = ') + 3).replace(CUT, '')).join(' ') }));
  const chosen = (q) => {
    const k = q.lastIndexOf(' = ');
    if (k < 0) return false;
    const asked = q.slice(0, k);
    const picked = words(q.slice(k + 3)).join(' ');
    return words(asked).length >= 3 && answers.some((a) => a.answer && picked === a.answer && foundIn(asked, a.question));
  };
  let repoText = null;
  const headText = () => {
    if (!job.head) return [];
    const tree = spawnSync(exe('git'), ['ls-tree', '-r', '-l', '-z', job.head], { cwd: root, encoding: 'utf8', maxBuffer: 256 << 20 }).stdout ?? '';
    const oids = tree.split('\0').map((l) => /^(\d+) blob ([0-9a-f]+) +(\d+)\t(.*)$/s.exec(l)).filter((m) => m && m[1] !== '120000' && Number(m[3]) <= 2 << 20 && !m[4].startsWith(`${MAP}/`)).map((m) => m[2]);
    if (!oids.length) return [];
    const out = spawnSync(exe('git'), ['cat-file', '--batch'], { cwd: root, input: `${oids.join('\n')}\n`, maxBuffer: 1 << 30 }).stdout ?? Buffer.alloc(0);
    const parts = [];
    for (let i = 0; i < out.length;) {
      const nl = out.indexOf(10, i);
      if (nl < 0) break;
      const [, type, size] = out.toString('latin1', i, nl).split(' ');
      if (type !== 'blob') { i = nl + 1; continue; }
      const body = out.subarray(nl + 1, nl + 1 + Number(size));
      if (!body.includes(0)) parts.push(body.toString('utf8').toLowerCase());
      i = nl + 1 + Number(size) + 1;
    }
    return parts;
  };
  const inTracked = (q) => { repoText ??= headText(); return repoText.some((t) => foundIn(q, t)); };
  const date = localDate();
  const n = { entries: 0, status: 0, rules: 0, skills: 0, agents: 0, changes: 0 };
  const dropped = {};
  const drop = (why) => { dropped[why] = (dropped[why] ?? 0) + 1; };
  const written = [];
  const readMap = (f) => { try { return readMapFile(root, f); } catch { return null; } };
  const ids = new Set(mapFiles(root).flatMap((f) => { const b = readMap(f); return b ? idsIn(decode(b)) : []; }));
  const renamed = new Map();
  const mapText = (f) => { const b = readMap(f); return b && !utf16(b) ? b.toString('utf8') : null; };
  const P = path.join(run, 'proposals');
  const mapDir = path.join(P, 'map');
  for (const f of fs.existsSync(mapDir) ? fs.readdirSync(mapDir).filter((x) => /^[\w.-]+\.md$/.test(x)) : []) {
    if (!topic(f)) { drop('not a topic file'); continue; }
    if (PRIVATE.test(f)) { drop('private data'); continue; }
    const text = fs.readFileSync(path.join(mapDir, f), 'utf8').replace(/\r/g, '');
    const target = path.join(root, MAP, f);
    const safe = inside(root, target);
    const now = fs.existsSync(target) ? readMap(`${MAP}/${f}`) : Buffer.alloc(0);
    const keep = [];
    for (let b of entries(text)) {
      if (!safe) { drop('a link on its path'); continue; }
      if (!now) { drop('a map file that cannot be read'); continue; }
      if (utf16(now)) { drop('a UTF-16 map file'); continue; }
      if (PRIVATE.test(b)) { drop('private data'); continue; }
      if (/^- (when|review):(?:.{201,}$|[\s\S]*^- \1:)/m.test(b)) { drop('more than one when or review line, or one over 200 characters'); continue; }
      b = tidy(b);
      const q = quoteOf(b);
      if (!q.trim() || !provable(q) || !(userTexts.some((t) => foundIn(q, t)) || chosen(q) || inTracked(q))) { drop('no typed or tracked source'); continue; }
      let id = idsIn(b)[0];
      const asked = id;
      if (!id || ids.has(id)) { const base = slug(id ?? b.split('\n')[0].slice(4)); id = base; for (let k = 2; ids.has(id); k++) id = `${base}-${k}`; b = /^- id:/m.test(b) ? b.replace(/^- id:.*$/m, `- id: ${id}`) : `${b}\n- id: ${id}`; }
      if (PRIVATE.test(b)) { drop('private data'); continue; }
      ids.add(id);
      if (asked && asked !== id) renamed.set(asked, id);
      keep.push(`${b.trimEnd()}\n- proposed: dream ${date}`);
    }
    if (!keep.length) continue;
    const exists = fs.existsSync(target);
    const head = exists ? '' : `---\nname: ${f.replace(/\.md$/, '')}\ndescription: Decisions a dream proposed for this area. Read before changing it.\n---\n`;
    fs.appendFileSync(target, `${head}${exists ? '\n' : ''}${keep.join('\n\n')}\n`);
    written.push(`${MAP}/${f}`);
    n.entries += keep.length;
  }
  const sf = path.join(P, 'status.md');
  for (const line of fs.existsSync(sf) ? fs.readFileSync(sf, 'utf8').split('\n').filter((l) => l.includes('|')) : []) {
    const id = line.slice(0, line.indexOf('|')).trim();
    const raw = line.slice(line.indexOf('|') + 1).trim();
    const s = STATUS.exec(raw);
    if (!/^[\w.-]+$/.test(id) || !s || PRIVATE.test(raw)) { drop('malformed status line'); continue; }
    const by = renamed.get(s[3]) ?? s[3];
    if (!ids.has(by)) { drop('status naming an unknown id'); continue; }
    const sline = `- status: ${s[1]} ${s[2]} by ${by}: ${s[4].slice(0, 200)}`;
    const found = mapFiles(root).filter((p) => topic(path.basename(p))).map((p) => [p, mapText(p)]).find(([, t]) => t !== null && idsIn(t).includes(id));
    if (!found) { drop('status for an unknown id'); continue; }
    const [file, t] = found;
    if (!inside(root, path.join(root, file))) { drop('a link on its path'); continue; }
    const re = new RegExp(`(^- id:[ \\t]*${id.replace(/[.]/g, '\\.')}[ \\t]*(?:\\r?\\n|$)(?:- .*(?:\\r?\\n|$))*)`, 'm');
    if (/^- status:/m.test(t.slice(t.search(re)).split(/\n(?=#{1,3} )/)[0])) { drop('entry already has a status'); continue; }
    fs.writeFileSync(path.join(root, file), t.replace(re, (all) => `${all}${all.endsWith('\n') ? '' : '\n'}${sline}\n${/^- proposed:/m.test(all) ? '' : `- proposed: dream ${date}\n`}`));
    written.push(file);
    n.status++;
  }
  const rulesDir = path.join(P, 'rules');
  for (const f of fs.existsSync(rulesDir) ? fs.readdirSync(rulesDir).filter((x) => /^[\w.-]+\.md$/.test(x)) : []) {
    if (PRIVATE.test(f)) { drop('private data'); continue; }
    const t = fs.readFileSync(path.join(rulesDir, f), 'utf8').replace(/\r/g, '');
    const fm = front(t);
    const paths = fm && /^paths:[ \t]*(\[[^\]]*\S[^\]]*\]|\n(?:[ \t]+-[ \t]+\S.*\n?)+)/m.exec(`${fm[1]}\n`);
    if (!paths) { drop('rule without paths'); continue; }
    const globs = (paths[1].startsWith('[') ? paths[1].slice(1, -1).match(/(?:"[^"]*"|'[^']*'|\{[^}]*\}|[^,])+/g) ?? [] : paths[1].split('\n').map((l) => l.replace(/^[ \t]*-[ \t]+/, ''))).map((g) => g.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    const fixed = (g) => { const pre = g.split(/[*?[{]/)[0]; return pre.includes('/') ? pre.slice(0, pre.lastIndexOf('/')) : ''; };
    if (globs.some((g) => g.includes('\\') || (fixed(g) && !(lstat(path.join(root, fixed(g)))?.isDirectory() && inRepo(root, path.join(root, fixed(g))))))) { drop('rule paths naming a folder the repo lacks'); continue; }
    if (t.split('\n').length > 60 || PRIVATE.test(t)) { drop('rule too long or private'); continue; }
    if (evidence(t, digests).size < 2) { drop('rule from fewer than two sessions'); continue; }
    const rd = path.join(root, '.claude', 'rules');
    const stem = f.replace(/\.md$/, '');
    let target;
    for (let k = 1; ; k++) { const live = path.join(rd, `${k === 1 ? stem : `${stem}-${k}`}.md`); if (!fs.existsSync(live) && !fs.existsSync(`${live}.draft`)) { target = `${live}.draft`; break; } }
    if (!inside(root, target)) { drop('a link on its path'); continue; }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, t, { flag: 'wx' });
    written.push(path.relative(root, target).split(path.sep).join('/'));
    n.rules++;
  }
  const skillsDir = path.join(P, 'skills');
  for (const d of fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir).filter((x) => /^[\w.-]+$/.test(x)) : []) {
    const p = path.join(skillsDir, d, 'SKILL.md');
    if (!fs.existsSync(p)) continue;
    if (PRIVATE.test(d)) { drop('private data'); continue; }
    const t = fs.readFileSync(p, 'utf8').replace(/\r/g, '');
    const fm = front(t);
    if (!field(fm, 'name') || !field(fm, 'description')) { drop('skill without name or description'); continue; }
    if (field(fm, 'name') !== d) { drop('a name that is not its file name'); continue; }
    if (powers(fm) || entry(fm, 'allowed-tools')) { drop('skill that may set allowed-tools, hooks or other powers'); continue; }
    if (commandLines(t).length) { drop('skill with a command line (!)'); continue; }
    if (PRIVATE.test(t)) { drop('skill with private data'); continue; }
    if (evidence(t, digests).size < 2) { drop('skill from fewer than two sessions'); continue; }
    const folder = path.join(root, '.claude', 'skills', d);
    if (fs.existsSync(path.join(folder, 'SKILL.md'))) { drop('a skill the repo holds'); continue; }
    if (fs.existsSync(path.join(folder, 'SKILL.md.draft'))) { drop('a draft already waits'); continue; }
    if (!inside(root, path.join(folder, 'SKILL.md.draft'))) { drop('a link on its path'); continue; }
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'SKILL.md.draft'), t, { flag: 'wx' });
    written.push(path.relative(root, path.join(folder, 'SKILL.md.draft')).split(path.sep).join('/'));
    n.skills++;
  }
  const agentsDir = path.join(P, 'agents');
  for (const f of fs.existsSync(agentsDir) ? fs.readdirSync(agentsDir).filter((x) => /^[\w.-]+\.md$/.test(x)) : []) {
    if (PRIVATE.test(f)) { drop('private data'); continue; }
    const t = fs.readFileSync(path.join(agentsDir, f), 'utf8').replace(/\r/g, '');
    const fm = front(t);
    if (!field(fm, 'name') || !field(fm, 'description') || !field(fm, 'tools')) { drop('agent without name, description or tools'); continue; }
    if (field(fm, 'name') !== f.slice(0, -3)) { drop('a name that is not its file name'); continue; }
    if (powers(fm)) { drop('agent that may set permissionMode, hooks or mcpServers'); continue; }
    if (userMemory(fm)) { drop('agent with memory: user, or a memory other than project or local'); continue; }
    if (PRIVATE.test(t)) { drop('agent with private data'); continue; }
    if (evidence(t, digests).size < 2) { drop('agent from fewer than two sessions'); continue; }
    const live = path.join(root, '.claude', 'agents', f);
    if (fs.existsSync(live)) { drop('an agent the repo holds'); continue; }
    if (fs.existsSync(`${live}.draft`)) { drop('a draft already waits'); continue; }
    if (!inside(root, `${live}.draft`)) { drop('a link on its path'); continue; }
    fs.mkdirSync(path.dirname(live), { recursive: true });
    fs.writeFileSync(`${live}.draft`, t, { flag: 'wx' });
    written.push(path.relative(root, `${live}.draft`).split(path.sep).join('/'));
    n.agents++;
  }
  const usedIn = Object.fromEntries(job.manifest.filter((m) => m.digest).map((m) => [m.digest, new Set((m.uses ?? []).map((u) => `${u.kind}\0${u.name}`))]));
  const list = (d, re) => { try { return fs.readdirSync(d).filter((x) => re.test(x)); } catch { return []; } };
  const changes = [
    ...list(path.join(P, 'change', 'skills'), /^[\w.-]+$/).map((d) => ({ kind: 'skill', name: d, src: path.join(P, 'change', 'skills', d, 'SKILL.md'), live: path.join(root, '.claude', 'skills', d, 'SKILL.md') })),
    ...list(path.join(P, 'change', 'agents'), /^[\w.-]+\.md$/).map((f) => ({ kind: 'agent', name: f.slice(0, -3), src: path.join(P, 'change', 'agents', f), live: path.join(root, '.claude', 'agents', f) })),
  ];
  for (const c of changes) {
    if (!fs.existsSync(c.src)) continue;
    if (PRIVATE.test(c.name)) { drop('private data'); continue; }
    let t = fs.readFileSync(c.src, 'utf8').replace(/\r/g, '');
    const fm = front(t);
    if (!field(fm, 'name') || !field(fm, 'description') || (c.kind === 'agent' && !field(fm, 'tools'))) { drop('change without name, description or tools'); continue; }
    if (field(fm, 'name') !== c.name) { drop('a name that is not its file name'); continue; }
    if (powers(fm)) { drop('change that may set permissionMode, hooks or mcpServers'); continue; }
    if (userMemory(fm)) { drop('change with memory: user, or a memory other than project or local'); continue; }
    if (MADE.has(path.relative(root, c.live).split(path.sep).join('/'))) { drop('a change to a file setup makes'); continue; }
    if (PRIVATE.test(t)) { drop('change with private data'); continue; }
    const cited = evidence(t, digests);
    if (cited.size < 2) { drop('change from fewer than two sessions'); continue; }
    if (![...cited].every((d) => usedIn[d]?.has(`${c.kind}\0${c.name}`))) { drop('change whose sessions did not use it'); continue; }
    if (!fs.existsSync(c.live)) { drop('change for a file the repo lacks'); continue; }
    const liveText = fs.readFileSync(c.live, 'utf8').replace(/\r/g, '');
    const liveFm = front(liveText);
    if (['allowed-tools', 'tools', 'disallowedTools'].some((k) => entry(fm, k) !== entry(liveFm, k))) { drop('change to allowed-tools or tools'); continue; }
    if (c.kind === 'skill' && commandLines(t, true).join('\n') !== commandLines(liveText, true).join('\n')) { drop('change to a command line (!)'); continue; }
    if (fs.existsSync(`${c.live}.draft`)) { drop('a draft already waits'); continue; }
    if (!inside(root, `${c.live}.draft`)) { drop('a link on its path'); continue; }
    if (c.kind === 'skill') {
      const flag = (liveFm?.[1] ?? '').split('\n').find((l) => /^disable-model-invocation\s*:/.test(l));
      t = `---\n${[...(flag ? [flag] : []), ...fm[1].split('\n').filter((l) => !/^disable-model-invocation\s*:/.test(l))].join('\n')}\n---\n${t.slice(fm[0].length)}`;
    }
    fs.writeFileSync(`${c.live}.draft`, t, { flag: 'wx' });
    written.push(path.relative(root, `${c.live}.draft`).split(path.sep).join('/'));
    n.changes++;
  }
  const st = loadState(dir);
  const head = git(root, 'show', `HEAD:./${MAP}/dreams.md`).status === 0 ? mapFiles(root).map((f) => git(root, 'show', `HEAD:./${f}`).stdout).join('\n') : '';
  const prev = dreamDate(st);
  const accepted = prev ? (head.match(new RegExp(`^- origin: dream ${prev}`, 'gm')) ?? []).length : 0;
  const waiting = prev ? (head.match(new RegExp(`^- proposed: dream ${prev}`, 'gm')) ?? []).length : 0;
  const read = job.manifest.filter((m) => m.digest);
  const span = read.length ? `${read[0].first} to ${read.at(-1).last ?? read.at(-1).first}` : 'none';
  const line = `- ${date}: ${read.length} session(s) (${span}); proposed ${n.entries} entr${n.entries === 1 ? 'y' : 'ies'}, ${n.status} status line(s), ${n.rules} rule draft(s), ${n.skills} skill draft(s)${n.agents ? `, ${n.agents} agent draft(s)` : ''}${n.changes ? `, ${n.changes} change draft(s)` : ''}; dropped ${Object.values(dropped).reduce((a, b) => a + b, 0)}`
    + (prev ? `; the dream of ${prev}: ${accepted} accepted, ${waiting} still proposed` : '');
  const prevSeen = { ...st.seen };
  for (const m of job.manifest) st.seen[m.f] = m.end;
  if (read.length) {
    const log = path.join(root, MAP, 'dreams.md');
    fs.appendFileSync(log, `${fs.existsSync(log) ? '' : '# Dream log\n\n'}${line}\n`);
    st.pending = { line, prevSeen, prevLastDream: st.lastDream, prevLastDreamDate: st.lastDreamDate ?? null, root: real(root) };
    st.lastDream = new Date().toISOString();
    st.lastDreamDate = date;
  }
  fs.rmSync(runDir, { recursive: true, force: true });
  fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify(st, null, 1));
  const stuck = clearRun(run) ? '' : `${STUCK} The dream is finished.`;
  unlock(dir);
  const drops = Object.entries(dropped).map(([k, v]) => `${v} ${k}`).join(', ');
  return [`Dream finished: ${line.slice(2)}.`, ...usageLines(job.usage),
    corrected.size ? `Read, then corrected again in the same session: ${[...corrected].sort().map(([f, s]) => `${f} (${s.size} session${s.size === 1 ? '' : 's'})`).join(', ')}.` : '',
    tell(dir, strays.length ? `Undone, because they changed during the dream (only its proposals reach the repo): ${strays.join(', ')}.${undone ? ` What they replaced is saved in ${undone}; copy back anything that was not the dream's.` : ''}` : ''),
    settings.length ? `Changed during the dream and left as they are: ${settings.join(', ')}. An "always allow" you gave lands there; check the rest, hooks above all.` : '',
    drops ? `Dropped: ${drops}.` : '', written.length ? `Written (uncommitted): ${[...new Set(written)].join(', ')}.` : 'Nothing written.',
    `Next: ${written.length || !read.length ? `${reviewStep(root)} to accept or reject the proposals and promote drafts; then commit${read.length ? ` them with ${MAP}/dreams.md, whose new line the next dream waits for` : ''}.` : `commit ${MAP}/dreams.md, whose new line the next dream waits for.`}`, stuck].filter(Boolean).join('\n');
}

export function usageLines(u) {
  if (!u) return [];
  const n = u.sessions;
  const safe = (s) => String(s).replace(/[\x00-\x1f\x7f]/g, '?').slice(0, 80);
  const line = (kind, name) => {
    const e = Object.hasOwn(u[kind], name) ? u[kind][name] : null;
    if (e) return `${kind === 'skill' ? 'Skill' : 'Agent'} ${safe(name)}: used ${e.uses} time${e.uses === 1 ? '' : 's'} in ${e.sessions} session${e.sessions === 1 ? '' : 's'} here; a typed line after ${e.after}.`;
    return n >= 10 ? `${kind === 'skill' ? 'Skill' : 'Agent'} ${safe(name)}: no use in the ${n} sessions this machine's dream read; a teammate's sessions are not counted.` : '';
  };
  const list = (o, f) => Object.entries(o).map(([k, v]) => f(safe(k), v)).join(', ');
  return [
    ...(u.ownSkills ?? []).map((s) => line('skill', s)),
    ...(u.ownAgents ?? []).map((a) => line('agent', a)),
    Object.keys(u.failed).length ? `Failed tool results in these sessions: ${list(u.failed, (t, v) => `${t} ${v}`)}.` : '',
    Object.keys(u.subagents).length ? `Subagent runs: ${list(u.subagents, (t, v) => `${t} ${v.runs}${v.failed ? ` (${v.failed} failed tool result${v.failed === 1 ? '' : 's'})` : ''}`)}.` : '',
  ].filter(Boolean);
}

export function abort(root, data, id) {
  const dir = stateDir(root, data);
  const { runDir, job, whole } = record(root, dir, 'abort');
  ours(job, id);
  const holder = (() => { try { return fs.readFileSync(path.join(dir, 'dream.lock'), 'utf8'); } catch { return ''; } })();
  if (!job && holder && holder !== real(root)) throw new Error('this dream was prepared in another worktree of this repo: run abort there');
  let said = 'Dream aborted: nothing was restored, because its run record or snapshot is missing. The next dream reads the same sessions.';
  if (job && whole) {
    const { changed, undone } = restore(root, dir, runDir, job.watched, job.links ?? {}, job.dirs);
    const settings = SETTINGS.filter((f) => (job.settings ?? {})[f] !== settingsNow(root)[f]);
    const what = changed.length ? ` Undone: ${changed.join(', ')}.${undone ? ` What they replaced is saved in ${undone}.` : ''}` : '';
    tell(dir, what && `A dream was aborted.${what}`);
    said = `Dream aborted: the map and Claude's instruction files are as they were before the dream, and the next dream reads the same sessions.${what}`
      + (settings.length ? ` Changed during the dream and left as they are: ${settings.join(', ')}; check them, hooks above all.` : '');
  }
  fs.rmSync(runDir, { recursive: true, force: true });
  if (inRepo(root, path.join(root, MAP)) && !clearRun(path.join(root, RUN))) said += ` ${STUCK}`;
  unlock(dir);
  return said;
}

if (path.basename(process.argv[1] ?? '') === 'dream.mjs') {
  const [step, data, id] = process.argv.slice(2);
  const root = toplevel(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
  const stop = (why) => { console.log(`The dream stopped: ${why}`); if (step !== 'prepare') process.exitCode = 1; };
  if (!['prepare', 'finish', 'abort'].includes(step) || !data) {
    console.log('usage: node dream.mjs <prepare|finish|abort> <the plugin data folder>; run it as /second-brain:dream');
    process.exitCode = 1;
  } else if (!fs.existsSync(path.join(root, '.git'))) {
    stop(`this folder is not in a git repository, and the team memory (${MAP}/) is kept per repository. Run /second-brain:dream inside one.`);
  } else if (!dataOk(root, data)) {
    stop('its data folder must be the plugin\'s own (under plugins/data), outside the repo. Run it as /second-brain:dream.');
  } else {
    try { console.log(step === 'prepare' ? await prepare(root, data) : step === 'finish' ? finish(root, data, id ?? null) : abort(root, data, id)); } catch (e) { stop(e.message); }
  }
}

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const MAP = '.project-map';
export const safeName = (s) => String(s).replace(/[\x00-\x1f\x7f]/g, '?');
const MAP_CAP = 4 << 20;
export const readMapFile = (root, f) => {
  const p = path.join(root, f);
  const st = fs.statSync(p, { throwIfNoEntry: false });
  return st?.isFile() && st.size <= MAP_CAP && inRepo(root, p) ? fs.readFileSync(p) : null;
};

export const INSTRUCTION = `This project keeps a map of its knowledge in the folder .project-map/. When, during your work, someone states a
decision or rule for this project, or you receive or read a document from outside this repository that states
requirements, specifications or rules the project's work must follow, add each one as its own entry, in the words
used, with its source, to the topic file in .project-map/ that covers its area. If none fits, create one named for
the area, such as avatars.md, that starts with this front matter:

---
name: <the area>
description: <what it covers, and when to read it>
---

Keep what will still matter in later sessions; leave out one-off details of the current task.
Decisions and rules for this project belong in this map, not in your auto memory, which is for your own way of working.
Entry format:

### <the part of the project it governs>
> <the decision, rule or requirement, in the words used>

- id: <a short unique slug, such as avatars-local-only>
- source: <who stated it, or the document's title or path>, <date>
- when: ["<kind of work it applies to>", "..."]
- verified: <YYYY-MM-DD> <how you know it holds, such as "stated by the PM">

End the source line with the date, as YYYY-MM-DD; put any other detail in parentheses before it.
If a decision holds only until a known date, add the line: - review: <YYYY-MM-DD>
When a new entry replaces, narrows or ends an existing one, keep the old entry and add this line under its when line:
- status: <superseded|narrowed|expired|done> <YYYY-MM-DD> by <the new entry's id>: <what still holds>

Never write session ids, email addresses or absolute file paths into an entry. The map is plain files in this
repository: your changes to it stay in the working tree and are reviewed with the commit, like any other change.`;

export const HEADER = 'IMPORTANT: Prefer retrieval-led reasoning over pre-training-led reasoning for any task in this project. '
  + "This project's documents, by directory:";

export const FORCE = 'Before you start: for each directory in this project\'s document index, state in one line whether its '
  + 'documents bear on this task (yes or no). Then read the documents in every directory you marked yes before you '
  + 'change anything.';

export const NAME = 'When you finish, name each of this project\'s recorded decisions you followed and its source, as the '
  + 'map entry or document gives it, unless you named it earlier in this session. Do not name a decision you did not '
  + 'follow, one whose status line says it no longer holds, or a source the record does not give.';

export const UNREVIEWED = 'unreviewed, not yet committed';
export const UNVERIFIED_NOTE = '("unverified quote": the entry\'s source is not a file in this repo, such as a person\'s words, so its '
  + 'quote cannot be re-found; the date is when it was captured.)';
export const V1_LEFT = 'second-brain v1 left its statusline or timer on this machine. To remove them: '
  + 'https://github.com/Cain-Ish/claude-code-plugin#coming-from-v1';

const DOC = /\.(md|mdx|markdown|txt|rst)$/i;
const bins = new Map();
export const exe = (name) => {
  if (!bins.has(name)) {
    const file = process.platform === 'win32' ? `${name}.exe` : name;
    const dirs = (process.env.PATH ?? '').split(path.delimiter).map((d) => d.replace(/^"(.*)"$/, '$1')).filter((d) => path.isAbsolute(d));
    bins.set(name, dirs.map((d) => path.join(d, file)).find((p) => { try { return fs.statSync(p).isFile(); } catch { return false; } }) ?? path.resolve('/', `${name} not found on PATH`, file));
  }
  return bins.get(name);
};
export const git = (root, ...args) => spawnSync(exe('git'), args, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 });
export const utf16 = (b) => (b[0] === 0xff && b[1] === 0xfe) || (b[0] === 0xfe && b[1] === 0xff);
export const decode = (b) => (b[0] === 0xff && b[1] === 0xfe ? b.toString('utf16le')
  : b[0] === 0xfe && b[1] === 0xff ? Buffer.from(b.subarray(0, b.length & ~1)).swap16().toString('utf16le') : b.toString('utf8'));
export const rel = (root, p) => path.relative(root, String(p ?? '')).replace(/\\/g, '/');
export const quoteOf = (b) => b.split('\n').filter((l) => l.startsWith('>')).map((l) => l.replace(/^> ?/, '')).join('\n');
export const idsIn = (t) => [...t.matchAll(/^- id:[ \t]*(\S+)[ \t]*\r?$/gm)].map((m) => m[1]);
export const proposedOn = (b) => (/^- status:[ \t]*\S+[ \t]+\d{4}-\d{2}-\d{2}[ \t]+by[ \t]+review:/m.test(b) ? undefined : /^- proposed:[ \t]*dream[ \t]+(\d{4}-\d{2}-\d{2})[ \t]*$/m.exec(b)?.[1]);
export const reviewOn = (b) => /^- review:[ \t]*(\d{4}-\d{2}-\d{2})[ \t]*$/m.exec(b)?.[1];
export const statusOf = (b) => /^- status:[ \t]*(\S.*)$/m.exec(b)?.[1].trim();
export const replacedBy = (status) => status && /^\S+[ \t]+\d{4}-\d{2}-\d{2}[ \t]+by[ \t]+((?=[\w.-]*[\d-])[A-Za-z0-9][\w.-]*)[ \t]*(?::|$)/.exec(status)?.[1];
export const ended = (b) => !proposedOn(b) && /^- status:[ \t]*(superseded|expired|done)\b/m.test(b);
export const configDir = () => process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');

export function toplevel(dir) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.git'))) return d;
    if (path.dirname(d) === d) return path.resolve(dir);
  }
}
export function inRepo(root, p) {
  try {
    let q = path.resolve(p);
    while (!fs.lstatSync(q, { throwIfNoEntry: false })) { if (path.dirname(q) === q) return false; q = path.dirname(q); }
    const real = fs.realpathSync.native(q);
    const base = fs.realpathSync.native(root);
    return real === base || real.startsWith(base + path.sep);
  } catch { return false; }
}

export const under = (root, d, seen) => {
  if (d === MAP && !inRepo(root, path.join(root, MAP))) throw new Error('the map folder is a link out of the repo');
  return walk(root, d, seen);
};
const walk = (root, d, seen) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => {
  const p = `${d}/${e.name}`;
  if (!seen) return e.isDirectory() ? under(root, p) : e.isFile() || e.isSymbolicLink() ? [p] : [];
  const st = e.isSymbolicLink() ? fs.statSync(path.join(root, p), { throwIfNoEntry: false }) : e;
  if (!st) { fs.lstatSync(path.join(root, p)); return []; }
  if (e.isSymbolicLink() && !inRepo(root, path.join(root, p))) { if (st.isDirectory()) throw new Error('a link out of the repo'); return [p]; }
  if (!st.isDirectory()) return st.isFile() ? [p] : [];
  const real = fs.realpathSync(path.join(root, p));
  if (seen.has(real)) return [];
  seen.add(real);
  return under(root, p, seen);
});
export const mapMd = (root) => under(root, MAP).filter((p) => p.endsWith('.md') && !p.includes('/.dream-run/') && !p.startsWith(`${MAP}/drafts/`));
export const mapIdsOf = (root) => { try { return new Set(mapMd(root).flatMap((f) => { const b = readMapFile(root, f); if (!b) throw new Error('unreadable'); return idsIn(decode(b)); })); } catch { return null; } };

export function gitDir(root) {
  let dir = path.join(root, '.git');
  if (fs.statSync(dir).isFile()) dir = path.resolve(root, /^gitdir:\s*(.+?)\s*$/m.exec(fs.readFileSync(dir, 'utf8'))[1]);
  try { dir = path.resolve(dir, fs.readFileSync(path.join(dir, 'commondir'), 'utf8').trim()); } catch {}
  return dir;
}
export const repoKey = (root) => crypto.createHash('sha256').update(fs.realpathSync.native(gitDir(root))).digest('hex').slice(0, 16);

function ignoreCase(root) {
  try {
    const dir = gitDir(root);
    let core = false, on = false;
    for (let line of fs.readFileSync(path.join(dir, 'config'), 'utf8').split(/\r?\n/)) {
      const s = /^\s*\[([^\]]*)\](.*)$/.exec(line);
      if (s) [core, line] = [s[1].trim().toLowerCase() === 'core', s[2]];
      const kv = /^\s*ignorecase\s*(?:=\s*("?)([^"#;]*)\1)?\s*(?:[#;].*)?$/i.exec(line);
      if (core && kv) on = kv[2] === undefined || /^(true|yes|on|[+-]?0*[1-9]\d*)$/i.test(kv[2].trim());
    }
    return on;
  } catch { return false; }
}

const IGNORE = `${MAP}/index.ignore`;
export const gitWhy = (r) => (r.error ? 'git was not found on PATH' : /safe\.directory/.test(r.stderr ?? '') ? "git does not trust this folder (another user owns it; see git's safe.directory)" : "git could not list this repository's files");
const excluded = (ls) => ls.flatMap((l) => [`:(exclude,glob)${l}`, `:(exclude,glob)${l}/**`]);
export function index(root, notes = []) {
  let skip = [];
  try { const b = readMapFile(root, IGNORE); if (b) skip = decode(b).split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.replace(/^\/+/, '')).filter(Boolean); } catch {}
  const list = (ls) => git(root, 'ls-files', '-z', '--cached', ...(ls.length ? ['--', ...excluded(ls)] : []));
  let tracked = list(skip);
  if (tracked.status !== 0 && skip.length && !tracked.error) {
    tracked = list([]);
    if (tracked.status === 0) notes.push(`second-brain: git rejected a line of ${IGNORE}, so the index does not use that file this session.`);
  }
  if (tracked.status !== 0) {
    if (fs.existsSync(path.join(root, '.git'))) notes.push(`second-brain: the project map needs git, and ${gitWhy(tracked)}, so this session has no map.`);
    return null;
  }
  const fold = ignoreCase(root) ? (p) => p.replace(/[A-Z]+/g, (s) => s.toLowerCase()) : (p) => p;
  const known = new Set(tracked.stdout.split('\0').filter((p) => p.slice(0, MAP.length + 1).toLowerCase() === `${MAP}/`).map(fold));
  let fresh = [];
  try { fresh = under(root, MAP).filter((p) => !known.has(fold(p))).sort(); } catch {}
  const byDir = new Map();
  for (const p of [...tracked.stdout.split('\0'), ...fresh]) {
    if (!DOC.test(p) || (p.startsWith('.claude/rules/') && p.endsWith('.md'))) continue;
    if (p.startsWith(`${MAP}/.dream-run/`)) continue;
    const i = p.lastIndexOf('/');
    const d = i < 0 ? '.' : p.slice(0, i);
    if (!byDir.has(d)) byDir.set(d, []);
    byDir.get(d).push(p.slice(i + 1));
  }
  if (byDir.has(MAP)) byDir.set(MAP, catalog(root, byDir.get(MAP)));
  return byDir.size ? `${HEADER}\n${[...byDir].map(([d, f]) => `${safeName(d)}/: ${f.map(safeName).join(', ')}`).join('\n')}\n` : '';
}

export const localDate = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const FRONT = /^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n/;
function catalog(root, files) {
  const today = localDate();
  let any = false;
  const parts = files.map((f) => {
    let t;
    try { const b = readMapFile(root, `${MAP}/${f}`); if (!b) return f; t = decode(b); } catch { return f; }
    const fm = FRONT.exec(t);
    const desc = fm && /^name:[ \t]*\S/m.test(fm[1]) ? /^description:[ \t]*(\S.*?)[ \t]*\r?$/m.exec(fm[1])?.[1] : null;
    if (!desc) return f;
    any = true;
    const es = entries(t);
    const due = es.filter((b) => !ended(b) && reviewOn(b) < today).length;
    const prop = es.filter(proposedOn).length;
    const d = desc.replace(/\s+/g, ' ').replace(/,\s*/g, '; ');
    const counts = `${es.length} ${es.length === 1 ? 'entry' : 'entries'}${due ? `, ${due} due` : ''}${prop ? `, ${prop} proposed` : ''}`;
    return { full: `${f} (${d.length > 80 ? `${d.slice(0, 79)}…` : d}; ${counts})`, short: `${f} (${counts})` };
  });
  if (!any) return files;
  const full = parts.map((p) => (typeof p === 'string' ? p : p.full));
  return full.join(', ').length <= 3000 ? full : parts.map((p) => (typeof p === 'string' ? p : p.short));
}

export const stateDir = (root, data) => path.join(data, 'repos', repoKey(root));
export const loadState = (dir) => {
  let s = {};
  try { s = JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8')); } catch {}
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
  s = obj(s) ?? {};
  const p = obj(s.pending);
  return { ...s, seen: obj(s.seen) ?? {}, lastDream: typeof s.lastDream === 'string' && !Number.isNaN(Date.parse(s.lastDream)) ? s.lastDream : null, pending: p && typeof p.line === 'string' && obj(p.prevSeen) ? p : null };
};
export const dreamDate = (st) => (typeof st.lastDreamDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(st.lastDreamDate) ? st.lastDreamDate : st.lastDream?.slice(0, 10) ?? null);
export const knownDirs = (dir) => { try { return [...new Set(fs.readFileSync(path.join(dir, 'dirs.log'), 'utf8').split(/\r?\n/).filter(Boolean))]; } catch { return []; } };
function drafts(root) {
  const out = [];
  for (const d of ['rules', 'agents']) try { for (const f of fs.readdirSync(path.join(root, '.claude', d))) if (f.endsWith('.md.draft')) out.push(`.claude/${d}/${f}`); } catch {}
  try { for (const d of fs.readdirSync(path.join(root, '.claude', 'skills'))) if (fs.existsSync(path.join(root, '.claude', 'skills', d, 'SKILL.md.draft'))) out.push(`.claude/skills/${d}/SKILL.md.draft`); } catch {}
  return out.sort();
}
export function waiting(root) {
  let proposed = 0;
  try { for (const f of mapMd(root)) { const b = readMapFile(root, f); if (b) proposed += entries(decode(b)).filter(proposedOn).length; } } catch {}
  const d = drafts(root).length;
  if (!proposed && !d) return '';
  const parts = [proposed ? `${proposed} proposed ${proposed === 1 ? 'entry' : 'entries'}` : '', d ? `${d} draft${d === 1 ? '' : 's'}` : ''].filter(Boolean);
  return `second-brain: waiting for review: ${parts.join(' and ')}. ${reviewStep(root)}.`;
}
export const reviewStep = (root) => (fs.existsSync(path.join(root, '.claude', 'skills', 'map-review', 'SKILL.md')) ? 'Run /map-review' : 'Run /second-brain:setup, which adds /map-review, then /map-review');
export function dreamLeft(root, data) {
  const f = path.join(stateDir(root, data), 'dream.lock');
  if (!fs.existsSync(f)) return '';
  return 'second-brain: a dream is running in another session, or stopped before it finished. If none is running, run /second-brain:dream: it offers to abort the old one.';
}
function cleanupDays() {
  try {
    const v = JSON.parse(fs.readFileSync(path.join(configDir(), 'settings.json'), 'utf8')).cleanupPeriodDays;
    return Number.isFinite(v) && v >= 1 ? v : 30;
  } catch { return 30; }
}
const grown = (p, size) => { try { return fs.statSync(p).size > (size ?? 0); } catch { return false; } };
export const unseenIn = (dirs, seen, current = null) => dirs.flatMap((d) => {
  let names = [];
  try { names = fs.readdirSync(d); } catch {}
  return names.filter((f) => f.endsWith('.jsonl') && f !== current && (!Object.hasOwn(seen, f) || grown(path.join(d, f), seen[f]))).map((f) => path.join(d, f));
});
export function lastDream(root, st) {
  if (!st.pending) return null;
  const here = fs.realpathSync.native(root);
  const at = typeof st.pending.root === 'string' && fs.existsSync(st.pending.root) ? st.pending.root : here;
  const tips = [...(git(at, 'for-each-ref', '--format=%(objectname)', 'refs/heads').stdout?.split('\n') ?? []), git(at, 'rev-parse', '--verify', '-q', 'HEAD').stdout?.trim()].filter(Boolean);
  const kept = tips.length > 0 && git(at, 'grep', '-q', '-F', '-e', st.pending.line, ...tips, '--', `${MAP}/dreams.md`).status === 0;
  const work = (() => { try { return fs.readFileSync(path.join(at, MAP, 'dreams.md'), 'utf8'); } catch { return ''; } })();
  return { at, here, kept, waits: !kept && work.includes(st.pending.line) };
}
function logWaits(root, st) {
  if (!st.pending || !st.lastDream) return false;
  const at = typeof st.pending.root === 'string' && fs.existsSync(st.pending.root) ? st.pending.root : root;
  try {
    if (!fs.readFileSync(path.join(at, MAP, 'dreams.md'), 'utf8').includes(st.pending.line)) return false;
    let g = path.join(at, '.git');
    if (fs.statSync(g).isFile()) g = path.resolve(at, /^gitdir:\s*(.+?)\s*$/m.exec(fs.readFileSync(g, 'utf8'))[1]);
    return fs.statSync(path.join(g, 'index')).mtimeMs < Date.parse(st.lastDream);
  } catch { return false; }
}
export function dreamDue(root, data, transcriptPath, now = Date.now()) {
  const dir = stateDir(root, data);
  const st = loadState(dir);
  const dirs = knownDirs(dir);
  const here = transcriptPath ? path.dirname(transcriptPath) : null;
  if (here && !dirs.includes(here)) { fs.mkdirSync(dir, { recursive: true }); fs.appendFileSync(path.join(dir, 'dirs.log'), `${here}\n`); dirs.push(here); }
  const unseen = unseenIn(dirs, st.seen, transcriptPath ? path.basename(transcriptPath) : null);
  const day = 864e5;
  const keep = cleanupDays();
  let expiring = 0, oldest = now;
  for (const p of unseen.slice(0, 50)) {
    let m;
    try { m = fs.statSync(p, { throwIfNoEntry: false })?.mtimeMs; } catch {}
    if (m === undefined) continue;
    oldest = Math.min(oldest, m);
    if (m < now - (keep - 5) * day) expiring++;
  }
  const n = unseen.length;
  const days = (now - (st.lastDream ? Date.parse(st.lastDream) : oldest)) / day;
  if (!(n >= 10 || (days >= 7 && n >= 3) || expiring > 0)) return '';
  if (logWaits(root, st)) return `second-brain: a dream would be due (${n} new session${n === 1 ? '' : 's'}), but the last dream's line in ${MAP}/dreams.md is not committed. ${reviewStep(root)} and commit that file with the review; the next dream waits for it.`;
  return `second-brain: a dream is due: ${n} new session${n === 1 ? '' : 's'} since ${st.lastDream ? `the dream of ${dreamDate(st)}` : 'tracking began'}`
    + `${expiring ? `; ${expiring} will be deleted by Claude Code's cleanup within 5 days` : ''}. Run /second-brain:dream.`;
}

export const CAP = 10_000;
const notListed = (n) => `(${n} more ${n === 1 ? 'directory' : 'directories'} not listed: session start is past the `
  + '10,000-character limit of one hook output.)';
export const DUE = 'A dream is due for this project\'s team memory. After the person\'s current task, say so, then start '
  + 'the second-brain:dream skill unless they decline.';
export function startText(idx, due = false) {
  const end = due ? `${NAME}\n${DUE}` : NAME;
  const full = idx ? `${INSTRUCTION}\n\n${idx}\n${end}` : `${INSTRUCTION}\n\n${end}`;
  let [head, ...dirs] = (idx ?? '').trimEnd().split('\n');
  if (full.length <= CAP) return { text: full, listed: dirs.length, total: dirs.length };
  const m = dirs.findIndex((l) => l.startsWith(`${MAP}/: `));
  if (m > 0) dirs = [dirs[m], ...dirs.slice(0, m), ...dirs.slice(m + 1)];
  const fixed = INSTRUCTION.length + 2 + head.length + 1 + 2 + end.length;
  const listed = [];
  let used = fixed;
  for (const d of dirs) if (used + d.length + 1 + notListed(dirs.length - listed.length - 1).length <= CAP) { listed.push(d); used += d.length + 1; }
  return { text: `${INSTRUCTION}\n\n${[head, ...listed].join('\n')}\n${notListed(dirs.length - listed.length)}\n\n${end}`, listed: listed.length, total: dirs.length };
}

const marker = (id) => path.join(os.tmpdir(), `project-map-${String(id).replace(/[^\w-]/g, '')}.pending`);
export const openEpoch = (id) => fs.writeFileSync(marker(id), '');
export function takeForce(id) {
  try { fs.unlinkSync(marker(id)); return FORCE; } catch { return ''; }
}

export const entries = (text) => text.replace(/^﻿/, '').replace(/\r/g, '').split(/^(?=#{1,3} )/m).filter((b) => b.startsWith('### ') && /^>/m.test(b)).map((b) => b.trim());

const WORD = /[\p{L}\p{N}]+/gu;
const WORD_CHAR = /[\p{L}\p{N}]/u;
export const words = (s) => String(s).toLowerCase().match(WORD) ?? [];
const startsWord = (low, i) => {
  if (i === 0) return true;
  const lo = low.charCodeAt(i - 1), hi = low.charCodeAt(i - 2);
  return !WORD_CHAR.test(lo >= 0xdc00 && lo < 0xe000 && hi >= 0xd800 && hi < 0xdc00 ? low.slice(i - 2, i) : low[i - 1]);
};
const SCAN_BUDGET = 200_000;
let lastLow, lastWords;
const wordsOf = (low) => (low === lastLow ? lastWords : (lastWords = words((lastLow = low))));
const scan = (w, low) => {
  let work = 0;
  for (let i = low.indexOf(w[0]); i >= 0; i = low.indexOf(w[0], i + 1)) {
    if (!startsWord(low, i)) continue;
    WORD.lastIndex = i;
    let k = 0;
    while (k < w.length && WORD.exec(low)?.[0] === w[k]) k++;
    if (k === w.length) return true;
    if ((work += k + 1) > SCAN_BUDGET) return null;
  }
  return false;
};
const run = (w, t) => {
  const f = [0];
  for (let i = 1, k = 0; i < w.length; i++) { while (k && w[i] !== w[k]) k = f[k - 1]; if (w[i] === w[k]) k++; f[i] = k; }
  for (let i = 0, k = 0; i < t.length; i++) { while (k && t[i] !== w[k]) k = f[k - 1]; if (t[i] === w[k]) k++; if (k === w.length) return true; }
  return false;
};
const holds = (w, low) => scan(w, low) ?? run(w, wordsOf(low));
export const foundIn = (quote, low) => quote.split(/…|\.\.\./).map(words).filter((w) => w.length >= 3).every((w) => holds(w, low));
export const sourcePath = (src) => {
  const depth = [];
  let d = 0;
  for (const c of src.split('')) { if (c === ')') d--; depth.push(d); if (c === '(') d++; if (d < 0) break; }
  const paired = d === 0 && depth.length === src.length;
  for (const m of src.matchAll(/[\w.-]+(?:\/[\w.-]+)*\.\w+/g)) {
    if (/:\/\/\S*$/.test(src.slice(0, m.index))) continue;
    const p = m[0].replace(/^\.\//, '');
    if ((p.includes('/') || DOC.test(p)) && !p.split('/').includes('..')) return paired && depth[m.index] > 0 ? undefined : p;
  }
};
const flat = (s) => s.replace(/[ \t]+/g, ' ');
function shown(all, output) {
  const out = flat(output);
  const lines = all.map((b) => [...new Set(b.split('\n').map((l) => flat(l).trim()).filter(Boolean))]);
  const count = new Map();
  for (const ls of lines) for (const l of ls) count.set(l, (count.get(l) ?? 0) + 1);
  return lines.map((ls) => ls.some((l) => (/^(### |>\s*\S)/.test(l) || (!l.startsWith('>') && count.get(l) === 1)) && out.includes(l)));
}
export const refinder = (root) => {
  const docs = new Map();
  let base;
  return (at, quote) => {
    try {
      const p = path.join(root, at);
      const st = fs.statSync(p, { throwIfNoEntry: false });
      if (!st?.isFile()) return false;
      if (!docs.has(at)) {
        base ??= fs.realpathSync.native(root);
        const real = fs.realpathSync.native(p);
        docs.set(at, st.size <= MAP_CAP && (real === base || real.startsWith(base + path.sep)) ? decode(fs.readFileSync(p)).toLowerCase() : null);
      }
      return docs.get(at) === null ? null : foundIn(quote, docs.get(at));
    } catch { return null; }
  };
};

const catFile = (root, specs) => {
  const out = spawnSync(exe('git'), ['cat-file', '--batch'], { cwd: root, input: specs.map((s) => `${s}\n`).join(''), maxBuffer: 64 << 20 }).stdout ?? Buffer.alloc(0);
  const got = [];
  let at = 0;
  for (let i = 0; i < specs.length && at < out.length; i++) {
    const nl = out.indexOf(10, at);
    if (nl < 0) break;
    const m = /^([0-9a-f]+) (\w+) (\d+)$/.exec(out.toString('utf8', at, nl));
    if (!m) { at = nl + 1; continue; }
    got[i] = { oid: m[1], type: m[2], body: out.subarray(nl + 1, nl + 1 + Number(m[3])) };
    at = nl + 1 + Number(m[3]) + 1;
  }
  return got;
};
const fileNames = (tree) => {
  const names = [];
  for (let at = 0; at < tree.body.length;) {
    const sp = tree.body.indexOf(32, at), nul = tree.body.indexOf(0, sp);
    if (sp < 0 || nul < 0) break;
    if (tree.body.toString('latin1', at, sp).startsWith('100')) names.push(tree.body.toString('utf8', sp + 1, nul));
    at = nul + 1 + tree.oid.length / 2;
  }
  return names;
};
export function headTexts(root, files) {
  const named = files.filter((f) => !/[\r\n]/.test(f));
  const folds = ignoreCase(root);
  const got = catFile(root, [...named.map((f) => `HEAD:${f}`), ...(folds ? [`HEAD:${MAP}`] : [])]);
  const heads = new Map();
  named.forEach((f, i) => got[i]?.type === 'blob' && heads.set(f, got[i].body));
  const tree = folds ? got[named.length] : null;
  const lost = named.filter((f) => !heads.has(f) && !f.slice(MAP.length + 1).includes('/'));
  if (!lost.length || tree?.type !== 'tree') return heads;
  const fold = (p) => p.replace(/[A-Z]+/g, (s) => s.toLowerCase());
  const names = fileNames(tree);
  const pairs = lost.flatMap((f) => { const ts = names.filter((t) => fold(t) === fold(f.slice(MAP.length + 1))); return ts.length === 1 ? [[f, `${MAP}/${ts[0]}`]] : []; });
  if (pairs.length) catFile(root, pairs.map(([, t]) => `HEAD:${t}`)).forEach((b, i) => b?.type === 'blob' && heads.set(pairs[i][0], b.body));
  return heads;
}

export function labels(root, file, output, heads) {
  let bytes;
  try { bytes = readMapFile(root, file); } catch (e) { if (e.code === 'ENOENT') return ''; throw e; }
  if (bytes === null) { if (!fs.existsSync(path.join(root, file))) return ''; throw new Error('not a regular file under 4 MB inside the repo'); }
  if (output?.includes('\0') && utf16(bytes)) output = undefined;
  const all = entries(decode(bytes));
  if (!all.length) return '';
  const head = (heads ?? headTexts(root, [file])).get(file);
  const held = new Set(head ? entries(decode(head)) : []);
  const seen = output === undefined ? null : shown(all, output);
  const picked = all.map((b, i) => !seen || !held.has(b) || seen[i]);
  const refind = refinder(root);
  let ids;
  const mapIds = () => (ids === undefined ? (ids = mapIdsOf(root)) : ids);
  const today = localDate();
  const plain = [];
  const out = all.flatMap((b, i) => {
    if (!picked[i]) return [];
    const src = /^- source:(.*)$/m.exec(b)?.[1] ?? '';
    const date = /(\d{4}-\d{2}-\d{2})\s*$/.exec(src)?.[1];
    const at = sourcePath(src);
    const ls = held.has(b) ? [] : [UNREVIEWED];
    const status = statusOf(b);
    const cut = status?.lastIndexOf(' ', 60);
    if (status) ls.push(`status: ${status.length <= 60 ? status : `${status.slice(0, cut > 0 ? cut : 60)}…`}`);
    const proposed = proposedOn(b);
    if (proposed) ls.push(`proposed by a dream ${proposed}, not yet accepted`);
    const review = !ended(b) && reviewOn(b);
    if (review && review < today) ls.push(`review due since ${review}`);
    const by = replacedBy(status);
    if (by && mapIds()?.size && !mapIds().has(by)) ls.push(`replaced by ${by}, which the map does not hold`);
    if (!at) ls.push(`unverified quote${date ? `, captured ${date}` : ''}`);
    else {
      const found = refind(at, quoteOf(b));
      if (found === null) ls.push(`cannot read ${at}; check it${date ? `, captured ${date}` : ''}`);
      else if (!found) ls.push(`not found word for word in ${at}; check it${date ? `, captured ${date}` : ''}`);
    }
    if (!ls.length) return [];
    const line = `${i + 1}. ${b.split('\n')[0].slice(4)}: ${ls.join('; ')}`;
    if (ls.length === 1 && ls[0].startsWith('unverified quote')) plain.push({ i, date, line });
    return [line];
  });
  const runs = [];
  for (const { i, date } of plain) {
    const r = runs.at(-1);
    if (r && date && r.date === date && r.to === i - 1) r.to = i; else runs.push({ from: i, to: i, date });
  }
  const grouped = runs.length ? `unverified quote, committed: entries ${runs.map((r) => `${r.from + 1}${r.to > r.from ? `-${r.to + 1}` : ''}${r.date ? ` (captured ${r.date})` : ''}`).join(', ')}` : '';
  if (!out.length) return '';
  const note = (ls) => (ls.some((l) => l.includes('unverified quote')) ? `${UNVERIFIED_NOTE}\n` : '');
  const top = `[project map] Labels on the entries of ${safeName(file)}${output === undefined ? '' : ' not yet committed, and on those this output shows'}, in file order:\n`;
  const solo = new Set(plain.map((p) => p.line));
  const short = grouped ? [grouped, ...out.filter((l) => !solo.has(l))] : out;
  const brief = `${top}${short.join('\n')}\n${note(short)}`;
  if (brief.length <= CAP) return brief;
  const tail = (k, n = out.length - k) => (k ? `(${n} more ${n === 1 ? 'label' : 'labels'} not shown: treat every entry after entry ${parseInt(out[k - 1], 10)} `
    : `(${n} ${n === 1 ? 'label' : 'labels'} not shown: treat every entry `) + 'in this file as unreviewed and unverified.)\n';
  const whole = `${top}${out.join('\n')}\n${note(out)}`;
  if (whole.length <= CAP) return whole;
  let k = 0;
  for (let used = top.length + note(out).length; k < out.length && used + out[k].length + 1 + tail(k + 1).length <= CAP; k++) used += out[k].length + 1;
  return `${top}${out.slice(0, k).map((l) => `${l}\n`).join('')}${tail(k)}${note(out.slice(0, k))}`;
}

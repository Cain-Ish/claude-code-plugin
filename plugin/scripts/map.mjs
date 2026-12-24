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
- verified: <YYYY-MM-DD> <how you know it holds, such as "stated by the PM">

End the source line with the date, as YYYY-MM-DD; put any other detail in parentheses before it.
If a decision holds only until a known date, add the line: - review: <YYYY-MM-DD>
When a new entry replaces, narrows or ends an existing one, keep the old entry and add this line under its verified line:
- status: <superseded|narrowed|expired|done> <YYYY-MM-DD> by <the new entry's id>: <what still holds>

Never write session ids, email addresses or absolute file paths into an entry. The map is plain files in this
repository: your changes to it stay in the working tree and are reviewed with the commit, like any other change.`;

export const SOURCE = 'Before you follow an entry of `.project-map/`, check that its source still says it; if not, follow the source.';

export const NAME = 'When you finish, name each of this project\'s recorded decisions you followed and its source, as the '
  + 'map entry or document gives it, unless you named it earlier in this session. Do not name a decision you did not '
  + 'follow, one whose status line says it no longer holds, or a source the record does not give.';

export const OFFER = 'When what you record is a rule that a tool can enforce, such as a format, an import or a forbidden call, '
  + 'offer the user a check for it: a lint rule, a test or a hook. For a procedure that repeats, offer a skill; for a '
  + 'rule about certain files, a path rule. Add none of them unasked.';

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
export const proposedOn = (b) => (/^- status:[ \t]*\S+[ \t]+\d{4}-\d{2}-\d{2}[ \t]+by[ \t]+review:/m.test(b) ? undefined : /^- proposed:[ \t]*dream[ \t]+(\d{4}-\d{2}-\d{2})[ \t]*$/m.exec(b)?.[1]);
export const configDir = () => process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');

export function toplevel(dir) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.git'))) return d;
    if (path.dirname(d) === d) return path.resolve(dir);
  }
}
const within = (base, real) => real === base || real.startsWith(base.endsWith(path.sep) ? base : base + path.sep);
const lstat = (p) => { try { return fs.lstatSync(p, { throwIfNoEntry: false }); } catch (e) { if (e.code !== 'ENOTDIR') throw e; } };
export function inRepo(root, p) {
  try {
    let q = path.resolve(p);
    while (!lstat(q)) { if (path.dirname(q) === q) return false; q = path.dirname(q); }
    return within(fs.realpathSync.native(root), fs.realpathSync.native(q));
  } catch { return false; }
}

const under = (root, d) => {
  if (d === MAP && !inRepo(root, path.join(root, MAP))) throw new Error('the map folder is a link out of the repo');
  return fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? under(root, `${d}/${e.name}`) : e.isFile() || e.isSymbolicLink() ? [`${d}/${e.name}`] : []));
};
export const mapMd = (root) => under(root, MAP).filter((p) => p.endsWith('.md') && !p.includes('/.dream-run/') && !p.startsWith(`${MAP}/drafts/`));

export function gitDir(root) {
  let dir = path.join(root, '.git');
  if (fs.statSync(dir).isFile()) dir = path.resolve(root, /^gitdir:\s*(.+?)\s*$/m.exec(fs.readFileSync(dir, 'utf8'))[1]);
  try { dir = path.resolve(dir, fs.readFileSync(path.join(dir, 'commondir'), 'utf8').trim()); } catch {}
  return dir;
}
export const repoKey = (root) => crypto.createHash('sha256').update(fs.realpathSync.native(gitDir(root))).digest('hex').slice(0, 16);

export const gitWhy = (r) => (r.error ? 'git was not found on PATH' : /safe\.directory/.test(r.stderr ?? '') ? "git does not trust this folder (another user owns it; see git's safe.directory)" : "git could not read this repository");
export const stateDir = (root, data) => path.join(data, 'repos', repoKey(root));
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
  return `second-brain: waiting for review: ${parts.join(' and ')}. Ask Claude to review the team memory; if .project-map/README.md has no section "Reviewing the map", run /second-brain:setup first.`;
}
export function dreamLeft(root, data) {
  const f = path.join(stateDir(root, data), 'dream.lock');
  if (!fs.existsSync(f)) return '';
  return 'second-brain: a 2.7.0 dream stopped before it finished; see the README\'s "From 2.7".';
}
const same = (s) => s.replace(/\s+/g, ' ');
export const TEXTS = [
  ['the capture instruction', INSTRUCTION, 'keeps a map of its knowledge in the folder .project-map/'],
  ['the source check', SOURCE, 'Before you follow an entry of `.project-map/`'],
  ['the naming line', NAME, "name each of this project's recorded decisions you followed"],
  ['the offer line', OFFER, 'When what you record is a rule that a tool can enforce'],
];
export function missing(root, whole) {
  const held = ['CLAUDE.md', '.claude/CLAUDE.md'].map((f) => { try { const b = readMapFile(root, f); return b ? same(decode(b)) : ''; } catch { return ''; } });
  return TEXTS.filter(([, t, phrase]) => !held.some((h) => h.includes(whole ? same(t) : phrase)));
}
export const leadOf = (texts) => texts.map(([, t]) => t).join('\n\n');
export const entries = (text) => text.replace(/^﻿/, '').replace(/\r/g, '').split(/^(?=#{1,3} )/m).filter((b) => b.startsWith('### ') && /^>/m.test(b)).map((b) => b.trim());

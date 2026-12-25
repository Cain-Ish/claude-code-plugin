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

export const INSTRUCTION = `This project's decisions are kept in \`.project-map/\`, one topic file per area. Before you change an area, read its
file. When someone states a decision or rule for this project, or a document from outside this repository sets one, add
it there, as \`.project-map/README.md\` shows, and mark an older one that it replaces.`;

export const SOURCE = 'Before you follow an entry that came from a document, check that the document still says it; if not, follow the document.';

export const NAME = `When you finish, name each recorded decision you followed and who or what it came from, unless you named it earlier in
this session; not one that has ended.`;

export const OFFER = 'When a tool could enforce a rule you recorded, offer the user a check for it; do not add it unasked.';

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
  return `team-decisions: waiting for review: ${parts.join(' and ')}. Ask Claude to review the team memory; if .project-map/README.md has no section "Reviewing the map", run /team-decisions:setup first.`;
}
export function dreamLeft(root, data) {
  const f = path.join(stateDir(root, data), 'dream.lock');
  if (!fs.existsSync(f)) return '';
  return 'team-decisions: a 2.7.0 dream stopped before it finished; see https://github.com/Cain-Ish/claude-code-plugin/blob/main/CHANGELOG.md#from-27.';
}
export const same = (s) => s.replace(/\s+/g, ' ');
export const TEXTS = [
  ['the capture instruction', INSTRUCTION, 'decisions are kept in `.project-map/`', 'keeps a map of its knowledge in the folder .project-map/'],
  ['the source check', SOURCE, 'Before you follow an entry that came from a document', 'Before you follow an entry of `.project-map/`'],
  ['the naming line', NAME, 'name each recorded decision you followed', "name each of this project's recorded decisions you followed"],
  ['the offer line', OFFER, 'When a tool could enforce a rule you recorded', 'When what you record is a rule that a tool can enforce'],
];
export function missing(root, whole) {
  const held = ['CLAUDE.md', '.claude/CLAUDE.md'].map((f) => { try { const b = readMapFile(root, f); return b ? same(decode(b)) : ''; } catch { return ''; } });
  return TEXTS.filter(([, t, ...phrases]) => !held.some((h) => (whole ? [same(t)] : phrases).some((p) => h.includes(p))));
}
export const leadOf = (texts) => texts.map(([, t]) => t).join('\n\n');
export const entries = (text) => text.replace(/^﻿/, '').replace(/\r/g, '').split(/^(?=#{1,3} )/m).filter((b) => b.startsWith('### ') && /^>/m.test(b)).map((b) => b.trim());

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

export const NAME = `When you finish, name each recorded decision you followed and who or what it came from, except one that has ended. Once a
reply has named a decision, later replies in this session leave it out.`;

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

export const gitWhy = (r) => (r.error ? 'git was not found on PATH' : /safe\.directory/.test(r.stderr ?? '') ? "git does not trust this folder (another user owns it; see git's safe.directory)" : "git could not read this repository");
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
export const LONG = 16000;
const plain = (b) => decode(b).replace(/^\ufeff/, '').replace(/\r/g, '').replace(/\t/g, ' ');
const FRONT = /^---\n(?:#(?!#).*\n|\w[\w-]* *:.*\n(?:(?: |-(?!--)).*\n)*|\n)*?---(?=\n|$)/;
export const topicFiles = (root) => mapMd(root).filter((f) => ![`${MAP}/readme.md`, `${MAP}/dreams.md`].includes(f.toLowerCase())).sort();
const ENDED = /^(expired|done)\b[\s,]*($|[:;.]|((on|since) )?\d{4}-|by\b)|:\s*nothing( of it)?( remains| is left|( still)? holds)?\s*([.;].*)?$/i;
const readme = 'When the user states a decision or rule, even in passing, record it before you finish; its README shows how. Read that only to record or review decisions.';
export function topics(root, room, wide) {
  const lines = [], names = [];
  let named = false, gaps = '';
  try {
    for (const f of topicFiles(root)) {
      const b = readMapFile(root, f), text = b ? plain(b) : null;
      const front = FRONT.exec(text ?? '')?.[0] ?? '', all = entries(text ?? '');
      const other = all.reduce((t, e) => t.replace(e, () => ''), (text ?? '').slice(front.length)).replace(/^#.*$/gm, '').trim() || all.some((e) => /^####/m.test(e));
      const now = all.filter((e) => ![...e.matchAll(/^- status:[ \t]*(.+)$/gm)].some(([, s]) => ENDED.test(s.trim())));
      if (text !== null && !now.length && !other) continue;
      const about = /^description:[ \t]*([^\s>|].*)$/m.exec(front)?.[1];
      lines.push(`- \`${safeName(f)}\`: ${safeName(about ?? 'decisions on many areas').slice(0, 160)}${text?.length > LONG ? ` (long: ${about ? '' : 'before any change, '}search it for the words of that change and of its kind, such as "button" or "form", with the lines around them; do not read it whole)` : ''}`);
      if (text === null || other) { names.push(`${lines.at(-1)} (its decisions are not named here)`); gaps = ' Where a file says that its decisions are not named here, read it if its description fits your change.'; }
      else named = names.push(`- \`${safeName(f)}\`: ${[...new Set(now.map((e) => safeName(e.split('\n')[0].slice(4).trim().replace(/(?<=.): .*/, '')) + (/^- (proposed:|status:[ \t]*(replaced|superseded|expired|done)\b)/im.test(e) ? ' (see its status)' : '')))].join('; ')}`);
    }
  } catch { return ''; }
  const short = [`The names of this project's decisions in force, ${gaps ? '' : 'all of them, '}by file. Most changes touch none: then do the work at once, as you would without them, and look nothing up in \`${MAP}/\`. When a name fits your change, search its file for that name, with the 8 lines after each match, in parallel with anything else you read, and tell the user once in this session who made it.${gaps} ${readme}`, ...names].join('\n');
  if (named && short.length <= wide) return short;
  if (room < 700) return '';
  if (!lines.length) return `\`${MAP}/\` holds no decision yet, so do not look there before a change. ${readme}`;
  const head = "These files hold this project's decisions. Read the ones that your change touches together with the code, in the same step";
  let n = 0;
  for (let left = room - 400; n < lines.length && (left -= Buffer.byteLength(lines[n]) + 1) >= 0;) n++;
  if (n < lines.length) return [`${head}. ${readme}`, ...lines.slice(0, n), `- ${lines.length - n} more are not named here: if none above fits, list \`${MAP}/\``].join('\n');
  return [`${head}; if none fits, do not look in \`${MAP}/\`. ${readme}`, ...lines].join('\n');
}
const FIELD = /^(>|\s*$|- (id|source|verified|review|status|proposed|origin|when|check):)/;
export function rules(root, room) {
  const by = new Map();
  let size = 420;
  try {
    for (const f of topicFiles(root)) {
      let rest = plain(readMapFile(root, f)).replace(FRONT, '');
      for (const e of entries(rest)) {
        rest = rest.replace(e, () => '');
        const [title, ...body] = e.split('\n'), field = (k) => new RegExp(`^- ${k}:[ \\t]*(.+)$`, 'm').exec(e)?.[1].trim();
        const keys = body.flatMap((l) => /^- (\w+):/.exec(l)?.[1] ?? []);
        if (!body.every((l) => FIELD.test(l)) || new Set(keys).size < keys.length) return '';
        const status = field('status') ?? '';
        if (ENDED.test(status)) continue;
        const [, from, said] = /^([^(]*)(.*)$/.exec((field('source') ?? '').replace(/,\s*\d{4}-\d{2}-\d{2}(?![\w-])/, '')), who = from.trim() || 'a source not named';
        const rule = body.filter((l) => l.startsWith('>')).map((l) => l.slice(1).trim()).join(' '), area = title.slice(4).trim();
        const starts = rule.toLowerCase().startsWith(area.toLowerCase()) && !/^[\p{L}\p{N}]/u.test(rule.slice(area.length));
        const notes = [status, field('review') && `until ${field('review')}`, field('proposed') && 'proposed, not accepted yet'].filter(Boolean).join('; ');
        const line = safeName(`- ${notes && `[${notes}] `}${starts ? '' : `${area}: `}${rule}${said && ` ${said}`}`);
        if (!by.has(who)) size += who.length + 8;
        if ((size += line.length + 1) > room) return '';
        by.set(who, [...(by.get(who) ?? []), line]);
      }
      if (rest.replace(/^#.*$/gm, '').trim()) return '';
    }
  } catch { return ''; }
  if (!by.size) return '';
  return [`This project's decisions in force, all of them, by who made each; a note in brackets limits the one after it. Most changes touch none; follow one that yours touches. Work as you would without them, and look nothing up in \`${MAP}/\` for a change. ${readme}`, ...[...by].flatMap(([who, lines]) => ['', `From ${safeName(who)}:`, ...lines])].join('\n');
}

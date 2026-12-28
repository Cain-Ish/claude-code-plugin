import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { git, gitWhy, inRepo, configDir, utf16, decode, entries, topicFiles, missing, leadOf, same, LONG, MAP, NAME, TEXTS } from './map.mjs';

export const FILES = [
  ['CLAUDE.template.md', 'CLAUDE.md'],
  ['claude/skills/check-decisions/SKILL.md', '.claude/skills/check-decisions/SKILL.md', ['21c1853a83102a9c', '85faf7d8a82a0f2f']],
  ['claude/agents/decision-checker.md', '.claude/agents/decision-checker.md', ['f0eeade059f64cce', 'db8d8a11ea097023']],
  ['project-map/README.md', '.project-map/README.md', ['4a02743e2f4bc9d4', '293b97c319f11bf8', '15a4bb133893f00e', 'e2ebd48478e808f3', 'cbccf642101340f3', '9e06afcbd6df7b90', '505cba9cf93963ac', '6cd8e7c4265b0c02', 'edc8c955af1ce66d', 'daad3f8fd46d77ad']],
];
const RULE = '.claude/rules/project-map.md';
export const EARLIER = [
  ["This project's decisions live in `.project-map/`", 'after you have read the map yourself', [526, '4eb46b828452d3c0'], [441, 'ab601750780ccc2b'], [482, '47bd536c4fa48dc3'], [468, 'd11e63e3aee0160a']],
  ['This project keeps a map of its knowledge in the folder .project-map/.', 'receive or read a document from outside this repository', [1794, '105cdd6d3d4a4557'], [1750, 'f40fc1a9ad58d24e']],
  ['Before you follow an entry of `.project-map/`', 'check that its source still says it', [110, 'f4f5b774707dd066']],
  ["When you finish, name each of this project's recorded decisions you followed", 'or a source the record does not give', [304, 'efc977091f5c1ee3']],
  ['When what you record is a rule that a tool can enforce', 'offer the user a check for it: a lint rule', [282, 'b4125d7fe17d4877']],
];
const NAME_212 = `When you finish, name each recorded decision you followed and who or what it came from, unless you named it earlier in
this session; not one that has ended.`;
const POINTER = '## Team memory';
export const sum = (text) => crypto.createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);

export function shorten(text, body, other = '') {
  let t = text.replace(/\r\n/g, '\n'), intro = false;
  if (t.includes('\0')) return null;
  for (const [start, , ...known] of EARLIER) {
    for (let i = t.indexOf(start); i >= 0; i = t.indexOf(start, i + 1)) {
      const hit = known.find(([size, hash]) => sum(t.slice(i, i + size)) === hash);
      if (!hit) continue;
      intro ||= start === EARLIER[0][0];
      t = `${t.slice(0, i)}\0${t.slice(i + hit[0])}`;
    }
  }
  if (!t.includes('\0')) return t.includes(NAME_212) ? t.replace(NAME_212, () => NAME) : null;
  const left = same(`${t}\n${other}`);
  if ([...EARLIER.flatMap(([start, later]) => [start, later]), ...TEXTS.flatMap(([, , ...phrases]) => phrases)].some((p) => left.includes(p))) return null;
  const headed = t.includes(POINTER), put = headed ? (intro ? body : leadOf(TEXTS)) : `${POINTER}\n${body}`;
  return t.replace(/\0(\s*\0)*/, () => put).replace(/\n*\0/g, '');
}

export const there = (p) => { try { fs.lstatSync(p); return true; } catch { return false; } };
function autoMemoryOff(root) {
  if (process.env.CLAUDE_CODE_DISABLE_AUTO_MEMORY === '1') return true;
  const user = path.join(configDir(), 'settings.json');
  return [user, path.join(root, '.claude', 'settings.json'), path.join(root, '.claude', 'settings.local.json')].reduce((on, f) => {
    try { return JSON.parse(fs.readFileSync(f, 'utf8')).autoMemoryEnabled ?? on; } catch { return on; }
  }, true) === false;
}

export function setup(root, pluginRoot, wrote = []) {
  if (!fs.existsSync(path.join(root, '.git'))) return 'Setup runs at the top of a git repository. This folder is not one, so nothing was created.';
  let home = false;
  try { home = fs.realpathSync.native(root) === fs.realpathSync.native(os.homedir()); } catch {}
  if (home) return 'Setup runs in a project\'s repository, not in your home folder, whose .claude/ is your own Claude configuration. Nothing was created.';
  if (inRepo(root, configDir())) return 'Setup runs in a project\'s repository, and this one holds your own Claude configuration folder. Nothing was created.';
  const created = [], kept = [], refused = [], forYou = [], added = new Map();
  const head = git(root, 'branch', '--show-current');
  const branch = head.status ? 'a branch git did not name' : head.stdout.trim() ? `branch ${head.stdout.trim()}` : 'a detached HEAD';
  const before = (git(root, '--no-optional-locks', 'status', '--porcelain').stdout ?? '').split('\n').filter(Boolean).length;
  const instr = !there(path.join(root, 'CLAUDE.md')) && there(path.join(root, '.claude', 'CLAUDE.md')) ? '.claude/CLAUDE.md' : 'CLAUDE.md';
  const eolOf = (text) => (/^[^\n]*\r\n/.test(text) ? '\r\n' : '\n');
  for (const [from, to] of FILES) {
    if (to === 'CLAUDE.md' && instr !== to) { kept.push(instr); continue; }
    const target = path.join(root, to);
    if (!inRepo(root, path.dirname(target))) { refused.push(to); continue; }
    let text = fs.readFileSync(path.join(pluginRoot, 'templates', from), 'utf8');
    if (to === 'CLAUDE.md' && there(path.join(root, 'AGENTS.md'))) text = `@AGENTS.md${eolOf(text)}${eolOf(text)}${text}`;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    try { fs.writeFileSync(target, text, { flag: 'wx' }); created.push(to); wrote.push(to); } catch (e) { if (e.code !== 'EEXIST') throw e; kept.push(to); }
  }
  const read = (f) => { try { return decode(fs.readFileSync(path.join(root, f))); } catch { return ''; } };
  const unchanged = (f) => { const s = git(root, '--no-optional-locks', 'status', '--porcelain', '--', f); return s.status === 0 && s.stdout === ''; };
  const safe = (f) => {
    const p = path.join(root, f);
    let file = false;
    try { const s = fs.lstatSync(p); file = s.isFile() && s.nlink === 1; } catch {}
    return file && !utf16(fs.readFileSync(p)) && inRepo(root, path.dirname(p)) && git(root, 'ls-files', '-v', '--', f).stdout === `H ${f}\n` && unchanged(f);
  };
  const complete =(f, text, what, ask, blankLine) => {
    if (!safe(f)) return forYou.push(`${ask}\n${text}`);
    const p = path.join(root, f);
    const old = fs.readFileSync(p, 'utf8'), eol = eolOf(old);
    fs.appendFileSync(p, `${old && !old.endsWith('\n') ? eol : ''}${blankLine && old.trim() ? eol : ''}${text.split(/\r?\n/).join(eol)}${eol}`);
    added.set(f, what);
    wrote.push(f);
  };
  const files = ['CLAUDE.md', '.claude/CLAUDE.md'], body = fs.readFileSync(path.join(pluginRoot, 'templates', 'CLAUDE.template.md'), 'utf8').replace(/\r\n/g, '\n').split(`${POINTER}\n`)[1].trimEnd();
  const raw = (f) => { try { return fs.readFileSync(path.join(root, f), 'latin1'); } catch { return ''; } };
  const evenLines = (t) => t.split(/\r?\n/).join(eolOf(t)) === t;
  const replaced = files.filter((f, i) => evenLines(raw(f)) && shorten(raw(f), body, read(files[1 - i]))), waits = replaced.filter((f) => !safe(f));
  if (!waits.length) for (const f of replaced) try { const t = raw(f); fs.writeFileSync(path.join(root, f), shorten(t, body).split('\n').join(eolOf(t)), 'latin1'); wrote.push(f); } catch { waits.push(f); }
  const lacks = waits.length ? [] : missing(root), edited = waits.length ? [] : missing(root, true).filter((x) => !lacks.includes(x));
  const [agents, ...own] = ['AGENTS.md', 'CLAUDE.md', '.claude/CLAUDE.md'].map((f) => read(f).replace(/\r/g, '').trim());
  if (kept.includes(instr) && !agents.includes('CLAUDE.md') && !own.some((t) => t.includes('AGENTS.md') || t.includes(agents))) forYou.push(`By default Claude Code does not read AGENTS.md beside ${instr}, which does not import it. If Claude should read it, add this line at the top of ${instr}:\n@${instr === 'CLAUDE.md' ? '' : '../'}AGENTS.md`);
  if (!waits.length && !files.some((f) => read(f).includes(POINTER))) {
    const section = `${POINTER}\n${TEXTS.filter((x) => !lacks.includes(x)).reduce((s, [, t]) => s.replace(`${t}\n\n`, () => ''), body)}`;
    complete(instr, section, 'the team-memory section', `${instr} has no team-memory section. Proposed, at its end:`, true);
  } else {
    const what = lacks.map(([n]) => n).join(', ');
    const f = files.find((x) => read(x).includes(POINTER));
    if (lacks.length) complete(f, leadOf(lacks), what, `${f} lacks ${what}. Proposed, at its end:`, true);
  }
  if (there(path.join(root, RULE))) forYou.push(`${RULE} is no longer part of setup: .project-map/README.md holds the entry format. Delete the rule file if it holds nothing of your own.`);
  if (!refused.includes(`${MAP}/README.md`)) for (const f of topicFiles(root)) {
    const text = read(f).replace(/\r/g, ''), n = entries(text).length;
    if (n && text.length > LONG) forYou.push(`${f} is long: ${n} decisions in ${text.length} characters, which costs tokens at each look. Offer to split it by area.${safe(f) ? '' : ' It has to be committed first.'}`);
  }
  const updated = [], stuck = [];
  for (const [from, to, earlier = []] of FILES) {
    if (!kept.includes(to) || !earlier.includes(sum(read(to)))) continue;
    if (safe(to)) try { fs.writeFileSync(path.join(root, to), fs.readFileSync(path.join(pluginRoot, 'templates', from), 'utf8').split(/\r?\n/).join(eolOf(read(to)))); updated.push(to); wrote.push(to); continue; } catch {}
    stuck.push(to);
  }
  const done = replaced.filter((f) => wrote.includes(f)), asWere = kept.filter((f) => !added.has(f) && !updated.includes(f) && !done.includes(f));
  const out = [`Created (${created.length}): ${created.join(', ') || 'nothing'}`, `Kept as they were (${asWere.length}): ${asWere.join(', ') || 'nothing'}`];
  if (done.length) out.push(`Earlier versions' team-memory texts, unchanged, replaced by this version's: ${done.join(', ')}`);
  if (updated.length) out.push(`Updated to this version's templates, as each was an earlier version's, unchanged (${updated.length}): ${updated.join(', ')}`);
  if (waits.length) out.push(`Earlier versions' team-memory texts not replaced, since git does not show the file committed and unchanged or it cannot be written: ${waits.join(', ')}. Once it is, run setup again.`);
  if (stuck.length) out.push(`Not updated, though each is an earlier version's template, since git does not show it committed and unchanged or it cannot be written (${stuck.length}): ${stuck.join(', ')}. Once it is, run setup again.`);
  if (added.size) out.push(`Added to files that existed (${added.size}): ${[...added].map(([f, what]) => `${f} (${what})`).join(', ')}`);
  if (edited.length) out.push(`Worded differently from this version's text, so kept and not added again (${edited.length}): ${edited.map(([n]) => n).join(', ')}. This version's text is in ${path.join(pluginRoot, 'templates', 'CLAUDE.template.md')}.`);
  if (refused.length) out.push(`Refused, because a folder resolves outside the repo: ${refused.join(', ')}`);
  const differ = FILES.filter(([from, to]) => kept.includes(to) && !stuck.includes(to) && (to.startsWith('.claude/') || to === '.project-map/README.md')
    && read(to).replace(/\r\n/g, '\n') !== fs.readFileSync(path.join(pluginRoot, 'templates', from), 'utf8').replace(/\r\n/g, '\n'));
  if (differ.length) out.push(`Differ from this version's templates, changed in this repo (${differ.length}): ${differ.map(([from, to]) => `${to} (${path.join(pluginRoot, 'templates', from)})`).join(', ')}`);
  for (const [from, to] of differ) {
    const d = git(root, 'diff', '--no-index', '--no-color', '--no-ext-diff', '--ignore-cr-at-eol', '--', to, path.join(pluginRoot, 'templates', from)).stdout ?? '';
    const at = d.indexOf('\n@@');
    if (at < 0) continue;
    const hunks = d.slice(at + 1).trimEnd();
    out.push(`Diff of ${to} against this version's template (+ the template's lines, - this file's own):\n${hunks.length > 4000 ? `${hunks.slice(0, 4000)}\n(cut at 4,000 characters)` : hunks}`);
  }
  if (head.status !== 0 && !added.size && !updated.length && !done.length) out.push(`Git cannot run here: ${gitWhy(head)}. So setup changed no file that existed.`);
  if (autoMemoryOff(root)) out.push('Warning: auto memory is off here, so the decision-checker agent keeps no project memory until it is on (/memory).');
  else out.push('The decision-checker agent keeps its notes in .claude/agent-memory/, made on its first write while auto memory is on (/memory shows it); review those with the map.');
  out.push(...forYou.map((s) => `For you: ${s}`));
  const any = wrote.length;
  out.push(`${any ? 'Written' : 'Ran'} on ${branch}.${any && before ? ` The tree already held ${before} uncommitted change${before === 1 ? '' : 's'} before setup ran: commit setup's files on their own.` : ''}`);
  out.push(any ? 'Nothing is committed: review the new files in the diff, and commit them.' : 'Nothing was written.');
  return out.join('\n');
}

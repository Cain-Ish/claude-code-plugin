import fs from 'node:fs';
import path from 'node:path';
import { INSTRUCTION, exe, rel, toplevel, missing, leadOf, waiting, safeName, topics, rules } from './map.mjs';
import { setup, there } from './setup.mjs';

const emit = (ev, text, note) => { if (text || note) process.stdout.write(JSON.stringify({ ...(note && { systemMessage: note }), hookSpecificOutput: { hookEventName: ev, additionalContext: text } })); };
const which = process.argv[2];
const readInput = () => {
  const b = Buffer.alloc(65536), parts = [];
  for (let k; (k = fs.readSync(0, b, 0, b.length, null)) > 0;) parts.push(Buffer.from(b.subarray(0, k)));
  return Buffer.concat(parts).toString('utf8');
};
const old = which !== 'setup' && Number(process.versions.node.split('.')[0]) < 20;
const input = old || which === 'setup' ? {} : JSON.parse(readInput());
const gitFolder = (top) => {
  const base = fs.realpathSync.native(top), g = path.join(base, '.git');
  if (fs.statSync(g).isDirectory()) return fs.realpathSync.native(g);
  const own = path.resolve(base, /^gitdir: (.+)/.exec(fs.readFileSync(g, 'utf8'))[1]), common = path.join(own, 'commondir');
  return fs.realpathSync.native(there(common) ? path.resolve(own, fs.readFileSync(common, 'utf8').trim()) : own);
};
const here = toplevel(input.cwd ?? process.cwd()), project = toplevel(process.env.CLAUDE_PROJECT_DIR ?? here);
const sameRepo = () => { try { return gitFolder(here) === gitFolder(project); } catch { return false; } };
const root = here === project || sameRepo() ? here : project;
const stopped = (e, wrote) => {
  let at = e.path ?? root;
  while (!there(at) && path.dirname(at) !== at) at = path.dirname(at);
  const p = rel(root, at);
  const why = !p || p.startsWith('..') || path.isAbsolute(p) ? e.code ?? 'an unexpected error' : ['EEXIST', 'ENOTDIR'].includes(e.code) ? `${safeName(p)} is not a folder` : `${e.code} at ${safeName(p)}`;
  console.log(`team-decisions setup stopped: ${why}. Already written: ${wrote.join(', ') || 'nothing'}.`);
};
const noGit = () => {
  if (!there(path.join(root, '.git'))) return {};
  return there(exe('git')) ? null : { why: 'project map needs git, and git was not found on PATH.' };
};

const lead = (dir) => {
  const texts = missing(dir), readme = '.project-map/README.md';
  if (!texts.some(([, t]) => t === INSTRUCTION) || there(path.join(dir, readme))) return leadOf(texts);
  const shown = fs.readFileSync(path.join(path.dirname(process.argv[1]), '..', 'templates', 'project-map', 'README.md'), 'utf8').replace(/\r\n/g, '\n');
  return `${leadOf(texts)}\n\n\`${readme}\` is not there yet. It would show this:\n\n${shown.slice(shown.indexOf('## An entry'), shown.indexOf('## Reviewing the map')).trimEnd()}`;
};

if (old) {
  if (which === 'session-start') process.stdout.write(JSON.stringify({ systemMessage: 'The project map needs Node 20 or later; install it, or disable the plugin.' }));
} else if (which === 'session-start') {
  const notes = [];
  const off = noGit();
  if (off?.why) notes.push(`team-decisions: the ${off.why}`);
  if (!off && ['startup', 'clear'].includes(input.source)) {
    try { const w = waiting(root); if (w) notes.push(w); } catch {}
  }
  const first = off ? '' : lead(root);
  emit('SessionStart', off ? '' : [first, rules(root, 4500 - first.length) || topics(root, 2000 - Buffer.byteLength(first), 9500 - first.length)].filter(Boolean).join('\n\n'), notes.length ? notes.join('\n') : undefined);
} else if (which === 'setup') {
  const wrote = [];
  try { console.log(setup(root, path.resolve(path.dirname(process.argv[1]), '..'), wrote)); } catch (e) { stopped(e, wrote); }
}

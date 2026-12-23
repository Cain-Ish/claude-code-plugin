import fs from 'node:fs';
import path from 'node:path';
import { git, gitWhy, rel, toplevel, missing, leadOf, waiting, dreamLeft, safeName, stateDir } from './map.mjs';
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
const root = toplevel(process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd());
const stopped = (e, wrote) => {
  let at = e.path ?? root;
  while (!there(at) && path.dirname(at) !== at) at = path.dirname(at);
  const p = rel(root, at);
  const why = !p || p.startsWith('..') || path.isAbsolute(p) ? e.code ?? 'an unexpected error' : ['EEXIST', 'ENOTDIR'].includes(e.code) ? `${safeName(p)} is not a folder` : `${e.code} at ${safeName(p)}`;
  console.log(`second-brain setup stopped: ${why}. Already written: ${wrote.join(', ') || 'nothing'}.`);
};
const noGit = () => {
  if (!there(path.join(root, '.git'))) return {};
  const p = git(root, 'rev-parse', '--git-dir');
  return p.status === 0 ? null : { why: `project map needs git, and ${gitWhy(p)}.` };
};

if (old) {
  if (which === 'session-start') process.stdout.write(JSON.stringify({ systemMessage: 'The project map needs Node 20 or later; install it, or disable the plugin.' }));
} else if (which === 'session-start') {
  const notes = [];
  const off = noGit();
  if (off?.why) notes.push(`second-brain: the ${off.why}`);
  const person = !String(process.env.CLAUDE_CODE_ENTRYPOINT ?? '').startsWith('sdk-');
  if (!off && ['startup', 'clear'].includes(input.source)) {
    try { const w = waiting(root); if (w) notes.push(w); } catch {}
    const data = process.env.CLAUDE_PLUGIN_DATA;
    if (data) {
      try { const held = dreamLeft(root, data); if (held) notes.push(held); } catch {}
      if (person) try { const f = path.join(stateDir(root, data), 'undone.txt'); const u = fs.readFileSync(f, 'utf8').trim(); fs.rmSync(f); if (u) notes.push(u); } catch {}
    }
  }
  emit('SessionStart', off ? '' : leadOf(missing(root)), notes.length ? notes.join('\n') : undefined);
} else if (which === 'setup') {
  const wrote = [];
  try { console.log(setup(root, path.resolve(path.dirname(process.argv[1]), '..'), wrote)); } catch (e) { stopped(e, wrote); }
}

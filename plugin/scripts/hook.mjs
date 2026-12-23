import fs from 'node:fs';
import path from 'node:path';
import { MAP, CAP, git, gitWhy, labels, headTexts, rel, toplevel, missing, leadOf, under, waiting, dreamLeft, safeName, stateDir } from './map.mjs';
import { setup, there } from './setup.mjs';

const emit = (ev, text, note) => { if (text || note) process.stdout.write(JSON.stringify({ ...(note && { systemMessage: note }), hookSpecificOutput: { hookEventName: ev, additionalContext: text } })); };
const which = process.argv[2];
const readInput = () => {
  const b = Buffer.alloc(65536), parts = [];
  for (let k; (k = fs.readSync(0, b, 0, b.length, null)) > 0;) parts.push(Buffer.from(b.subarray(0, k)));
  return Buffer.concat(parts).toString('utf8');
};
const old = !['onboard', 'setup'].includes(which) && Number(process.versions.node.split('.')[0]) < 20;
const input = old || ['onboard', 'setup'].includes(which) ? {} : JSON.parse(readInput());
const root = toplevel(process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd());
const stopped = (what, e, wrote = []) => {
  let at = e.path ?? root;
  while (!there(at) && path.dirname(at) !== at) at = path.dirname(at);
  const p = rel(root, at);
  const why = !p || p.startsWith('..') || path.isAbsolute(p) ? e.code ?? 'an unexpected error' : ['EEXIST', 'ENOTDIR'].includes(e.code) ? `${safeName(p)} is not a folder` : `${e.code} at ${safeName(p)}`;
  console.log(`second-brain ${what} stopped: ${why}.${what === 'setup' ? ` Already written: ${wrote.join(', ') || 'nothing'}.` : ''}`);
};
const closed = (file, why = 'could not be computed') => `[project map] The labels for ${safeName(file)} ${why}: treat every entry in it as unreviewed and unverified.\n`;
const noGit = () => {
  if (!there(path.join(root, '.git'))) return {};
  const p = git(root, 'rev-parse', '--git-dir');
  return p.status === 0 ? null : { why: `project map needs git, and ${gitWhy(p)}, so every map entry is labelled unreviewed.` };
};
const shared = {};
const labelled = (file, output, heads) => { try { return labels(root, file, output, heads, shared); } catch { return closed(file); } };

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
} else if (which === 'read') {
  const at = (r) => rel(r, input.tool_input?.file_path);
  let file = at(root);
  if (!file.startsWith(`${MAP}/`)) try { file = at(fs.realpathSync.native(root)); } catch {}
  if (file.startsWith(`${MAP}/`) && file.endsWith('.md')) emit('PostToolUse', labelled(file));
} else if ((which === 'bash' || which === 'bash-failure') && String((input.tool_name === 'Grep' ? [input.tool_input?.path, input.tool_input?.glob].join(' ') : input.tool_input?.command) ?? '').toLowerCase().replace(/\\\r?\n/g, '').replace(/["'`\\]/g, '').includes(MAP)) {
  const ev = which === 'bash' ? 'PostToolUse' : 'PostToolUseFailure';
  const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
  const got = strings(which === 'bash' ? input.tool_response : input.error);
  const part = ['backgroundTaskId', 'persistedOutputPath'].some((k) => input.tool_response?.[k]) || got.some((s) => s.length >= 25_000);
  const output = part || /characters truncated/.test(got.join('\n')) ? undefined : got.join('\n').replace(/\r/g, '');
  let files;
  try { files = under(root, MAP, new Set([fs.realpathSync(path.join(root, MAP))])).filter((f) => f.endsWith('.md')).sort(); } catch (e) { files = e.code === 'ENOENT' && !fs.existsSync(path.join(root, MAP)) ? [] : null; }
  const twice = new Set((files ?? []).filter((f, i) => i && files[i - 1] === f));
  if (files) files = [...new Set(files)];
  let heads;
  try { if (files?.length) heads = headTexts(root, files); } catch {}
  const walked = (f) => { if (twice.has(f)) return closed(f); const t = labelled(f, output, heads); return t || fs.existsSync(path.join(root, f)) ? t : closed(f); };
  const texts = files === null ? [[`${MAP}/`, closed(`${MAP}/`)]] : files.map((f) => [f, walked(f)]).filter(([, t]) => t);
  const rest = (k) => texts.slice(k).map(([f]) => closed(f, 'are not shown')).join('');
  let out = '';
  let k = 0;
  for (; k < texts.length && out.length + texts[k][1].length + rest(k + 1).length <= CAP; k++) out += texts[k][1];
  const tail = out.length + rest(k).length <= CAP ? rest(k)
    : `[project map] The labels for the ${texts.length - k} map files this command read are not shown: treat every entry in them as unreviewed and unverified.\n`;
  emit(ev, got.length ? out + tail
    : '[project map] The output of this command could not be read, so the map entries it showed are not labelled: treat every map entry it showed as unreviewed and unverified.\n');
} else if (which === 'setup') {
  const wrote = [];
  try { console.log(setup(root, path.resolve(path.dirname(process.argv[1]), '..'), wrote)); } catch (e) { stopped('setup', e, wrote); }
} else if (which === 'onboard') try {
  const gitVersion = git(root, '--version').stdout?.trim();
  const off = noGit();
  const mapDir = path.join(root, MAP);
  const mapFiles = fs.existsSync(mapDir) ? fs.readdirSync(mapDir).filter((f) => f.endsWith('.md')) : [];
  const tracked = off ? null : git(root, 'ls-tree', '-r', '--name-only', '-z', 'HEAD', '--', MAP).stdout?.split('\0') ?? [];
  const loose = tracked ? mapFiles.filter((f) => !tracked.includes(`${MAP}/${f}`)).length : 0;
  console.log([
    `Node ${process.version}${Number(process.versions.node.split('.')[0]) < 20 ? ': the project map needs Node 20 or later' : ''}`,
    gitVersion ?? 'git not found: the project map needs git',
    ...(off ? [off.why ? `The ${off.why}` : 'Not a git repository: the project map is kept in one.'] : []),
    `Map: ${mapFiles.length} file(s) in ${MAP}/${loose ? `; ${loose} not committed, so their entries stay labelled "unreviewed" until they are` : ''}.`,
  ].join('\n'));
} catch (e) { stopped('onboard', e); }

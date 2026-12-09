import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MAP, CAP, git, index, openEpoch, takeForce, labels, headTexts, rel, toplevel, startText, under, V1_LEFT, waiting, dreamDue, dreamLeft, safeName, stateDir } from './map.mjs';
import { setup } from './setup.mjs';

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
const closed = (file, why = 'could not be computed') => `[project map] The labels for ${safeName(file)} ${why}: treat every entry in it as unreviewed and unverified.\n`;
const labelled = (file, output, heads) => { try { return labels(root, file, output, heads); } catch { return closed(file); } };

if (old) {
  if (which === 'session-start') process.stdout.write(JSON.stringify({ systemMessage: 'The project map needs Node 20 or later; install it, or disable the plugin.' }));
} else if (which === 'session-start') {
  const brain = process.env.BRAIN_DIR || path.join(os.homedir(), '.second-brain');
  const v1 = ['buddy-statusline.sh', 'sb-extract-drain.sh'].some((f) => fs.existsSync(path.join(brain, 'bin', f)));
  const notes = v1 ? [V1_LEFT] : [];
  const idx = index(root, notes);
  if (idx) try { openEpoch(input.session_id); } catch {}
  const person = !String(process.env.CLAUDE_CODE_ENTRYPOINT ?? '').startsWith('sdk-');
  let due = false;
  if (idx !== null && ['startup', 'clear'].includes(input.source)) {
    try { const w = waiting(root); if (w) notes.push(w); } catch {}
    const data = process.env.CLAUDE_PLUGIN_DATA;
    if (data) {
      let held = '';
      try { held = dreamLeft(root, data); } catch {}
      try { const d = dreamDue(root, data, input.transcript_path); if (d) { notes.push(d); due = person && !held && d.startsWith('second-brain: a dream is due'); } } catch {}
      if (held) notes.push(held);
      if (person) try { const f = path.join(stateDir(root, data), 'undone.txt'); const u = fs.readFileSync(f, 'utf8').trim(); fs.rmSync(f); if (u) notes.push(u); } catch {}
    }
  }
  emit('SessionStart', idx === null ? '' : startText(idx, due).text, notes.length ? notes.join('\n') : undefined);
} else if (which === 'prompt') {
  if (!/^\s*(Another Claude session sent a message:|<(task-notification|cross-session-message|agent-message)[\s>])/.test(input.prompt ?? '')) emit('UserPromptSubmit', takeForce(input.session_id));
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
  console.log(setup(root, path.resolve(path.dirname(process.argv[1]), '..')));
} else if (which === 'onboard') {
  const gitVersion = git(root, '--version').stdout?.trim();
  const why = [];
  const idx = index(root, why);
  const fit = startText(idx);
  const mapDir = path.join(root, MAP);
  const mapFiles = fs.existsSync(mapDir) ? fs.readdirSync(mapDir).filter((f) => f.endsWith('.md')) : [];
  const tracked = idx === null ? null : git(root, 'ls-tree', '-r', '--name-only', '-z', 'HEAD', '--', MAP).stdout?.split('\0') ?? [];
  const loose = tracked ? mapFiles.filter((f) => !tracked.includes(`${MAP}/${f}`)).length : 0;
  console.log([
    `Node ${process.version}${Number(process.versions.node.split('.')[0]) < 20 ? ': the project map needs Node 20 or later' : ''}`,
    gitVersion ?? 'git not found: the project map needs git',
    idx === null ? (why.length ? why.join(' ').replace(/^second-brain: the/, 'The').replace(/this session has no map/, 'the index is empty here') : 'Not a git repository: the index lists the files git tracks, so it is empty here.')
      : `Index: ${fit.total ? idx.split('\n').slice(1, -1).reduce((n, l) => n + l.replace(/, \d+ (?:due|proposed)\b/g, '').split(', ').length, 0) : 0} documents in ${fit.total} directories, ${Buffer.byteLength(idx)} bytes at session start.`,
    ...(fit.listed < fit.total ? [`Warning: session start is past the 10,000-character limit of one hook output, so it lists ${fit.listed} of the index's ${fit.total} directories.`] : []),
    `Map: ${mapFiles.length} file(s) in ${MAP}/${loose ? `; ${loose} not committed, so their entries stay labelled "unreviewed" until they are` : ''}.`,
  ].join('\n'));
}

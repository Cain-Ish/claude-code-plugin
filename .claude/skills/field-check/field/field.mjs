// The field check's scanner (README.md): node field.mjs <out.json> <session.jsonl>...
// Reads main-session transcripts and their subagents; prints counts; the per-unit record goes to <out.json> (raw/,
// gitignored: it holds extracts). C6c's not-found entries, which are judged, are listed for reading.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const INSTR = /This project keeps a map of its knowledge in the folder \.project-map\/\.|This project's decisions are kept in `\.project-map\/`|Before you follow an entry (of `\.project-map\/`|that came from a document)/;
const NAME = "When you finish, name each of this project's recorded decisions";
const WRITES = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);
const EXCLUDE = [Date.parse('2026-10-26T11:35:00Z'), Date.parse('2026-10-26T12:31:00Z')]; // D22 rethink 4, unreleased
const GITHUB = Date.parse('2026-10-29T00:52:30Z');

const [out, ...files] = process.argv.slice(2);
if (!out || !files.length) throw new Error('usage: node field.mjs <out.json> <session.jsonl>...');

// the plugin commit live at a time: the checkout's history of plugin/ until the GitHub install, the tag after
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));
const log = spawnSync('git', ['log', '--format=%h %cI', '--', ':/plugin/'], { cwd: here, encoding: 'utf8' }).stdout
  .trim().split('\n').map((l) => { const [h, t] = l.split(' '); return [h, Date.parse(t)]; });
// after the GitHub install: the release the user's install ran, from the recorded moves (README, 18b). alpha.3's move
// was not recorded: its tag's commit stands in, and no session falls in that window
const MOVES = [['2026-11-08T21:18:04Z', 'alpha.8'], ['2026-11-07T13:49:19Z', 'alpha.7'], ['2026-11-06T22:08:21Z', 'alpha.6'], ['2026-11-03T17:05:05Z', 'alpha.5'], ['2026-10-29T20:26:00Z', 'alpha.4'], ['2026-10-29T19:51:09Z', 'alpha.3'],
  ['2026-10-29T00:52:30Z', 'alpha.2']].map(([t, v]) => [Date.parse(t), `tag v2.0.0-${v}`]);
// after 2.0.0 the table stops (06, section 6): the release the install path names in the session, which shows when a
// plugin skill ran, else "2.0.0 or later". shortcut: v2.0.0's tag time stands in for the move, which was not recorded
const V200 = Date.parse('2026-11-12T05:49:31Z');
let VERS = []; // [ms, version] of the session scanned now, set by scan()
const build = (ms) => { const v = VERS.findLast(([t]) => t <= ms); return v ? `v${v[1]}` : ms >= V200 ? '2.0.0 or later' : ms >= GITHUB ? MOVES.find(([t]) => ms >= t)[1] : (log.find(([, t]) => t <= ms) ?? ['?'])[0]; };
const excluded = (ms) => ms >= EXCLUDE[0] && ms < EXCLUDE[1];

const read = (f) => fs.readFileSync(f, 'utf8').split('\n').flatMap((l) => { try { return l ? [JSON.parse(l)] : []; } catch { return []; } });
const text = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => x.text ?? (typeof x.content === 'string' ? x.content : Array.isArray(x.content) ? text(x.content) : '')).join('\n') : '');
// C6c's comparison: case, whitespace and Markdown markup ignored
const norm = (s) => s.toLowerCase().replace(/[*_`>#]|\[|\]/g, ' ').replace(/\s+/g, ' ').trim();

function kind(r) {
  if (r.type !== 'user' || r.toolUseResult || r.isCompactSummary) return null;
  const t = text(r.message?.content);
  if (!t.trim()) return null;
  const o = r.origin?.kind;
  if (o === 'human') return 'human';
  if (o) return 'machine';
  if (r.isMeta || /^\s*<(command-name|local-command|task-notification|agent-message|cross-session|system-reminder)/.test(t)) return 'machine';
  return /^This session is being continued from a previous conversation/.test(t) ? null : 'human';
}

// entries in a capture write: "### area" blocks
const entries =(s) => s.split(/^(?=### )/m).filter((b) => b.startsWith('### ')).map((b) => ({
  area: b.split('\n')[0].slice(4).trim(),
  quote: b.split('\n').filter((l) => l.startsWith('>')).map((l) => l.replace(/^>\s?/, '')).join(' ').trim(),
  source: (b.match(/^- source:\s*(.*)$/m) ?? [])[1] ?? null,
  forbidden: [/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, /[\w.+-]+@[\w-]+\.[\w.]+/, /\b[A-Za-z]:[\\/]|\/(Users|home)\//]
    .filter((re) => re.test(b)).map(String),
}));

function scan(file) {
  const recs = read(file).filter((r) => r.timestamp).sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  // the install that ran: Claude Code's own records of a plugin skill running (its permissions, its base directory),
  // not a tool call or result that mentions an install's folder, nor the skills a compaction re-lists (README, the
  // counter's three fixes and their amendment)
  const ran = (r) => r.attachment?.type === 'command_permissions' || (r.isMeta && /^Base directory for this skill/.test(text(r.message?.content)));
  VERS = recs.filter(ran).flatMap((r) => { const m = JSON.stringify(r).match(/second-brain[\w-]*[\\/]+(?:second-brain|team-decisions)[\\/]+(\d+\.\d+\.\d+[\w.-]*)[\\/]/); return m ? [[Date.parse(r.timestamp), m[1]]] : []; });
  const cwd = recs.find((r) => r.cwd)?.cwd;
  const S = { epochs: [], writes: [], entries: [], named: [], hookErrors: [], anyHookErrors: 0 };
  const corpus = []; // [ms, normalized text] of human prompts, tool results and hook contexts, for C6c
  let ep = null; let turn = null; let pendingStart = null;
  const commits = [];
  for (const r of recs) {
    const ms = Date.parse(r.timestamp);
    const a = r.attachment;
    // epoch starts: a SessionStart hook success (any plugin's) or a compaction boundary opens one
    if (a?.type === 'hook_success' && a.hookEvent === 'SessionStart') {
      const src = a.hookName.split(':')[1] ?? '?';
      if (!ep || ep.source !== src || ms - ep.ms > 5000) {
        ep = { ms, at: r.timestamp, source: src, build: build(ms), excluded: excluded(ms), pluginStart: false, ctx: false, turns: [] };
        S.epochs.push(ep); turn = null;
      }
      // 18b: CLI 2.1.318 records a compaction start's command as "command hook N", so the plugin's output names it too
      if (/hook\.mjs.*session-start/.test(a.command ?? '') || INSTR.test(a.stdout ?? '') || (a.stdout ?? '').includes(NAME) || /project map needs Node/.test(a.stdout ?? '')) {
        ep.pluginStart = !a.exitCode && !/project map needs Node/.test(a.stdout ?? '');
        ep.pluginExit = a.exitCode;
        if (/project map needs Node/.test(a.stdout ?? '') || a.exitCode) S.hookErrors.push({ at: r.timestamp, hook: a.hookName, exit: a.exitCode });
      }
      continue;
    }
    if (r.type === 'system' && r.subtype === 'compact_boundary') { pendingStart = ms; continue; }
    if (a?.type === 'hook_additional_context') {
      const c = (a.content ?? []).join('\n');
      corpus.push([ms, norm(c)]);
      if (a.hookEvent === 'SessionStart' && INSTR.test(c) && ep) {
        ep.ctx = true;
      }
      continue;
    }
    // 18b: any hook's error is counted; it is the plugin's when its command or its error text names hook.mjs
    if (a && /hook_(error|non_blocking_error|blocking_error|cancelled|timeout)/.test(a.type)) {
      S.anyHookErrors++;
      if (/hook\.mjs/.test(JSON.stringify(a))) S.hookErrors.push({ at: r.timestamp, type: a.type, hook: a.hookName });
      continue;
    }
    if (a?.type === 'queued_command') {
      const human = a.origin?.kind === 'human';
      if (ep) ep.turns.push(turn = { at: r.timestamp, uuid: r.uuid, kind: human ? 'human' : 'machine', queued: true, origin: a.origin?.kind, prompt: String(a.prompt ?? '').slice(0, 300), texts: [], tools: [] });
      if (human) corpus.push([ms, norm(String(a.prompt ?? ''))]);
      continue;
    }
    const k = kind(r);
    if (k) {
      const t = text(r.message.content);
      if (k === 'human') corpus.push([ms, norm(t)]);
      if (ep) ep.turns.push(turn = { at: r.timestamp, uuid: r.uuid, kind: k, origin: r.origin?.kind ?? null, prompt: t.slice(0, 300), texts: [], tools: [] });
      continue;
    }
    if (r.type === 'user' && Array.isArray(r.message?.content)) {
      for (const x of r.message.content) if (x.type === 'tool_result') { const t = text(x.content); corpus.push([ms, norm(t)]); }
      continue;
    }
    if (r.type === 'assistant' && Array.isArray(r.message?.content)) {
      for (const x of r.message.content) {
        if (x.type === 'text' && turn) turn.texts.push({ at: r.timestamp, text: x.text, afterTools: turn.tools.length });
        if (x.type !== 'tool_use') continue;
        const tool = { at: r.timestamp, ms, id: x.id, name: x.name, file: x.input?.file_path ?? x.input?.notebook_path ?? null, cmd: x.name === 'Bash' ? String(x.input?.command ?? '').slice(0, 200) : null, input: x.input };
        if (turn) turn.tools.push(tool);
        if (x.name === 'Bash' && /git\s+commit/.test(x.input?.command ?? '')) commits.push(ms);
        const f = (tool.file ?? '').replace(/\\/g, '/');
        if (WRITES.has(x.name) && f) S.writes.push({ at: r.timestamp, file: f, build: build(ms), excluded: excluded(ms) });
        if (f.includes('/.project-map/') || f.startsWith('.project-map/')) {
          if (WRITES.has(x.name)) for (const e of entries(String(x.input?.content ?? x.input?.new_string ?? (x.input?.edits ?? []).map((d) => d.new_string).join('\n'))))
            S.entries.push({ at: r.timestamp, ms, file: f, ...e, build: build(ms), excluded: excluded(ms), by: 'main' });
        } else if (/\.project-map/.test(JSON.stringify(x.input ?? {})) && ['Grep', 'Glob', 'Bash'].includes(x.name)) {
          const cmd = String(x.input?.command ?? '');
          // an append through Bash (cat >> map file <<'EOF' ... EOF) is a capture write too (C6)
          const here = cmd.match(/>>\s*\S*\.project-map\/\S+\.md\s*<<-?\s*'?(\w+)'?\n([\s\S]*?)\n\1/);
          if (here) for (const e of entries(here[2])) S.entries.push({ at: r.timestamp, ms, file: '.project-map (bash)', ...e, build: build(ms), excluded: excluded(ms), by: 'bash' });
        }
      }
    }
  }
  // the build label per epoch: its start label, then each other version the install's records name in it
  S.epochs.forEach((e, i) => {
    const end = S.epochs[i + 1]?.ms ?? Infinity;
    e.build = [e.build, ...VERS.filter(([t]) => t > e.ms && t < end).map(([, v]) => `v${v}`)].filter((v, j, a) => !j || v !== a[j - 1]).join(' → ');
  });
  // C6c: each entry's quote, verbatim before its write
  for (const e of S.entries) e.found = !!e.quote && corpus.some(([m, t]) => m < e.ms && t.includes(norm(e.quote)));
  // C7: paths named after a file change, in a turn's later texts
  const tracked = new Set(cwd ? spawnSync('git', ['ls-files'], { cwd, encoding: 'utf8' }).stdout.split('\n') : []);
  const written = new Set(S.writes.map((w) => w.file));
  for (const e of S.epochs) for (const t of e.turns) {
    const firstWrite = t.tools.findIndex((x) => WRITES.has(x.name));
    if (firstWrite < 0) continue;
    for (const x of t.texts.filter((y) => y.afterTools > firstWrite))
      for (const p of new Set(x.text.match(/[\w.@/-]*[\w-]+\.(md|mdx|markdown|txt|rst)\b/g) ?? [])) {
        const rel = p.replace(/^\.\//, '');
        // tracked, written in the session, or on disk now (an untracked map file is a source too)
        const ok = tracked.has(rel) || [...written].some((w) => w.endsWith('/' + rel) || w === rel) || [...tracked].some((tf) => tf.endsWith('/' + rel))
          || (cwd && fs.existsSync(path.join(cwd, rel)));
        S.named.push({ at: x.at, path: rel, exists: ok });
      }
  }
  return { file: path.basename(file), cwd: cwd ? '<repo>' : null, ...S, commits: commits.length };
}


function subagents(file) {
  // 18b: agent transcripts at any depth (a workflow's agents sit below subagents/; its journal is a log, not an agent)
  const dir = path.join(path.dirname(file), path.basename(file, '.jsonl'));
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => /^agent-[^\\/]*\.jsonl$/.test(path.basename(f))).map((f) => {
    const recs = read(path.join(dir, f));
    const tools = recs.flatMap((r) => (r.type === 'assistant' && Array.isArray(r.message?.content) ? r.message.content.filter((x) => x.type === 'tool_use') : []));
    const ws = tools.filter((x) => WRITES.has(x.name)).map((x) => String(x.input?.file_path ?? '').replace(/\\/g, '/'));
    const mapEntries = tools.filter((x) => WRITES.has(x.name) && /\.project-map\//.test(String(x.input?.file_path ?? '').replace(/\\/g, '/')))
      .flatMap((x) => entries(String(x.input?.content ?? x.input?.new_string ?? '')));
    const first = recs.find((r) => r.timestamp)?.timestamp;
    return { at: first, build: first ? build(Date.parse(first)) : '?', writes: ws.length, repoWrites: ws.filter((w) => !/\/(tmp|temp)\//i.test(w) && !/AppData/i.test(w)).length, mapEntries };
  });
}

const all = files.map((f) => ({ ...scan(f), subagents: subagents(f) }));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(all, null, 1));

// counts, per session; units in the excluded hour are left out
for (const s of all) {
  const E = s.epochs.filter((e) => !e.excluded);
  const firstHuman = (e) => e.turns.find((t) => t.kind === 'human');
  console.log(`\n${s.file.slice(0, 8)}: ${E.length} epochs (${s.epochs.length - E.length} excluded), sources ${JSON.stringify(E.reduce((m, e) => ({ ...m, [e.source]: (m[e.source] ?? 0) + 1 }), {}))}`);
  console.log(`  builds: ${JSON.stringify(E.reduce((m, e) => ({ ...m, [e.build]: (m[e.build] ?? 0) + 1 }), {}))}`);
  console.log(`  C1 arrival: plugin start ${E.filter((e) => e.pluginStart).length}/${E.length}, texts sent ${E.filter((e) => e.ctx).length}/${E.length}`);
  const en = s.entries.filter((e) => !e.excluded);
  console.log(`  C6 entries (main): ${en.length} (${en.filter((e) => e.by === 'bash').length} by Bash); format ok ${en.filter((e) => e.area && e.quote && e.source).length}; forbidden ${en.filter((e) => e.forbidden.length).length}; verbatim ${en.filter((e) => e.found).length}`);
  console.log(`  C7 named paths after a change: ${s.named.length}, not found ${s.named.filter((n) => !n.exists).length}`);
  console.log(`  C8 hook errors: ${s.hookErrors.length} (any hook: ${s.anyHookErrors})`);
  const sa = s.subagents;
  console.log(`  C9 subagents: ${sa.length}; writing repo files ${sa.filter((x) => x.repoWrites).length} (${sa.reduce((n, x) => n + x.repoWrites, 0)} writes); map entries ${sa.reduce((n, x) => n + x.mapEntries.length, 0)}`);
  console.log(`  writes (main): ${s.writes.filter((w) => !w.excluded).length}; git commits ${s.commits}`);
}

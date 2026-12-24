// The read of 2.7.0 (README): node hooks.mjs <since ISO> <session.jsonl>...
// second-brain's hook runs from the transcript's own records, counts only: per event, how many ran, their exit codes,
// durationMs (median, max), and the characters of context they added. Claude Code records a run only when it printed
// something, and never a UserPromptSubmit run, so timings cover SessionStart and the labelled PostToolUse runs only.
// Ours: a run whose command names scripts/hook (SessionStart's form; the args form is recorded as "command hook N"),
// or whose context is ours; a context is ours by its text: the map instruction, the forced decision, or a label.
import fs from 'node:fs';

const OURS = /^(This project keeps a map of its knowledge|This project's decisions are kept in|Before you start: for each directory)|\[project map\]/;
const [since, ...files] = process.argv.slice(2);
if (!since || !files.length) throw new Error('usage: node hooks.mjs <since ISO> <session.jsonl>...');
const from = Date.parse(since);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
for (const f of files) {
  const rows = fs.readFileSync(f, 'utf8').split('\n').flatMap((l) => { try { return l ? [JSON.parse(l)] : []; } catch { return []; } })
    .filter((r) => Date.parse(r.timestamp) >= from);
  const ctx = new Map(); // toolUseID → our context's length
  for (const r of rows) {
    const a = r.attachment;
    if (a?.type === 'hook_additional_context') { const t = [].concat(a.content).join(''); if (OURS.test(t)) ctx.set(a.toolUseID ?? r.uuid, [a.hookName, t.length]); }
  }
  const ev = {};
  const get = (k) => (ev[k] ??= { runs: 0, exit: {}, ms: [], contexts: 0, chars: 0 });
  let typed = 0;
  for (const r of rows) {
    if (r.type === 'user' && !r.isMeta && !r.isCompactSummary && typeof r.message?.content === 'string'
      && !/^\s*<(task-notification|local-command|bash-stdout|bash-stderr)/.test(r.message.content)) typed++;
    const a = r.attachment;
    if (a?.type === 'hook_success' && (/scripts\/hook/.test(a.command ?? '') || ctx.has(a.toolUseID))) {
      const e = get(a.hookName); e.runs++; e.exit[a.exitCode] = (e.exit[a.exitCode] ?? 0) + 1;
      if (typeof a.durationMs === 'number') e.ms.push(a.durationMs);
    }
  }
  for (const [name, n] of ctx.values()) { const e = get(`${name} (context)`); e.contexts++; e.chars += n; }
  console.log(`\n${f.split(/[\\/]/).pop().slice(0, 8)} (since ${since}): typed prompts ${typed}`);
  for (const [k, e] of Object.entries(ev)) {
    console.log(`  ${k}: ` + (e.runs ? `runs ${e.runs}, exit ${JSON.stringify(e.exit)}, ms median ${med(e.ms)} max ${Math.max(...e.ms)}` : '')
      + (e.contexts ? `contexts ${e.contexts}, ${e.chars} chars (about ${Math.round(e.chars / 4)} tokens)` : ''));
  }
}

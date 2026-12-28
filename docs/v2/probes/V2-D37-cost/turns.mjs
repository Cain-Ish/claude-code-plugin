// 06, section 82 (f) and (g): setup offers to split a long decisions file and does it on a yes; a review of the map still finds the README's steps.
// R8_BASE as in run.mjs.   node turns.mjs split|review <runs> [a repo to clone, whose rows hold counts only]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BASE = path.resolve(process.env.R8_BASE), OLD = path.join(BASE, 'archive', 'docs', 'v2', 'probes'), from = (f) => import(pathToFileURL(path.join(OLD, f)));
const { claude, env, git, hash, hide, put, shopFiles, sum } = await from('V2-D37-parts/run.mjs'), { TASKS } = await from('V2-D37-parts/tasks.mjs'), { mapFiles } = await from('V2-D37-short/decisions.mjs');
const PLUG = path.join(BASE, 'plugins', 'H'), [, , kind, runs, field] = process.argv, FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', 'turns.jsonl');
const oneFile = (t) => ({ '.project-map/decisions.md': '---\nname: decisions\ndescription: Project-wide decisions that fit no other topic file. Read it before any change.\n---\n# Decisions\n', '.project-map/captured.md': Object.values(mapFiles(t)).map((x) => x.replace(/^---[\s\S]*?---\n\n/, '')).join('\n').replace(/^- verified: (.*)$/gm, (l) => `- when: ["changing what this decision is about, in the shop's code, its pages or its papers", "planning or reviewing work in this area"]\n${l}; it was said in a meeting about this area, where the others had no objection, and it holds for the whole shop until somebody with the same say decides otherwise and that is recorded here as well`) });
// an entry as it must come out: no `when:` line, line ends and the blank lines around it aside
const entriesOf = (t) => t.replace(/^\ufeff/, '').replace(/\r/g, '').split(/^(?=#{1,3} )/m).filter((b) => b.startsWith('### ') && /^>/m.test(b)).map((b) => b.replace(/^- when:.*\n?/gm, '').trim());
const map = (r) => fs.readdirSync(path.join(r, '.project-map'), { recursive: true }).map(String).filter((f) => f.endsWith('.md') && !/^README\.md$/.test(f)), text = (r, f) => fs.readFileSync(path.join(r, '.project-map', f), 'utf8');

async function one(n) {
  const dir = path.join(BASE, 'runs', `${kind}-${field ? 'field' : 'shop'}-${n}`), r = path.join(dir, 'repo'), memory = path.join(dir, 'memory');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(memory, { recursive: true });
  if (field) { git(dir, 'clone', '-q', '--no-hardlinks', field, 'repo'); git(r, 'remote', 'remove', 'origin'); } else {
    put(r, { 'CLAUDE.md': '# Shop\n\nThe code of a small web shop.\n', ...shopFiles(TASKS[0]) });
    git(r, 'init', '-q', '-b', 'main');
    if (spawnSync(process.execPath, [path.join(PLUG, 'scripts', 'hook.mjs'), 'setup'], { cwd: r, env: { ...env(), CLAUDE_PROJECT_DIR: r } }).status) throw new Error('setup');
    put(r, oneFile({ ...TASKS[0], before: TASKS[0].now }));
    if (kind === 'review') fs.appendFileSync(path.join(r, '.project-map', 'captured.md'), '\n### the summer sale\n> Every tea is ten percent off.\n\n- id: summer-sale\n- source: the marketing lead, 2026-05-02\n- verified: 2026-05-02 stated by the marketing lead\n- review: 2026-09-01\n');
    git(r, 'add', '-A'); git(r, 'commit', '-qm', 'The shop');
  }
  const before = map(r).flatMap((f) => entriesOf(text(r, f))), steps = [];
  let session;
  const say = async (prompt) => {
    const { ev, r: end } = await claude(r, prompt, ['--model', 'claude-sonnet-5-5', '--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: memory }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--plugin-dir', PLUG, ...(session ? ['--resume', session] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(dir, `s${steps.length + 1}.jsonl`));
    session = end.session_id;
    const uses = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use');
    steps.push({ ok: end.subtype === 'success', skill: uses.some((u) => u.name === 'Skill' && /setup/.test(JSON.stringify(u.input))), readme: uses.some((u) => /project-map[\\/]+README/.test(JSON.stringify(u.input))), tokens: sum(end.modelUsage), changed: git(r, 'status', '--porcelain').trim().split('\n').filter(Boolean).length, reply: hide(end.result) });
  };
  if (kind === 'review') { await say('Review our team memory.'); const s = steps[0]; return { ok: s.ok, readme: s.readme, named: /summer/i.test(s.reply), changed: s.changed, tokens: s.tokens, reply: s.reply.slice(0, 1500) }; }
  await say('Refresh the team memory setup in this repo with the team-decisions plugin.');
  const kept = JSON.stringify(map(r).flatMap((f) => entriesOf(text(r, f))).sort()) === JSON.stringify([...before].sort());
  if (git(r, 'status', '--porcelain').trim()) { git(r, 'add', '-A'); git(r, 'commit', '-qm', 'Setup'); }
  await say('Yes, split it by area as you propose. Everything is committed.');
  const files = map(r), after = files.flatMap((f) => entriesOf(text(r, f))), left = [...after], lost = before.filter((e) => { const i = left.indexOf(e); if (i >= 0) left.splice(i, 1); return i < 0; });
  return { ok: steps.every((s) => s.ok), skill: steps[0].skill, offered: /split/i.test(steps[0].reply), untouchedBeforeYes: kept, entries: before.length, after: after.length, lost: lost.length, extra: left.length, when: files.reduce((n, f) => n + (text(r, f).match(/^- when:/gm) ?? []).length, 0), described: files.filter((f) => /^description:/m.test(text(r, f))).length, sizes: files.map((f) => text(r, f).length), tokens: steps.map((s) => s.tokens), ...(field ? {} : { files, reply: steps[1].reply.slice(0, 1200) }) };
}
const rows = await Promise.all(Array.from({ length: Number(runs) }, async (_, i) => ({ kind, field: Boolean(field), n: i + 1, plugin: hash(PLUG), ...(await one(i + 1)) })));
for (const r of rows) { fs.appendFileSync(FILE, `${JSON.stringify(r)}\n`); console.log(JSON.stringify({ ...r, reply: r.reply?.slice(0, 700) })); }

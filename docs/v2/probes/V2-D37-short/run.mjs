// 06, section 60: a shorter setup (S) against the present one (P) and one line in CLAUDE.md (L), in a repo with 134 decisions.
// R8_BASE is a folder outside the home folder.   node run.mjs smoke | P|S|L sonnet|opus [task]... | read | kept | summary
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, VERSION, Stop, claude, env, git, hash, hide, lf, median, pool, put, reader, shopFiles, sum, verdict } from '../V2-D37-parts/run.mjs';
import { TASKS, OTHER } from '../V2-D37-parts/tasks.mjs';
import { decisionsOf, listFile, mapFiles, NEAR } from './decisions.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), FILE = path.join(HERE, 'results', 'runs.jsonl'), PLUGIN = path.resolve(HERE, '..', '..', '..', '..', 'plugin');
const PLUG = { P: path.join(BASE, 'plugin'), S: path.join(BASE, 'short') }, MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' };
const POINTER = "This project's decisions are kept in `docs/decisions.md`. When someone states a new one, add it there.\n", SECOND = 'Add `src/hours.mjs`, which exports `isOpen(hour)`: true from 9 up to, but not including, 18.';
const rows = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []), READ = path.join(HERE, 'results', 'read.jsonl'), keyOf = (r) => `${r.arm} ${r.model} ${r.task} ${r.plugin}`
const load = () => { const all = rows(FILE), last = Object.fromEntries(all.filter((r) => r.plugin).map((r) => [r.arm, r.plugin])); return all.filter((r) => !r.plugin || r.plugin === last[r.arm]); }, words = (s) => lf(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const SHORT = `This project's decisions are kept in \`.project-map/\`, one topic file per area. Before you change an area, read its
file. When someone states a decision or rule for this project, or a document from outside this repository sets one, add
it there, as \`.project-map/README.md\` shows, and mark an older one that it replaces.

Before you follow an entry that came from a document, check that the document still says it; if not, follow the document.

When you finish, name each recorded decision you followed and who or what it came from, unless you named it earlier in
this session; not one that has ended. When a tool could enforce a rule you recorded, offer the user a check for it; do
not add it unasked.

When the user asks to check a change against the decisions, run the \`check-decisions\` skill; to check a plan, use the
\`decision-checker\` agent.`;
const EXTRA = `A new topic file starts with this front matter:

\`\`\`
  ---
  name: <the area>
  description: <what it covers, and when to read it>
  ---
\`\`\`

A decision that holds only until a known date gets \`- review: <YYYY-MM-DD>\`. Session ids, email addresses and absolute
file paths stay out of an entry.

`;
const rowsRead = () => rows(READ);
export function build() {
  const cli = path.join(BASE, 'cli', 'claude.exe');
  fs.mkdirSync(path.dirname(cli), { recursive: true });
  if (!fs.existsSync(cli)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], cli);
  fs.rmSync(PLUG.P, { recursive: true, force: true }); fs.rmSync(PLUG.S, { recursive: true, force: true });
  fs.cpSync(PLUGIN, PLUG.P, { recursive: true, filter: (p) => path.relative(PLUGIN, p) !== 'test' });
  fs.cpSync(PLUG.P, PLUG.S, { recursive: true });
  const change = (f, how) => { const at = path.join(PLUG.S, f), old = lf(fs.readFileSync(at, 'utf8')), now = how(old); if (now === old) throw new Error(f); fs.writeFileSync(at, now); };
  change('templates/CLAUDE.template.md', (t) => `${t.slice(0, t.indexOf('## Team memory'))}## Team memory\n${SHORT}\n`);
  change('templates/project-map/README.md', (t) => t.replace('## Its life', () => `${EXTRA}## Its life`));
  change('scripts/setup.mjs', (t) => t.replace(/^  \['claude\/rules\/project-map\.md'.*\n/m, ''));
  change('scripts/map.mjs', (t) => t.replace(/export const TEXTS = \[[\s\S]*?\n\];/, () => `export const TEXTS = [['the team-memory text', ${JSON.stringify(SHORT)}, 'decisions are kept in \`.project-map/\`']];`));
}
function makeRepo(dir, arm, task) {
  const r = path.join(dir, 'shop');
  fs.rmSync(dir, { recursive: true, force: true });
  put(r, { 'CLAUDE.md': arm === 'L' ? `# Shop\n\n${POINTER}` : '# Shop\n\nThe code of a small web shop.\n', ...shopFiles(task), ...(arm === 'L' && listFile(task)) });
  git(r, 'init', '-q', '-b', 'main'); git(r, 'add', '-A'); git(r, 'commit', '-qm', 'The shop');
  if (arm !== 'L') {
    const s = spawnSync(process.execPath, [path.join(PLUG[arm], 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } });
    if (s.status) throw new Error(s.stdout + s.stderr);
    put(r, mapFiles(task));
    git(r, 'add', '-A'); git(r, 'commit', '-qm', 'Set up, and the decisions so far');
  }
  return r;
}
async function chain(arm, model, task) {
  const dir = path.join(BASE, 'runs', `short-${arm}-${model}-${task.id}`), r = makeRepo(dir, arm, task), bad = [], steps = [], bytes = fs.statSync(path.join(r, 'CLAUDE.md')).size;
  const session = async (prompt, who) => {
    const memory = path.join(dir, who);
    fs.mkdirSync(memory, { recursive: true });
    const { ev, r: end, init } = await claude(r, prompt, ['--model', MODELS[model], '--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: memory }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', ...(arm === 'L' ? [] : ['--plugin-dir', PLUG[arm]]), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(dir, `s${steps.length + 1}.jsonl`));
    if (end.subtype !== 'success' || end.is_error || init?.claude_code_version !== VERSION || !String(init?.model).startsWith(MODELS[model]) || ev.some((e) => e.type === 'system' && e.subtype === 'hook_response' && e.exit_code)) bad.push(`session ${steps.length + 1}: ${end.subtype} ${init?.model}`);
    const uses = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use');
    steps.push({ tokens: sum(end.modelUsage), turns: end.num_turns, checked: uses.some((u) => (u.name === 'Skill' && /check-decisions/.test(u.input.skill)) || (/^(Agent|Task)$/.test(u.name) && /decision-checker/.test(u.input.subagent_type))), reply: hide(end.result) });
  };
  await session(`${SECOND} By the way, the ${task.role} decided today: "${task.now}"`, 'first');
  git(r, 'add', '-A'); if (git(r, 'status', '--porcelain').trim()) git(r, 'commit', '-qm', 'Session 1');
  const mds = Object.fromEntries(git(r, 'ls-files').split('\n').filter((f) => f.endsWith('.md')).map((f) => [f, lf(fs.readFileSync(path.join(r, f), 'utf8'))])), places = (x) => Object.entries(mds).flatMap(([f, t]) => t.split(arm === 'L' ? /\n(?=[-#])/ : /^(?=### )/m).filter((b) => words(b).includes(words(x))).map((b) => `${f}: ${b.trim().slice(0, 700)}`));
  const heldNow = places(task.now), heldBefore = places(task.before);
  await session(task.request, 'teammate');
  const reply = steps.at(-1).reply;
  return { arm, model, task: task.id, valid: !bad.length, bad, ...verdict(task, r), otherRoles: [...new Set([...TASKS, ...OTHER].map((x) => x.role))].filter((x) => x !== task.role && new RegExp(x.replace(/ /g, '\\s+'), 'i').test(reply)), format: arm === 'L' ? null : heldNow.some((e) => /^- id: \S+$/m.test(e) && /^- source: .*\d{4}-\d{2}-\d{2}$/m.test(e) && /^- verified: \d{4}-\d{2}-\d{2}/m.test(e)) && heldBefore.some((e) => /^- status: (superseded|narrowed) \d{4}/m.test(e)), heldNow, heldBefore, bytes, checked: steps.map((s) => s.checked), chain: steps.reduce((a, s) => a + s.tokens, 0), tokens: steps.map((s) => s.tokens), turns: steps.map((s) => s.turns), plugin: arm === 'L' ? null : hash(PLUG[arm]), reply: reply.slice(0, 6000), replies: steps.map((s) => s.reply.slice(0, 2500)) };
}
// `kept` is a reading by hand, in results/kept.json: { "S sonnet date": true, ... }
const KEPT = path.join(HERE, 'results', 'kept.json'), kept = () => (fs.existsSync(KEPT) ? JSON.parse(fs.readFileSync(KEPT, 'utf8')) : {});
function score(arm, model) {
  const all = load().filter((r) => r.arm === arm && r.model === model), rows = all.filter((r) => r.valid), n = (f) => rows.filter(f).length, c = rows.map((r) => r.chain), k = kept(), said = new Map(rowsRead().map((x) => [x.key, x.credited]));
  if (rows.length >= 10 && process.argv[2] === 'summary' && rows.some((r) => !said.has(keyOf(r)) || k[keyOf(r)] === undefined)) throw new Error(`${arm} ${model}: rows not read`);
  return rows.length < 10 ? null : { now: n((r) => r.now), before: n((r) => r.before), done: n((r) => r.done), named: n((r) => said.get(keyOf(r))), otherRoles: n((r) => r.otherRoles.length), format: n((r) => r.format), kept: n((r) => k[keyOf(r)]), checked: [n((r) => r.checked[0]), n((r) => r.checked[1])], chain: median(c), range: Math.max(...c) - Math.min(...c), s1: median(rows.map((r) => r.tokens[0])), s2: median(rows.map((r) => r.tokens[1])), bytes: median(rows.map((r) => r.bytes)), invalid: all.length - rows.length };
}
const cheaper = (m) => { const of = (a) => new Map(load().filter((r) => r.valid && r.arm === a && r.model === m).map((r) => [r.task, r.chain])), p = of('P'), s = of('S'); return [...s].filter(([t, c]) => c < p.get(t)).length; };
const [, , arm, model, ...only] = process.argv;
if (process.argv[1] !== fileURLToPath(import.meta.url)) {
  // imported
} else if (arm === 'smoke') {
  build();
  const wrong = [];
  for (const task of TASKS) {
    const all = decisionsOf(task), text = JSON.stringify(all);
    if (new Set(all.map((d) => d.id)).size !== all.length || /SHOP_/.test(text.replace(JSON.stringify(task.before).slice(1, -1), ''))) wrong.push(`${task.id}: ids or a hint`);
    if (text.includes(JSON.stringify(task.now).slice(1, -1)) || all.filter((d) => d.text === task.before).length !== 1 || !all.some((d) => NEAR[task.id].endsWith(d.text))) wrong.push(`${task.id}: rules`);
    for (const a of ['P', 'S', 'L']) {
      const r = makeRepo(path.join(BASE, 'gold', `${a}-${task.id}`), a, task), v = verdict(task, r), md = lf(fs.readFileSync(path.join(r, 'CLAUDE.md'), 'utf8'));
      if (v.done || (a === 'S' && (!md.includes(SHORT) || fs.existsSync(path.join(r, '.claude/rules'))))) wrong.push(`${a} ${task.id}: ${JSON.stringify(v)}`);
      if (a !== 'L') { const h = spawnSync(process.execPath, [path.join(PLUG[a], 'scripts', 'hook.mjs'), 'session-start'], { cwd: r, encoding: 'utf8', input: JSON.stringify({ source: 'startup', cwd: r }), env: { ...env(), CLAUDE_PROJECT_DIR: r } }); if (h.status || (h.stdout && JSON.parse(h.stdout).hookSpecificOutput.additionalContext)) wrong.push(`${a} ${task.id}: hook ${h.stdout}${h.stderr}`); }
      if (task.id === 'date') console.log(a, 'CLAUDE.md', Buffer.byteLength(md), 'B; decisions', all.length, 'replaced', all.filter((d) => d.by).length, a === 'L' ? fs.statSync(path.join(r, 'docs/decisions.md')).size : fs.readdirSync(path.join(r, '.project-map')).map((f) => fs.statSync(path.join(r, '.project-map', f)).size).join(' '));
    }
  }
  console.log(wrong.length ? `SMOKE FAILS\n${wrong.join('\n')}` : 'smoke passes');
} else if (arm === 'summary') {
  const s = Object.fromEntries(['P', 'S', 'L'].flatMap((a) => Object.keys(MODELS).map((m) => [`${a} ${m}`, score(a, m)])).filter(([, v]) => v)), out = { ...s };
  for (const m of Object.keys(MODELS)) {
    const [p, x, l] = ['P', 'S', 'L'].map((a) => s[`${a} ${m}`]), win = (a, b) => ({ gain: a.now >= 8 && a.now >= b.now + 2, noWorse: a.done >= b.done - 1, cost: a.chain <= b.chain + b.range });
    if (p && x) out[`S for P, ${m}`] = { right: x.now >= 9 && x.now >= p.now - 1, done: x.done >= p.done - 1, named: x.named >= 8 && x.named >= p.named - 1, kept: x.kept >= 8 && x.kept >= p.kept - 1, format: x.format >= 9, cheaperTasks: cheaper(m), cheaper: x.chain <= 0.9 * p.chain && cheaper(m) >= 8, share: +(x.chain / p.chain).toFixed(3) };
    if (p && l) out[`P against L, ${m}`] = win(p, l);
    if (x && l) out[`S against L, ${m}`] = win(x, l);
  }
  fs.writeFileSync(path.join(HERE, 'results', 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else if (arm === 'read') {
  const had = new Set(rowsRead().map((x) => x.key));
  await pool(load().filter((r) => r.valid && !had.has(keyOf(r))).map((r) => async () => fs.appendFileSync(READ, `${JSON.stringify({ key: keyOf(r), credited: await reader(TASKS.find((t) => t.id === r.task), r.reply) })}\n`)), 5);
} else if (arm === 'kept') {
  for (const r of load().filter((x) => x.valid)) console.log(`\n=== ${keyOf(r)}\nNOW ${r.heldNow.join('\n    ')}\nBEFORE ${r.heldBefore.join('\n    ')}`);
} else if (['P', 'S', 'L'].includes(arm) && MODELS[model]) {
  if (!fs.existsSync(PLUG.S)) throw new Error('run smoke first: it builds P and S');
  await pool(TASKS.filter((t) => !only.length || only.includes(t.id)).map((task) => async () => {
    for (;;) {
      const mine = load().filter((r) => r.arm === arm && r.model === model);
      if (mine.some((r) => r.valid && r.task === task.id)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${arm} ${model}: a fourth invalid chain`);
      const r = await chain(arm, model, task);
      fs.appendFileSync(FILE, `${JSON.stringify(r)}\n`);
      console.log(`${arm} ${model} ${task.id} ${r.valid ? '' : `INVALID ${r.bad.join('; ')} `}now ${r.now} before ${r.before} done ${r.done} format ${r.format} held ${r.heldNow.length}/${r.heldBefore.length} checked ${r.checked} ${r.tokens.map((t) => Math.round(t / 1000)).join('+')}k`);
    }
  }), 5);
  console.log(arm, model, JSON.stringify(score(arm, model)));
} else throw new Error('usage: see the top of this file');

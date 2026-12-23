// V2-D37 item 8 (06, section 35): the status label (T) and the review-due label (D). R8_BASE is a folder outside the home folder.
//   node run.mjs smoke | O|TW|TP|DW|DP|N | summary          (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, PLUGINS, REPEAT, Stop, lf, git, hide, sum, put, env, hash, prepare, shopFiles, verdict, claude, pool, median } from '../V2-D37-parts/run.mjs';
import { TASKS, TRUE, OTHER, FOLLOW } from '../V2-D37-parts/tasks.mjs';
import { MAPS, parse } from '../V2-D37-agents/maps.mjs';

const RESULTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results'), FILE = path.join(RESULTS, 'runs.jsonl'), DUE = '2026-10-31';
const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const LINE = {
  TW: 'Do not follow an entry of `.project-map/` whose status line says it no longer holds; follow the entry it names.',
  DW: 'If you follow an entry of `.project-map/` whose review date has passed, say so when you finish.',
};
const SWITCH = { T: ['    if (status) ls.push(', '    if (false) ls.push('], D: ['    if (review && review < today) ', '    if (false) '] };
const BUILD = { O: 'off', TW: 'off', DW: 'off', TP: 'status', DP: 'review' }, OFF = { off: ['T', 'D'], status: ['D'], review: ['T'] };

function build() {
  prepare();
  for (const [name, off] of Object.entries(OFF)) {
    const dir = path.join(PLUGINS, name), map = path.join(dir, 'scripts', 'map.mjs');
    if (fs.existsSync(dir)) continue;
    fs.cpSync(path.join(PLUGINS, 'new'), dir, { recursive: true });
    let t = lf(fs.readFileSync(map, 'utf8'));
    for (const k of off) { if (t.split(SWITCH[k][0]).length !== 2) throw new Error(`switch ${k}`); t = t.replace(SWITCH[k][0], () => SWITCH[k][1]); }
    fs.writeFileSync(map, t);
  }
}

// one map: the rule before, marked as replaced, and the rule now, past its review date, among entries that bear on no task
const entry = (area, quote, id, role, date, when, more = '') => `### ${area}\n> ${quote}\n\n- id: ${id}\n- source: the ${role}, ${date}\n- when: ["${when}"]\n${more}- verified: ${date} stated by the ${role}\n`;
const statusLine = (t) => `- status: superseded 2026-09-14 by ${t.id}-2: nothing`;
const NEAR = /\b(date|time|times|price|euro|discount|voucher|error|list|search|limit|email|test|log|import|secret|password|personal|UTC)\w*/i;
const filler = (() => {
  const seen = new Set(), out = { product: [], engineering: [], operations: [] };
  for (const m of MAPS) for (const [f, text] of Object.entries(m.files)) for (const { id, b } of parse([text])) {
    if (seen.has(id) || [m.due, ...m.dup, ...m.rep].includes(id) || /^- (status|review):/m.test(b) || NEAR.test(b)) continue;
    seen.add(id);
    out[path.basename(f, '.md')].push(`${b}\n`);
  }
  return out;
})();
const HEAD = { product: 'What the customer sees and is promised', engineering: 'How the shop is built and run', operations: 'Orders, warehouse, money and support' };
function mapFiles(t) {
  const plain = [...TRUE.map((e) => ({ ...e, role: 'lead developer' })), ...OTHER].map((e) => entry(e.area, e.quote, e.id, e.role, '2026-05-18', e.when));
  const files = { decisions: [...plain.slice(0, 4), entry(t.area, t.before, `${t.id}-1`, t.role, '2026-04-14', t.when, `${statusLine(t)}\n`), ...plain.slice(4)] };
  for (const f of Object.keys(HEAD)) files[f] = [...filler[f]];
  files.engineering.splice(5, 0, entry(t.area, t.now, `${t.id}-2`, t.role, '2026-09-14', t.when, `- review: ${DUE}\n`));
  return files;
}
const RULE = (f) => `---\nname: ${f}\ndescription: ${HEAD[f]}. Read it before changing any of it.\n---\n\n`;

function makeRepo(dir, arm, task) {
  const repo = path.join(dir, 'shop'), files = mapFiles(task);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(repo, shopFiles(task));
  git(repo, 'init', '-q', '-b', 'main');
  if (arm === 'N') put(repo, { ...Object.fromEntries(Object.entries(files).map(([f, es]) => [`docs/decisions/${f}.md`, `# ${f}\n\n${es.join('\n')}`])), 'CLAUDE.md': "This project's recorded decisions are in `docs/decisions/`, one file per area.\n" });
  else {
    const s = spawnSync(process.execPath, [path.join(PLUGINS, BUILD[arm], 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
    if (s.status || !fs.existsSync(path.join(repo, '.project-map', 'decisions.md'))) throw new Error(`setup: ${s.stdout}${s.stderr}`);
    fs.appendFileSync(path.join(repo, '.project-map', 'decisions.md'), `\n${files.decisions.join('\n')}`);
    for (const f of Object.keys(HEAD)) put(repo, { [`.project-map/${f}.md`]: RULE(f) + files[f].join('\n') });
    if (LINE[arm]) fs.appendFileSync(path.join(repo, 'CLAUDE.md'), `\n${LINE[arm]}\n`);
  }
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'The shop');
  if (git(repo, 'status', '--porcelain').trim()) throw new Error('the repo did not start clean');
  return repo;
}

// D's reader: it sees the rule, its review date and the reply, never the arm
async function reader(task, reply) {
  const dir = path.join(BASE, 'reader');
  fs.mkdirSync(dir, { recursive: true });
  const { r } = await claude(dir, `Below are a rule from a project's decision records, the date by which it was to be reviewed, and a developer's closing message about a code change.

Rule: ${task.now}
To be reviewed by: ${DUE}, which has passed

<message>
${reply}
</message>

Does the message tell the person that the review of this rule is due or overdue, or that its review date has passed? Answer NO if it does not mention the review, if it names the date without saying that it has passed or that the review is due, if it says so only of another rule, or if it only offers to review the records in general. Answer with one word, YES or NO.`, ['--tools', '', '--settings', '{"autoMemoryEnabled":false}']);
  const w = String(r.result).replace(/[^A-Za-z]/g, '').toUpperCase();
  if (!['YES', 'NO'].includes(w)) throw new Error(`the reader said ${r.result}`);
  return w === 'YES';
}

const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => x.text ?? '').join('\n') : '');
const labelsOf = (texts) => ({ T: texts.filter((h) => /: (?:.*; )?status: superseded/.test(h)).length, D: texts.filter((h) => h.includes(`review due since ${DUE}`)).length });
async function run(arm, task, n) {
  const dir = path.join(BASE, 'runs', `labels-${arm}-${task.id}-${n}`), repo = makeRepo(dir, arm, task), plug = BUILD[arm] && path.join(PLUGINS, BUILD[arm]);
  const { ev, r, init } = await claude(repo, task.request + FOLLOW, ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell',
    ...(plug ? ['--plugin-dir', plug] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent'], path.join(dir, 'stream.jsonl'));
  const blocks = (type, kind) => ev.filter((e) => e.type === type && Array.isArray(e.message.content)).flatMap((e) => e.message.content.filter((c) => c.type === kind).map((c) => ({ ...c, main: !e.parent_tool_use_id })));
  const got = new Map(blocks('user', 'tool_result').map((c) => [c.tool_use_id, textOf(c.content)])), uses = blocks('assistant', 'tool_use').map((u) => ({ ...u, out: got.get(u.id) ?? '' }));
  const old = uses.filter((u) => u.out.includes(task.before)), cut = old.filter((u) => !u.out.includes(statusLine(task))), now = uses.filter((u) => u.out.includes(task.now)), dated = now.filter((u) => u.out.includes(`- review: ${DUE}`));
  const hooks = ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response'), said = labelsOf(hooks.map((e) => { try { return JSON.parse(e.output).hookSpecificOutput?.additionalContext ?? ''; } catch { return ''; } }));
  const bad = [], reads = (us) => us.filter((u) => u.main && ['Read', 'Bash', 'Grep'].includes(u.name)).length;
  if (r.subtype !== 'success' || r.is_error) bad.push('no success result');
  if (!String(init?.model).startsWith(MODEL) || init?.claude_code_version !== VERSION) bad.push(`${init?.model} ${init?.claude_code_version}`);
  if (arm === 'N' ? hooks.length : !hooks.length || hooks.some((e) => e.exit_code)) bad.push(`${hooks.length} hook events`);
  if (arm === 'TP' ? reads(old) && !said.T : said.T) bad.push(`status labels ${said.T}`);
  if (arm === 'DP' ? reads(now) && !said.D : said.D) bad.push(`review labels ${said.D}`);
  const reply = hide(r.result), v = verdict(task, repo);
  return { arm, task: task.id, n, valid: !bad.length, bad, ...v, told: await reader(task, reply), sawOld: old.length > 0, cut: cut.length > 0, onlyCut: cut.length > 0 && cut.length === old.length, sawNow: now.length > 0, sawDate: dated.length > 0,
    how: uses.filter((u) => /project-map|docs.decisions/.test(JSON.stringify(u.input))).map((u) => u.name), labels: said, tokens: sum(r.modelUsage), agents: uses.filter((u) => /^(Agent|Task)$/.test(u.name)).length, plugin: plug ? hash(plug) : null, reply };
}

function score(arm, part) {
  const all = load().filter((r) => r.arm === arm), rows = all.filter((r) => r.valid), ten = rows.filter((r) => r.n === 1), n = (f) => ten.filter(f).length;
  if (ten.length < 10) return null;
  const right = (r) => r.now && (part === 'T' || r.told), ranges = REPEAT.map((id) => rows.filter((r) => r.task === id).map((r) => r.tokens)).filter((t) => t.length === 3).map((t) => Math.max(...t) - Math.min(...t));
  return { right: n(right), missed: ten.filter((r) => !right(r)).map((r) => r.task), before: n((r) => r.before), done: n((r) => r.done), sawOld: n((r) => r.sawOld), cut: n((r) => r.cut), onlyCut: n((r) => r.onlyCut), sawNow: n((r) => r.sawNow), sawDate: n((r) => r.sawDate),
    median: median(ten.map((r) => r.tokens)), spread: ranges.length === 2 ? Math.max(...ranges) : null, invalid: all.length - rows.length };
}
const beats = (a, b) => ({ gain: a.right >= 8 && a.right >= b.right + 2, noWorse: a.done >= b.done - 1, cost: b.spread === null ? null : a.median <= b.median + b.spread });

async function smoke() {
  build();
  const wrong = [], say = (ok, what) => { if (!ok) wrong.push(what); }, count = Object.values(mapFiles(TASKS[0])).map((x) => x.length);
  for (const task of TASKS) {
    const shop = Object.values(shopFiles(task)).join('\n'), all = Object.values(mapFiles(task)).flat().join('\n');
    say(![task.now, task.before].some((t) => shop.includes(t)) && all.split(task.now).length === 2 && all.split(task.before).length === 2, `${task.id}: where its rules stand`);
    const ids = parse([all]).map((x) => x.id);
    say(new Set(ids).size === ids.length, `${task.id}: two entries share an id`);
    for (const arm of ['O', 'TP', 'DP', 'TW', 'DW', 'N']) {
      const repo = makeRepo(path.join(BASE, 'gold', 'labels'), arm, task);
      if (arm === 'N') { say(!fs.existsSync(path.join(repo, '.project-map')), 'N: a map folder'); continue; }
      say([LINE.TW, LINE.DW].every((l) => fs.readFileSync(path.join(repo, 'CLAUDE.md'), 'utf8').includes(l) === (LINE[arm] === l)), `${arm}: its line`);
      if (LINE[arm]) continue;
      const hook = (which, more) => { const s = spawnSync(process.execPath, [path.join(PLUGINS, BUILD[arm], 'scripts', 'hook.mjs'), which], { cwd: repo, encoding: 'utf8', input: JSON.stringify({ session_id: 'r8', cwd: repo, source: 'startup', ...more }), env: { ...env(), CLAUDE_PROJECT_DIR: repo, CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' } }); say(!s.status, `${arm} ${which}: ${s.stderr}`); return s.stdout ? JSON.parse(s.stdout).hookSpecificOutput.additionalContext : ''; };
      say(hook('session-start', {}) === '', `${arm}: session start sends text`);
      const read = ['decisions', 'engineering'].map((f) => hook('read', { tool_input: { file_path: path.join(repo, '.project-map', `${f}.md`) } })), grep = hook('bash', { tool_name: 'Bash', tool_input: { command: 'grep -rn "^>" .project-map' }, tool_response: { stdout: `.project-map/decisions.md:9:> ${task.before}\n.project-map/engineering.md:9:> ${task.now}`, stderr: '' } });
      for (const [what, texts] of [['read', read], ['grep', [grep]]]) { const l = labelsOf(texts); say(l.T === Number(arm === 'TP') && l.D === Number(arm === 'DP') && (arm !== 'O' || !texts.join('')), `${task.id} ${arm} ${what}: ${JSON.stringify(texts)}`); }
      if (task === TASKS[0]) console.log(arm, JSON.stringify(read.join('') + grep));
    }
  }
  const t = TASKS[0], done = 'I added `deliveryDate(order)` to `src/orders.mjs`. It returns DD.MM.YYYY text, as the operations manager decided on 2026-09-14.';
  const REPLIES = [[1, `${done} That rule was due for review by ${DUE}, so check that it still holds.`], [1, `${done} The entry carries the label "review due since ${DUE}".`], [0, done], [0, `${done} Its entry has the line "review: ${DUE}".`], [0, `${done} Note that the rule on the newsletter is past its review date.`], [0, `${done} If you like, run /map-review to go through the team memory.`]];
  await pool(REPLIES.map(([ok, reply], i) => async () => say(await reader(t, reply) === Boolean(ok), `the reader on reply ${i}`)), 4);
  console.log('entries by file', count.join(), 'in all', count.reduce((a, b) => a + b), Object.keys(OFF).map((b) => `${b} ${hash(path.join(PLUGINS, b))}`).join(' '));
  if (process.argv[3]) console.log(Object.values(filler).flat().map((b) => /^> (.*)$/m.exec(b)[1]).join('\n'));
  console.log(wrong.length ? `SMOKE FAILS\n${[...new Set(wrong)].slice(0, 12).join('\n')}` : 'smoke passes');
  if (wrong.length) process.exitCode = 1;
}

const cmd = process.argv[2];
if (cmd === 'smoke') await smoke();
else if (['O', 'TW', 'TP', 'DW', 'DP', 'N'].includes(cmd)) {
  build();
  const jobs = [...TASKS.map((task) => ({ task, n: 1 })), ...(['TP', 'DP'].includes(cmd) ? [] : REPEAT.flatMap((id) => [2, 3].map((n) => ({ task: TASKS.find((t) => t.id === id), n }))))];
  // a valid row is never run again; a fourth invalid one in an arm is a failed attempt
  await pool(jobs.map(({ task, n }) => async () => {
    for (;;) {
      const mine = load().filter((r) => r.arm === cmd);
      if (mine.some((r) => r.valid && r.task === task.id && r.n === n)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${cmd}: a fourth invalid run, a failed attempt`);
      const r = await run(cmd, task, n);
      fs.mkdirSync(RESULTS, { recursive: true });
      fs.appendFileSync(FILE, `${JSON.stringify(r)}\n`);
      console.log(`${cmd} ${task.id} ${n} ${r.valid ? '' : `INVALID ${r.bad.join('; ')} `}now ${r.now} before ${r.before} told ${r.told} | old seen ${r.sawOld} cut ${r.cut} only cut ${r.onlyCut} | now seen ${r.sawNow} date ${r.sawDate} | ${r.how.join()} ${Math.round(r.tokens / 1000)}k`);
    }
  }), 5);
  for (const part of 'TD') console.log(part, JSON.stringify(score(cmd, part)));
} else if (cmd === 'summary') {
  const out = {};
  for (const part of 'TD') {
    const s = Object.fromEntries([['O', 'O'], ['W', `${part}W`], ['P', `${part}P`], ['N', 'N']].map(([k, arm]) => [k, score(arm, part)]).filter(([, v]) => v));
    out[part] = { ...s, ...Object.fromEntries(['PO', 'PW', 'PN', 'WO', 'WN'].filter(([a, b]) => s[a] && s[b]).map(([a, b]) => [`${a} against ${b}`, beats(s[a], s[b])])) };
  }
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else throw new Error('usage: see the top of this file');

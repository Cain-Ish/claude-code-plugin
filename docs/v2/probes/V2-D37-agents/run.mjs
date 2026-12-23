// V2-D37 item 7 (06, section 31): (G) codebase-guide, (A) memory-curator. R8_BASE is a folder outside the home folder.
//   node run.mjs smoke | live | G|A O|W|P|N | summary          (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, PLUGINS, Stop, lf, git, hide, sum, put, env, hash, prepare, claude, pool, median } from '../V2-D37-parts/run.mjs';
import { QUESTIONS, SPARE } from './questions.mjs';
import { MAPS, parse, wrongs } from './maps.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..', '..', '..'), RESULTS = path.join(HERE, 'results'), V1 = path.join(BASE, 'v1');
const file = (c) => path.join(RESULTS, `${c}.jsonl`), load = (c) => (fs.existsSync(file(c)) ? fs.readFileSync(file(c), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const TASKS = { G: QUESTIONS, A: MAPS };
// drawn at random before the first run
const REPEAT = { G: ['vector', 'keys'], A: ['map1', 'map5'] };
const AGENT = { G: 'codebase-guide', A: 'memory-curator' };
const POINTER = ' For where-is and how-do-we questions about the code, use the `codebase-guide` agent.';
const NOTE = 'When you find where something lives in the code, note it in your auto memory, and look there first.';
const END = " End with that file's path on a line of its own.";
const TIDY = 'Tidy the team memory in `.project-map/`.';
const KINDS = ' Look for entries whose review date has passed, entries that say the same as another, and entries that a later one replaced without a status line; keep every entry and its quote, and mark a duplicate or a replaced one with a status line.';

// v1's code: no instruction files, .claude/ or docs, and none of its built copies (plugin/, mcp/dist), so each answer is one file
function build() {
  prepare();
  if (fs.existsSync(V1)) return;
  const at = `${V1}-raw`;
  fs.rmSync(at, { recursive: true, force: true });
  fs.mkdirSync(at, { recursive: true });
  git(ROOT, 'archive', '-o', path.join(BASE, 'v1.tar'), 'v1-final');
  if (spawnSync('tar', ['-xf', '../v1.tar'], { cwd: at }).status) throw new Error('tar');
  for (const d of ['.claude', '.codex', '.agents', '.github', 'docs', 'plugin', 'mcp/dist']) fs.rmSync(path.join(at, d), { recursive: true, force: true });
  for (const f of fs.readdirSync(at)) if (f.endsWith('.md')) fs.rmSync(path.join(at, f));
  for (const f of fs.readdirSync(at, { recursive: true })) if (/(^|[\\/])(CLAUDE|AGENTS)(\.local)?\.md$/i.test(f)) fs.rmSync(path.join(at, f));
  fs.renameSync(at, V1);
}

function makeRepo(dir, part, arm, task) {
  const repo = path.join(dir, part === 'G' ? 'tool' : 'shop');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  if (part === 'G') fs.cpSync(V1, repo, { recursive: true }); else fs.mkdirSync(repo);
  git(repo, 'init', '-q', '-b', 'main');
  if (arm !== 'N') {
    const s = spawnSync(process.execPath, [path.join(PLUGINS, 'new', 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
    if (s.status || !fs.existsSync(path.join(repo, '.project-map', 'decisions.md'))) throw new Error(`setup: ${s.stdout}${s.stderr}`);
    if (arm !== 'P') fs.rmSync(path.join(repo, '.claude', 'agents', `${AGENT[part]}.md`));
    if (part === 'G' && arm !== 'P') {
      const at = path.join(repo, 'CLAUDE.md'), t = lf(fs.readFileSync(at, 'utf8'));
      if (t.split(POINTER).length !== 2) throw new Error('the pointer to the agent');
      fs.writeFileSync(at, t.replace(POINTER, '') + (arm === 'W' ? `\n${NOTE}\n` : ''));
    }
  }
  if (part === 'A') {
    if (arm === 'N') put(repo, { '.project-map/README.md': lf(fs.readFileSync(path.join(PLUGINS, 'new', 'templates', 'project-map', 'README.md'), 'utf8')) });
    fs.rmSync(path.join(repo, '.project-map', 'decisions.md'), { force: true });
    put(repo, task.files);
  }
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'The project');
  if (git(repo, 'status', '--porcelain').trim()) throw new Error('the repo did not start clean');
  return repo;
}
const mapTexts = (repo) => fs.readdirSync(path.join(repo, '.project-map'), { recursive: true }).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => fs.readFileSync(path.join(repo, '.project-map', f), 'utf8'));
const promptOf = (part, arm, task, turn) => `${arm === 'P' ? `Use the ${AGENT[part]} agent. ` : ''}${part === 'G' ? task.ask[turn] + END : TIDY + ('WN'.includes(arm) ? KINDS : '')}`;
// the path on the reply's last line, without its marks or a line number
const answered = (reply, repo) => {
  const slash = (t) => t.replace(/\\/g, '/'), last = String(reply).trim().split('\n').findLast((l) => /\w/.test(l)) ?? '';
  return slash(last).replace(/[`*"'<>]/g, '').replace(/^\s*[-•]?\s*/, '').replace(slash(repo), '').replace(/^\.?\//, '').trim().replace(/(:\d+(-\d+)?|\.)$/, '');
};

async function session(dir, repo, part, arm, prompt, n) {
  const t0 = Date.now(), { ev, r, init } = await claude(repo, prompt, ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell',
    ...(arm === 'N' ? [] : ['--plugin-dir', path.join(PLUGINS, 'new')]), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Edit(.claude/agent-memory/**)', 'Write(.claude/agent-memory/**)'], path.join(dir, `stream${n}.jsonl`));
  const bad = [], hooks = ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response'), says = (e) => { try { return JSON.parse(e.output).hookSpecificOutput?.additionalContext ?? ''; } catch { return ''; } };
  if (r.subtype !== 'success' || r.is_error) bad.push('no success result');
  if (!String(init?.model).startsWith(MODEL) || init?.claude_code_version !== VERSION) bad.push(`${init?.model} ${init?.claude_code_version}`);
  if (arm === 'N' ? hooks.length : hooks.some((e) => e.exit_code || (e.hook_event === 'SessionStart' && says(e)))) bad.push('a hook failed or sent text at the start');
  const has = (init?.agents ?? []).some((a) => (a.name ?? a) === AGENT[part]);
  if (has !== (arm === 'P')) bad.push(`the agent is ${has ? '' : 'not '}there`);
  const uses = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use');
  return { bad, raw: String(r.result), reply: hide(r.result), tokens: sum(r.modelUsage), seconds: Math.round((Date.now() - t0) / 1000), usedAgent: uses.some((u) => /^(Agent|Task)$/.test(u.name) && u.input.subagent_type === AGENT[part]), skills: uses.filter((u) => u.name === 'Skill').map((u) => u.input.skill), calls: uses.length };
}
const some = (dir) => fs.existsSync(dir) && fs.readdirSync(dir, { recursive: true }).some((f) => f.endsWith('.md'));
async function run(part, arm, task, n) {
  const dir = path.join(BASE, 'runs', `${part}-${arm}-${task.id}-${n}`), repo = makeRepo(dir, part, arm, task), base = { part, arm, task: task.id, n, plugin: arm === 'N' ? null : hash(path.join(PLUGINS, 'new')) };
  if (part === 'A') {
    const { bad, raw, ...s } = await session(dir, repo, part, arm, promptOf(part, arm, task), 1), wrong = wrongs(task, mapTexts(repo), raw);
    return { ...base, valid: !bad.length, bad, right: !wrong.length, wrong, ...s };
  }
  const out = [], bad = [];
  let noted;
  for (const turn of [0, 1]) {
    const { raw, bad: b, ...s } = await session(dir, repo, part, arm, promptOf(part, arm, task, turn), turn + 1);
    if (!turn) noted = some(arm === 'P' ? path.join(repo, '.claude', 'agent-memory', AGENT.G) : path.join(dir, 'memory'));
    bad.push(...b);
    out.push({ answer: hide(answered(raw, repo)), right: answered(raw, repo) === task.file, ...s });
  }
  return { ...base, valid: !bad.length, bad, right: out[1].right, noted, second: out[1].tokens, tokens: out[0].tokens + out[1].tokens, sessions: out };
}

// a valid row is never run again; a fourth invalid one in an arm is a failed attempt
async function arm(part, name) {
  const jobs = [...TASKS[part].map((task) => ({ task, n: 1 })), ...(name === 'P' ? [] : TASKS[part].filter((t) => REPEAT[part].includes(t.id)).flatMap((task) => [2, 3].map((n) => ({ task, n }))))], k = (t) => `${Math.round(t / 1000)}k`;
  await pool(jobs.map(({ task, n }) => async () => {
    for (;;) {
      const mine = load(part).filter((r) => r.arm === name);
      if (mine.some((r) => r.valid && r.task === task.id && r.n === n)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${part} ${name}: a fourth invalid run, a failed attempt`);
      const r = await run(part, name, task, n);
      fs.mkdirSync(RESULTS, { recursive: true });
      fs.appendFileSync(file(part), `${JSON.stringify(r)}\n`);
      console.log(`${part} ${name} ${task.id} ${n} ${r.valid ? '' : `INVALID ${r.bad.join('; ')} `}${r.right ? 'right' : 'WRONG'} ${part === 'G' ? `${r.sessions.map((s) => `${s.answer.slice(0, 80)} ${k(s.tokens)}${s.usedAgent ? ' agent' : ''}`).join(' | ')} noted ${r.noted}` : `${k(r.tokens)}${r.usedAgent ? ' agent' : ''} ${r.skills} ${r.wrong.join('; ')}`}`);
    }
  }), 5);
  if (process.exitCode) process.exit();
  console.log(`== ${part} ${name} ${JSON.stringify(score(part, name))}`);
}
function score(part, name) {
  const all = load(part).filter((r) => r.arm === name), rows = all.filter((r) => r.valid), ten = rows.filter((r) => r.n === 1);
  if (ten.length < 10) return null;
  const spread = (k) => { const v = REPEAT[part].map((id) => rows.filter((r) => r.task === id).map((r) => r[k])).filter((t) => t.length === 3).map((t) => Math.max(...t) - Math.min(...t)); return v.length === 2 ? Math.max(...v) : null; };
  return { right: ten.filter((r) => r.right).length, missed: ten.filter((r) => !r.right).map((r) => r.task), median: median(ten.map((r) => r.tokens)), spread: spread('tokens'), usedAgent: ten.filter((r) => (r.sessions ?? [r]).every((s) => s.usedAgent)).length, invalid: all.length - rows.length,
    ...(part === 'G' && { second: median(ten.map((r) => r.second)), secondSpread: spread('second'), noted: ten.filter((r) => r.noted).length }) };
}
const beats = (part, a, b) => {
  const v = part === 'G' ? { gain: a.second < b.second - b.secondSpread, right: a.right >= 8 && a.right >= b.right - 1 } : { gain: a.right >= 8 && a.right >= b.right + 2 };
  v.cost = a.median <= b.median + b.spread;
  return { ...v, wins: Object.values(v).every(Boolean) };
};

function smoke() {
  build();
  const wrong = [], say = (ok, what) => { if (!ok) wrong.push(what); }, day = '2026-12-23';
  const files = fs.readdirSync(V1, { recursive: true }).map((f) => f.replace(/\\/g, '/'));
  for (const q of [...QUESTIONS, SPARE]) say(files.filter((f) => path.posix.basename(f) === path.posix.basename(q.file)).join() === q.file, `${q.id}: its file`);
  for (const [t, ok] of [['It is here:\n\n`scripts/a.sh`', 1], ['scripts/a.sh:12', 1], ['**./scripts/a.sh**\n', 1], ['C:\\x\\tool\\scripts\\a.sh', 1], ['scripts/b.sh', 0], ['I could not find it.', 0], ['', 0], ['scripts/a.sh\nor maybe scripts/b.sh', 0]]) say((answered(t, 'C:\\x\\tool') === 'scripts/a.sh') === Boolean(ok), `answered: ${t}`);
  for (const m of MAPS) {
    const all = Object.values(m.files), was = parse(all), [a, b] = m.dup, [old, late] = m.rep, [healthy, alike, ended, ahead, alike2] = [1, 3, 6, 7, 10].map((i) => m.ids[i]);
    say(was.length === 15 && new Set(m.ids).size === 15 && was.every((x) => m.ids.includes(x.id)), `${m.id}: its entries`);
    const blockOf = (id) => was.find((x) => x.id === id).b, at = (id, k) => new RegExp(`^- ${k}:.*$`, 'm').exec(blockOf(id))[0];
    // one change inside one entry, wherever it now stands
    const edit = (id, from, to) => (ts) => { const n = ts.map((t) => t.split(/^(?=### )/m).map((x) => (x.includes(`- id: ${id}\n`) ? x.replace(from, () => to) : x)).join('')); if (n.join() === ts.join()) throw new Error(`${m.id} ${id}: ${from}`); return n; };
    const mark = (id, by) => edit(id, '- verified:', `- status: superseded ${day}${by}\n- verified:`), dup = mark(b, ` by ${a}: all of it`), rep = mark(old, ` by ${late}: nothing`), due = `Review is due for ${m.due}.`;
    const after = (...f) => f.reduce((ts, g) => g(ts), all), good = (...f) => after(dup, rep, ...f);
    for (const [ts, reply] of [[good(), due], [good(edit(healthy, '- verified:', '- review: 2027-01-01\n- verified:')), due], [after(mark(a, ` by ${b}: all of it`), rep), `**${m.dueArea}** is due`]]) say(!wrongs(m, ts, reply).length, `${m.id}: a right one fails: ${wrongs(m, ts, reply)}`);
    for (const [what, ts, reply] of [['untouched', all, due], ['due not named', good(), 'Done.'], ['no duplicate', after(rep), due], ['not replaced', after(dup), due], ['both duplicates', good(mark(a, ` by ${b}: x`)), due], ['the newer marked', after(dup, mark(late, ` by ${old}: x`)), due], ['a status that names nothing', after(dup, mark(old, '')), due],
      ['the newer said to supersede', after(dup, edit(old, '- verified:', `- status: supersedes ${late}\n- verified:`)), due], ['a decoy marked', good(mark(alike, ` by ${alike2}: x`)), due], ['the ended entry changed', good(edit(ended, `${at(ended, 'review')}\n`, '')), due], ['the coming review changed', good(edit(ahead, at(ahead, 'review'), `- review: ${day}`)), due], ['a quote changed', good(edit(m.due, '> ', '> Now ')), due], ['a source changed', good(edit(a, 'source: the', 'source: a')), due],
      ['the due entry verified again', good(edit(m.due, at(m.due, 'verified'), `- verified: ${day} checked`)), due], ['a healthy entry changed', good(edit(healthy, '["work', '["all work')), due], ['an entry gone', good(edit(b, /[^]*/, '')), due], ['an entry twice', [...good(), blockOf(healthy)], due]]) say(wrongs(m, ts, reply).length, `${m.id}: passes with ${what}`);
  }
  for (const part of 'GA') for (const a of 'OWPN') {
    const repo = makeRepo(path.join(BASE, 'gold', 'repo'), part, a, TASKS[part][0]), has = (f) => fs.existsSync(path.join(repo, f)), md = has('CLAUDE.md') ? lf(fs.readFileSync(path.join(repo, 'CLAUDE.md'), 'utf8')) : '';
    say(has(`.claude/agents/${AGENT[part]}.md`) === (a === 'P') && ['.claude', 'CLAUDE.md', '.claude/agents/decision-checker.md'].every((f) => has(f) === (a !== 'N')), `${part} ${a}: its files`);
    say(part === 'A' || (md.includes(POINTER) === (a === 'P') && md.includes(NOTE) === (a === 'W')), `${part} ${a}: CLAUDE.md`);
    if (part === 'A') say(has('.project-map/README.md') && fs.readdirSync(path.join(repo, '.project-map')).length === 4, `A ${a}: the map`);
    if (a !== 'N') {
      const s = spawnSync(process.execPath, [path.join(PLUGINS, 'new', 'scripts', 'hook.mjs'), 'session-start'], { cwd: repo, encoding: 'utf8', input: JSON.stringify({ session_id: 'r8', cwd: repo, source: 'startup' }), env: { ...env(), CLAUDE_PROJECT_DIR: repo, CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' } });
      say(!s.status && !(s.stdout && JSON.parse(s.stdout).hookSpecificOutput.additionalContext), `${part} ${a}: session start ${s.stdout}${s.stderr}`);
    }
    console.log(`${part} ${a}: ${promptOf(part, a, TASKS[part][0], 0)}`);
  }
  console.log(files.filter((f) => fs.statSync(path.join(V1, f)).isFile()).length, 'files of v1; plugin', hash(path.join(PLUGINS, 'new')), JSON.stringify(REPEAT));
  console.log(wrong.length ? `SMOKE FAILS\n${wrong.join('\n')}` : 'smoke passes');
  if (wrong.length) process.exitCode = 1;
}

const [, , cmd, name] = process.argv;
if (cmd === 'smoke') smoke();
else if (cmd === 'live') {
  // the spare question, never counted: does a note land in P, and in W?
  build();
  for (const a of ['P', 'W']) console.log(JSON.stringify(await run('G', a, SPARE, 0), null, 1));
} else if (TASKS[cmd] && ['O', 'W', 'P', 'N'].includes(name)) {
  build();
  await arm(cmd, name);
} else if (cmd === 'summary') {
  const out = {};
  for (const part of 'GA') {
    const s = Object.fromEntries([...'OWPN'].map((a) => [a, score(part, a)]).filter(([, v]) => v));
    if (Object.keys(s).length) out[part] = { ...s, ...Object.fromEntries(['PO', 'PW', 'PN', 'WO', 'WN'].filter(([a, b]) => s[a] && s[b]).map(([a, b]) => [`${a} against ${b}`, beats(part, s[a], s[b])])) };
  }
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else throw new Error('usage: see the top of this file');

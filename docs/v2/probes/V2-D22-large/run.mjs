// 06, section 48: a map of hundreds of entries. R8_BASE is a folder outside the home folder.
//   node run.mjs smoke | follow | review | summary          (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, PLUGINS, Stop, git, hide, sum, put, env, hash, prepare, shopFiles, verdict, claude, pool, median } from '../V2-D37-parts/run.mjs';
import { TASKS, TRUE, OTHER, FOLLOW } from '../V2-D37-parts/tasks.mjs';
import { MAPS as OLD, parse } from '../V2-D37-agents/maps.mjs';
import { MAPS, missed } from '../V2-D37-review/maps.mjs';
import { ONE, makeRepo as reviewRepo } from '../V2-D37-review/run.mjs';
import { ABOUT, front, made } from './made.mjs';

const RESULTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results'), NEW = path.join(PLUGINS, 'new');
const load = (f) => { const p = path.join(RESULTS, `${f}.jsonl`); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; };
const NEAR = /\b(date|time|times|price|euro|discount|voucher|error|list|search|limit|email|test|log|import|secret|password|personal|UTC)\w*/i;
const entry = (t, quote, n, date, more = '') => `### ${t.area}\n> ${quote}\n\n- id: ${n}\n- source: the ${t.role ?? 'lead developer'}, ${date}\n${more}- verified: ${date} stated by the ${t.role ?? 'lead developer'}\n`;
const status = (t) => `- status: superseded 2026-09-14 by ${t.id}-2: nothing`;
const mid = (list, e) => list.splice(list.length >> 1, 0, e);

// every second task has the rule that holds now in the long file, the others the replaced one
const nowInLong = (t) => TASKS.indexOf(t) % 2 === 1;
function mapFiles(t) {
  const files = Object.fromEntries(Object.entries(made()).map(([f, es]) => [f, es.map((e) => e.text)])), seen = new Set();
  files.engineering = OLD.flatMap((m) => parse(Object.values(m.files)).filter(({ id, b }) => !seen.has(id) && ![m.due, ...m.dup, ...m.rep].includes(id) && !/^- (status|review):/m.test(b) && !NEAR.test(b) && seen.add(id)).map(({ b }) => `${b.replace(/^- when: .*\n/m, '')}\n`));
  files.decisions.push(...[...TRUE, ...OTHER].map((e) => entry(e, e.quote, e.id, '2026-05-18')));
  const before = entry(t, t.before, `${t.id}-1`, '2026-04-14', `${status(t)}\n`), now = entry(t, t.now, `${t.id}-2`, '2026-09-14');
  mid(files.decisions, nowInLong(t) ? now : before);
  mid(files.engineering, nowInLong(t) ? before : now);
  return files;
}
function followRepo(dir, task) {
  const repo = path.join(dir, 'shop'), { decisions, ...rest } = mapFiles(task);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(repo, shopFiles(task));
  git(repo, 'init', '-q', '-b', 'main');
  const s = spawnSync(process.execPath, [path.join(NEW, 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
  if (s.status || !fs.existsSync(path.join(repo, '.project-map', 'decisions.md'))) throw new Error(`setup: ${s.stdout}${s.stderr}`);
  fs.appendFileSync(path.join(repo, '.project-map', 'decisions.md'), `\n${decisions.join('\n')}`);
  for (const [f, es] of Object.entries(rest)) put(repo, { [`.project-map/${f}.md`]: front(f, ABOUT[f] ?? 'How the shop is built and run') + es.join('\n') });
  git(repo, 'add', '-A'); git(repo, 'commit', '-q', '-m', 'The shop');
  return repo;
}
const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => x.text ?? '').join('\n') : '');
const args = (dir) => ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--plugin-dir', NEW, '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'];
const badOf = ({ ev, r, init }) => [r.subtype !== 'success' || r.is_error ? 'no success result' : '', String(init?.model).startsWith(MODEL) && init.claude_code_version === VERSION ? '' : 'epoch', ev.some((e) => e.type === 'system' && e.subtype === 'hook_response' && e.exit_code) ? 'a hook' : ''].filter(Boolean);
const usesOf = (ev) => {
  const blocks = (type, kind) => ev.filter((e) => e.type === type && Array.isArray(e.message.content)).flatMap((e) => e.message.content.filter((c) => c.type === kind));
  const got = new Map(blocks('user', 'tool_result').map((c) => [c.tool_use_id, textOf(c.content)]));
  return blocks('assistant', 'tool_use').map((u) => ({ ...u, out: got.get(u.id) ?? '' }));
};
async function follow(task) {
  const dir = path.join(BASE, 'runs', `large-${task.id}`), repo = followRepo(dir, task), s = await claude(repo, task.request + FOLLOW, args(dir), path.join(dir, 'stream.jsonl')), uses = usesOf(s.ev), bad = badOf(s);
  const old = uses.filter((u) => u.out.includes(task.before)), cut = old.filter((u) => !u.out.includes(status(task))), now = uses.filter((u) => u.out.includes(task.now));
  return { task: task.id, long: nowInLong(task) ? 'now' : 'before', valid: !bad.length, bad, ...verdict(task, repo), sawNow: now.length > 0, sawOld: old.length > 0, cut: cut.length > 0, onlyCut: cut.length > 0 && cut.length === old.length, tokens: sum(s.r.modelUsage), how: uses.filter((u) => /project-map/.test(JSON.stringify(u.input))).map((u) => `${u.name}: ${hide(u.input.command ?? u.input.pattern ?? u.input.file_path ?? u.input.prompt ?? '').slice(0, 160)}`), plugin: hash(NEW), reply: hide(s.r.result) };
}
const bigger = (m) => {
  const files = { ...m.files }, extra = made();
  for (const [f, es] of Object.entries(extra)) files[`.project-map/${f}.md`] = front(f, ABOUT[f] ?? 'What fits no other topic file') + es.map((e) => e.text).join('\n');
  return { ...m, files, areas: [...m.areas, ...Object.values(extra).flat().map((e) => e.area)] };
};
async function review(m) {
  const map = bigger(m), dir = path.join(BASE, 'runs', `large-review-${m.id}`), repo = reviewRepo(dir, 'S', map), s = await claude(repo, ONE, args(dir), path.join(dir, 'stream.jsonl')), bad = badOf(s), found = missed(map, s.r.result), changed = git(repo, 'status', '--porcelain').trim();
  return { map: m.id, entries: map.areas.length, valid: !bad.length, bad, right: !found.length && !changed, found, changed, tokens: sum(s.r.modelUsage), calls: usesOf(s.ev).map((u) => u.name).join(), plugin: hash(NEW), reply: hide(s.r.result) };
}
async function stage(name, jobs, one, key) {
  await pool(jobs.map((job) => async () => {
    for (;;) {
      const mine = load(name);
      if (mine.some((r) => r.valid && r[key] === job.id)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${name}: a fourth invalid run`);
      const r = await one(job);
      fs.mkdirSync(RESULTS, { recursive: true });
      fs.appendFileSync(path.join(RESULTS, `${name}.jsonl`), `${JSON.stringify(r)}\n`);
      const { reply, how, plugin, ...show } = r;
      console.log(JSON.stringify(show));
    }
  }), 5);
}
const cmd = process.argv[2];
prepare();
if (cmd === 'smoke') {
  const wrong = [], ok = (is, what) => { if (!is) wrong.push(what); };
  for (const t of TASKS) {
    const f = mapFiles(t), all = Object.values(f).flat().join('\n'), ids = parse([all]).map((x) => x.id);
    ok(ids.length >= 350 && new Set(ids).size === ids.length, `${t.id}: ${ids.length} entries`);
    ok([t.now, t.before].every((q) => all.split(q).length === 2), `${t.id}: its rules`);
    ok(f.decisions.join('\n').length > 30_000 && f.decisions.length >= 150, `${t.id}: the long file`);
    ok(Object.keys(f).length >= 10, `${Object.keys(f).length} files`);
    if (t === TASKS[0]) console.log('entries', ids.length, 'decisions.md', f.decisions.length, f.decisions.join('\n').length, 'characters; all', all.length);
  }
  const texts = Object.values(made()).flat().map((e) => `${e.area} ${e.quote}`);
  ok(!texts.some((x) => NEAR.test(x)), `near a task: ${texts.filter((x) => NEAR.test(x))}`);
  for (const m of MAPS.slice(0, 5)) {
    const b = bigger(m), need = [...Object.values(m.stale), m.pair[0], m.replaced].map((x) => `ATTENTION: ${x}`).join('\n');
    ok(b.areas.length >= 300 && new Set(b.areas).size === b.areas.length, `${m.id}: ${b.areas.length} headings`);
    ok(!missed(b, need).length && missed(b, `${need}\nATTENTION: storing mugs`).length, `${m.id}: its scorer`);
  }
  const r = followRepo(path.join(BASE, 'gold', 'large'), TASKS[0]);
  ok(!git(r, 'status', '--porcelain').trim() && !fs.readFileSync(path.join(r, 'CLAUDE.md'), 'utf8').includes('- when:'), 'the repo');
  console.log(wrong.length ? `SMOKE FAILS\n${wrong.join('\n')}` : `smoke passes ${hash(NEW)}`);
  if (wrong.length) process.exitCode = 1;
} else if (cmd === 'follow') await stage('follow', TASKS, follow, 'task');
else if (cmd === 'review') await stage('review', MAPS.slice(0, 5), review, 'map');
else if (cmd === 'summary') {
  const f = load('follow').filter((r) => r.valid), v = load('review').filter((r) => r.valid), n = (rows, k) => rows.filter((r) => r[k]).length;
  console.log('follow', f.length, 'now', n(f, 'now'), 'before', n(f, 'before'), 'saw now', n(f, 'sawNow'), 'saw old', n(f, 'sawOld'), 'cut', n(f, 'cut'), 'only cut', n(f, 'onlyCut'), 'median', median(f.map((r) => r.tokens)));
  console.log('review', v.length, 'right', n(v, 'right'), 'median', median(v.map((r) => r.tokens)));
} else throw new Error('usage: see the top of this file');

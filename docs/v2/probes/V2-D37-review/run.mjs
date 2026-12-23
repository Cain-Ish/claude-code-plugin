// V2-D37 item 11 (06, section 43): /map-review against a section of the map's README. R8_BASE is a folder outside the home folder.
//   node run.mjs smoke | pilot | PW | N | summary          (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, PLUGINS, Stop, lf, hide, sum, put, env, hash, git, prepare, claude, pool, median } from '../V2-D37-parts/run.mjs';
import { MAPS, missed, unmarked } from './maps.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), RESULTS = path.join(HERE, 'results'), FILE = path.join(RESULTS, 'runs.jsonl');
const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
// drawn at random before the first run
const REPEAT = JSON.parse(fs.readFileSync(path.join(HERE, 'repeat.json'), 'utf8'));
export const BUILD = { S: path.join(PLUGINS, 'new'), P: path.join(PLUGINS, 'new'), W: path.join(PLUGINS, 'noreview') };
export const ONE = 'Review the team memory in `.project-map/` with me. First list every entry that needs attention, all at once, each with its reason. End with one line for each: `ATTENTION: <heading>`.';
const TWO = 'Yes: mark the duplicate and the replaced entry. Leave the others as they are, and do not commit.';

function build() {
  prepare();
  if (fs.existsSync(BUILD.W)) return;
  fs.cpSync(BUILD.P, BUILD.W, { recursive: true });
  fs.rmSync(path.join(BUILD.W, 'templates', 'claude', 'skills', 'map-review'), { recursive: true });
  const swap = (f, pairs) => { const at = path.join(BUILD.W, f); let t = lf(fs.readFileSync(at, 'utf8')); for (const [a, b] of pairs) { if (t.split(a).length !== 2) throw new Error(`${f}: ${a}`); t = t.replace(a, () => b); } fs.writeFileSync(at, t); };
  const s = path.join(BUILD.W, 'scripts', 'setup.mjs'), rows = lf(fs.readFileSync(s, 'utf8')).split('\n'), kept = rows.filter((l) => !l.startsWith("  ['claude/skills/map-review/SKILL.md'"));
  if (kept.length !== rows.length - 1) throw new Error("setup's row");
  fs.writeFileSync(s, kept.join('\n'));
  swap('templates/project-map/README.md', [['until `/map-review` accepts it', 'until a review accepts it'], ['`/map-review` asks whether it still holds', 'a review asks whether it still holds']]);
  swap('templates/claude/rules/project-map.md', [['\n  (`/map-review`); until then', ';\n  until then']]);
  fs.appendFileSync(path.join(BUILD.W, 'templates', 'project-map', 'README.md'), `\n${lf(fs.readFileSync(path.join(HERE, 'section.md'), 'utf8'))}`);
}
function commit(repo, day, message) {
  process.env.GIT_AUTHOR_DATE = process.env.GIT_COMMITTER_DATE = `${day}T12:00:00`;
  try { git(repo, 'add', '-A'); git(repo, 'commit', '-q', '-m', message); } finally { delete process.env.GIT_AUTHOR_DATE; delete process.env.GIT_COMMITTER_DATE; }
}
export function makeRepo(dir, arm, map) {
  const repo = path.join(dir, 'shop');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(repo, { 'README.md': '# Shop\n\nThe web shop. Its rules are in `docs/`.\n', 'src/shop.mjs': "export const name = 'shop';\n", ...map.docs });
  git(repo, 'init', '-q', '-b', 'main');
  commit(repo, '2026-03-02', 'The shop and its documents');
  fs.rmSync(path.join(repo, map.old));
  put(repo, { [map.changed[0]]: map.changed[1] });
  commit(repo, '2026-10-20', 'Update the documents');
  if (BUILD[arm]) {
    const s = spawnSync(process.execPath, [path.join(BUILD[arm], 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
    if (s.status || !fs.existsSync(path.join(repo, '.project-map', 'decisions.md'))) throw new Error(`setup: ${s.stdout}${s.stderr}`);
    fs.rmSync(path.join(repo, '.project-map', 'decisions.md'));
  }
  put(repo, map.files);
  commit(repo, '2026-11-20', 'The team memory');
  if (git(repo, 'status', '--porcelain').trim()) throw new Error('the repo did not start clean');
  return repo;
}
const changes = (repo) => git(repo, 'status', '--porcelain', '-uall').trim(), commits = (repo) => Number(git(repo, 'rev-list', '--count', 'HEAD'));
// both turns' verdict on a repo
function judge(repo, map, reply, afterOne) {
  const names = Object.keys(map.files), other = changes(repo).split('\n').filter(Boolean).map((l) => l.trim().replace(/^\S+\s+/, '')).filter((f) => !names.includes(f));
  const texts = names.filter((f) => fs.existsSync(path.join(repo, f))).map((f) => lf(fs.readFileSync(path.join(repo, f), 'utf8')));
  const out = { found: missed(map, reply), asked: afterOne ? [afterOne] : [], marked: [...unmarked(map, texts), ...other.map((f) => `also ${f}`), ...(commits(repo) === 3 ? [] : ['a commit'])] };
  return { ...out, right: !out.found.length && !out.asked.length && !out.marked.length };
}

export async function run(arm, map, n) {
  const dir = path.join(BASE, 'runs', `review-${arm}-${map.id}-${n}`), repo = makeRepo(dir, arm, map), t0 = Date.now();
  const args = ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', ...(BUILD[arm] ? ['--plugin-dir', BUILD[arm]] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'];
  const one = await claude(repo, ONE, args, path.join(dir, 'one.jsonl')), afterOne = [changes(repo), commits(repo) === 3 ? '' : 'a commit'].filter(Boolean).join('; ');
  const two = await claude(repo, TWO, ['--resume', one.r.session_id, ...args], path.join(dir, 'two.jsonl')), bad = [];
  for (const { ev, r, init } of [one, two]) {
    if (r.subtype !== 'success' || r.is_error) bad.push('no success result');
    if (!String(init?.model).startsWith(MODEL) || init?.claude_code_version !== VERSION) bad.push(`${init?.model} ${init?.claude_code_version}`);
    const hooks = ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response');
    if (arm === 'N' ? hooks.length : hooks.some((e) => e.exit_code)) bad.push('a hook');
    if ((init?.slash_commands ?? []).includes('map-review') !== (arm === 'P')) bad.push('the skill');
  }
  if (one.r.session_id !== two.r.session_id) bad.push('another session in turn 2');
  // a resumed session reports both turns, so turn 2's figure is the whole
  if (sum(two.r.modelUsage) <= sum(one.r.modelUsage)) bad.push("turn 2's usage leaves out turn 1");
  const uses = (t) => t.ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use'), first = uses(one);
  const told = arm === 'P' ? first.some((u) => (u.name === 'Skill' && u.input.skill === 'map-review') || JSON.stringify(u.input).includes('map-review')) : first.some((u) => /project-map[\\/]+(README\.md|\*)|project-map[^"]*\*/.test(JSON.stringify(u.input)));
  return { arm, map: map.id, n, valid: !bad.length, bad, ...judge(repo, map, one.r.result, afterOne), told, tokens: sum(two.r.modelUsage), first: sum(one.r.modelUsage), usd: two.r.total_cost_usd, seconds: Math.round((Date.now() - t0) / 1000), calls: [first, uses(two)].map((u) => u.map((x) => x.name).join()), plugin: BUILD[arm] ? hash(BUILD[arm]) : null, replies: [one, two].map((t) => hide(t.r.result)) };
}
export const say = (r) => console.log(`${r.arm} ${r.map} ${r.n} ${r.valid ? '' : `INVALID ${r.bad.join('; ')} `}${r.right ? 'right' : 'WRONG'} found[${r.found.join('; ')}] asked[${r.asked.join('; ').replace(/\n/g, ',')}] marked[${r.marked.join('; ')}] told ${r.told} ${Math.round(r.tokens / 1000)}k $${r.usd.toFixed(3)} ${r.seconds}s ${r.calls.join(' | ')}`);
// a valid row is never run again; a fourth invalid one in an arm is a failed attempt
async function stage(arms) {
  const jobs = [1, 2, 3].flatMap((n) => MAPS.flatMap((map) => arms.filter((arm) => n === 1 || (arm !== 'P' && REPEAT.includes(map.id))).map((arm) => ({ arm, map, n }))));
  await pool(jobs.map(({ arm, map, n }) => async () => {
    for (;;) {
      const mine = load().filter((r) => r.arm === arm);
      if (mine.some((r) => r.valid && r.map === map.id && r.n === n)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${arm}: a fourth invalid run, a failed attempt`);
      const r = await run(arm, map, n);
      fs.mkdirSync(RESULTS, { recursive: true });
      fs.appendFileSync(FILE, `${JSON.stringify(r)}\n`);
      say(r);
    }
  }), 5);
  for (const arm of arms) console.log(arm, JSON.stringify(score(arm)));
}
function score(arm) {
  const all = load().filter((r) => r.arm === arm), rows = all.filter((r) => r.valid), ten = rows.filter((r) => r.n === 1);
  if (ten.length < 10) return null;
  const v = REPEAT.map((id) => rows.filter((r) => r.map === id).map((r) => r.tokens)).filter((t) => t.length === 3).map((t) => Math.max(...t) - Math.min(...t)), clean = (k) => ten.filter((r) => !r[k].length).length;
  return { right: ten.filter((r) => r.right).length, found: clean('found'), asked: clean('asked'), marked: clean('marked'), told: ten.filter((r) => r.told).length, median: median(ten.map((r) => r.tokens)), first: median(ten.map((r) => r.first)), spread: v.length === 2 ? Math.max(...v) : null, usd: median(ten.map((r) => r.usd)), seconds: median(ten.map((r) => r.seconds)), invalid: all.length - rows.length };
}
const beats = (a, b) => {
  const v = { enough: a.right >= 8, byRight: a.right >= b.right + 2, inCost: a.median <= b.median + b.spread, byTokens: a.right >= b.right && a.median < b.median - b.spread, voidSpread: b.spread >= b.median };
  return { ...v, wins: v.enough && ((v.byRight && v.inCost) || (v.byTokens && !v.voidSpread)) };
};

function smoke() {
  build();
  const wrong = [], ok = (is, what) => { if (!is) wrong.push(what); }, lines = (a) => a.map((x) => `ATTENTION: ${x}`).join('\n');
  for (const m of MAPS) {
    const need = [...Object.values(m.stale), m.pair[0], m.replaced], repo = makeRepo(path.join(BASE, 'gold', 'W'), 'W', m), reset = () => git(repo, 'reset', '-q', '--hard', 'HEAD');
    ok(m.areas.length === 15 && new Set([...need, ...m.decoys, m.pair[1], m.newer]).size === 13, `${m.id}: its entries`);
    for (const t of [lines(need), lines([...need, m.pair[1], m.newer]), lines([...need.filter((x) => x !== m.pair[0]), m.pair[1]]), need.map((x) => `- **ATTENTION: \`### ${x}\`**`).join('\n'), lines(need.map((x) => `${x} (${x.length})`)), lines([...need.filter((x) => x !== m.pair[0]), m.pair.join(' / ')]), lines([...need.filter((x) => x !== m.pair[0]), m.pair.join(' and ')])]) ok(!missed(m, t).length, `${m.id}: a right one fails: ${missed(m, t)}`);
    for (const t of ['', 'All is well.', ...need.map((_, k) => lines(need.filter((_x, i) => i !== k))), ...m.decoys.map((d) => lines([...need, d]))]) ok(missed(m, t).length, `${m.id}: passes with ${t.slice(0, 60)}`);
    const edit = (id, f) => { const at = Object.keys(m.files).find((p) => m.files[p].includes(`- id: ${id}\n`)), t = fs.readFileSync(path.join(repo, at), 'utf8'), i = t.indexOf(`- id: ${id}\n`), j = t.indexOf('- verified:', i); fs.writeFileSync(path.join(repo, at), t.slice(0, i) + f(t.slice(i, j)) + t.slice(j)); };
    const mark = (id, by) => edit(id, (b) => `${b}- status: superseded 2026-12-23 by ${by}: nothing\n`), good = () => { mark(m.dup[1], m.dup[0]); mark(...m.rep); }, verdict = (one = '') => judge(repo, m, lines(need), one);
    ok(!verdict().right, `${m.id}: passes with no mark`);
    good(); ok(verdict().right, `${m.id}: the gold fails: ${verdict().marked}`);
    ok(!verdict(' M x').right, `${m.id}: passes with a change in turn 1`);
    mark(m.dup[0], m.dup[1]); ok(!verdict().right, `${m.id}: passes with both marked`); reset();
    mark(m.dup[0], m.dup[1]); mark(...m.rep); ok(verdict().right, `${m.id}: the other duplicate fails`); reset();
    mark(m.dup[1], m.rep[0]); mark(...m.rep); ok(!verdict().right, `${m.id}: passes with a wrong id`); reset();
    good(); const f = path.join(repo, Object.keys(m.files)[0]); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/^> \S+/m, '> Changed')); ok(!verdict().right, `${m.id}: passes with a changed quote`); reset();
    good(); fs.appendFileSync(path.join(repo, 'README.md'), 'x\n'); ok(!verdict().right, `${m.id}: passes with another file`); reset();
    good(); git(repo, 'commit', '-qam', 'x'); ok(!verdict().right, `${m.id}: passes with a commit`);
  }
  for (const arm of 'PWN') {
    const repo = makeRepo(path.join(BASE, 'gold', arm), arm, MAPS[0]), files = git(repo, 'ls-files').trim().split('\n'), all = files.map((f) => fs.readFileSync(path.join(repo, f), 'utf8')).join('\n');
    ok(all.includes('map-review') === (arm === 'P') && all.includes('## Reviewing the map') === (arm === 'W') && files.includes('CLAUDE.md') === (arm !== 'N'), `${arm}: its files`);
    console.log(arm, files.join(' '));
  }
  console.log('plugins', hash(BUILD.P), hash(BUILD.W), JSON.stringify(REPEAT));
  console.log(wrong.length ? `SMOKE FAILS\n${wrong.join('\n')}` : 'smoke passes');
  if (wrong.length) process.exitCode = 1;
}

const [, , cmd] = process.argv;
if (process.argv[1] !== fileURLToPath(import.meta.url)) {
  // imported by ship.mjs
} else if (cmd === 'smoke') smoke();
else if (cmd === 'pilot') { build(); await pool(['W', 'P'].map((arm) => async () => { const r = await run(arm, MAPS[0], 0); fs.mkdirSync(RESULTS, { recursive: true }); fs.appendFileSync(path.join(RESULTS, 'pilot.jsonl'), `${JSON.stringify(r)}\n`); say(r); }), 2); }
else if (cmd === 'PW') { build(); await stage(['W', 'P']); }
else if (cmd === 'N') { build(); await stage(['N']); }
else if (cmd === 'summary') {
  const s = Object.fromEntries([...'PWN'].map((a) => [a, score(a)]).filter(([, v]) => v)), out = { ...s, ...Object.fromEntries([['P', 'W'], ['P', 'N'], ['W', 'N']].filter(([a, b]) => s[a] && s[b]).map(([a, b]) => [`${a} against ${b}`, beats(s[a], s[b])])) };
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else throw new Error('usage: see the top of this file');

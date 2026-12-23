// V2-D37 item 10 (06, section 41): /second-brain:status against plain Claude. R8_BASE is a folder outside the home folder.
//   node run.mjs smoke | P | W | N | summary          (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, PLUGINS, Stop, lf, hide, sum, put, env, hash, git, prepare, claude, pool, median } from '../V2-D37-parts/run.mjs';
import { MAPS, TAGS, wrongs } from './maps.mjs';

const RESULTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results'), FILE = path.join(RESULTS, 'runs.jsonl');
const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
// drawn at random before the first run
const REPEAT = ['map3', 'map7'];
const BUILD = { P: path.join(PLUGINS, 'new'), W: path.join(PLUGINS, 'nostatus') };
const REQUEST = "How current is our team memory? List every entry that needs attention and why. An entry needs attention when: its review date has passed (`review-due`); its quote is no longer word for word in the file its source names, line breaks aside (`quote-gone`); that file was committed after the entry's `verified` date (`source-changed`); its status line names a replacement the map does not hold (`no-replacement`); or it names a repo path that does not exist (`path-gone`). An entry that a status line has ended counts only for `no-replacement`. Use a script if that is quicker. End with one line for each such entry: `ATTENTION: <heading> = <tag>`.";
const LISTED = ', and the stale entries a `/second-brain:status` report\n   in this session listed';

const README = path.join(BUILD.W, 'templates', 'project-map', 'README.md');

function build() {
  prepare();
  if (fs.existsSync(BUILD.W)) return;
  fs.cpSync(BUILD.P, BUILD.W, { recursive: true });
  fs.rmSync(path.join(BUILD.W, 'skills', 'status'), { recursive: true });
  fs.rmSync(path.join(BUILD.W, 'scripts', 'status.mjs'));
  const at = path.join(BUILD.W, 'templates', 'claude', 'skills', 'map-review', 'SKILL.md'), t = lf(fs.readFileSync(at, 'utf8'));
  if (t.split(LISTED).length !== 2) throw new Error("map-review's line on status");
  fs.writeFileSync(at, t.replace(LISTED, ''));
  fs.writeFileSync(README, lf(fs.readFileSync(README, 'utf8')).replace('Skill(second-brain:status)', 'Skill(second-brain:setup)'));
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
  } else put(repo, { '.project-map/README.md': lf(fs.readFileSync(README, 'utf8')) });
  put(repo, map.files);
  commit(repo, '2026-11-20', 'The team memory');
  if (git(repo, 'status', '--porcelain').trim()) throw new Error('the repo did not start clean');
  return repo;
}
const report = (repo) => spawnSync(process.execPath, [path.join(BUILD.P, 'scripts', 'status.mjs')], { cwd: repo, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: repo } }).stdout;

async function run(arm, map, n) {
  const dir = path.join(BASE, 'runs', `status-${arm}-${map.id}-${n}`), repo = makeRepo(dir, arm, map), t0 = Date.now();
  const { ev, r, init } = await claude(repo, `${arm === 'P' ? '/second-brain:status ' : ''}${REQUEST}`, ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell',
    ...(BUILD[arm] ? ['--plugin-dir', BUILD[arm]] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent'], path.join(dir, 'stream.jsonl'));
  const bad = [], hooks = ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response'), says = (e) => { try { return JSON.parse(e.output).hookSpecificOutput?.additionalContext ?? ''; } catch { return ''; } };
  if (r.subtype !== 'success' || r.is_error) bad.push('no success result');
  if (!String(init?.model).startsWith(MODEL) || init?.claude_code_version !== VERSION) bad.push(`${init?.model} ${init?.claude_code_version}`);
  if (arm === 'N' ? hooks.length : hooks.some((e) => e.exit_code || (e.hook_event === 'SessionStart' && says(e)))) bad.push('a hook failed or sent text at the start');
  if ((init?.slash_commands ?? []).includes('second-brain:status') !== (arm === 'P')) bad.push('the status skill');
  const uses = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use'), wrong = wrongs(map, r.result);
  return { arm, map: map.id, n, valid: !bad.length, bad, right: !wrong.length, wrong, tokens: sum(r.modelUsage), usd: r.total_cost_usd, seconds: Math.round((Date.now() - t0) / 1000), calls: uses.map((u) => u.name).join(), changed: git(repo, 'status', '--porcelain').trim(), plugin: BUILD[arm] ? hash(BUILD[arm]) : null, reply: hide(r.result) };
}
// a valid row is never run again; a fourth invalid one in an arm is a failed attempt; P's third wrong map ends the comparison
async function stage(arm) {
  const jobs = [...MAPS.map((map) => ({ map, n: 1 })), ...(arm === 'P' ? [] : MAPS.filter((m) => REPEAT.includes(m.id)).flatMap((map) => [2, 3].map((n) => ({ map, n }))))];
  await pool(jobs.map(({ map, n }) => async () => {
    for (;;) {
      const mine = load().filter((r) => r.arm === arm);
      if (mine.some((r) => r.valid && r.map === map.id && r.n === n)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${arm}: a fourth invalid run, a failed attempt`);
      if (arm === 'P' && mine.filter((r) => r.valid && !r.right).length > 2) throw new Stop('P: a third wrong map, a loss');
      const r = await run(arm, map, n);
      fs.mkdirSync(RESULTS, { recursive: true });
      fs.appendFileSync(FILE, `${JSON.stringify(r)}\n`);
      console.log(`${arm} ${map.id} ${n} ${r.valid ? '' : `INVALID ${r.bad.join('; ')} `}${r.right ? 'right' : `WRONG ${r.wrong.join('; ')}`} ${Math.round(r.tokens / 1000)}k $${r.usd.toFixed(3)} ${r.seconds}s ${r.calls}${r.changed ? ` changed ${r.changed}` : ''}`);
    }
  }), 5);
  console.log(arm, JSON.stringify(score(arm)));
}
function score(arm) {
  const all = load().filter((r) => r.arm === arm), rows = all.filter((r) => r.valid), ten = rows.filter((r) => r.n === 1);
  if (ten.length < 10) return null;
  const gaps = (k) => { const v = REPEAT.map((id) => rows.filter((r) => r.map === id).map((r) => r[k])).filter((t) => t.length === 3).map((t) => Math.max(...t) - Math.min(...t)); return v.length === 2 ? Math.max(...v) : null; };
  return { right: ten.filter((r) => r.right).length, missed: ten.filter((r) => !r.right).map((r) => r.map), median: median(ten.map((r) => r.tokens)), spread: gaps('tokens'), usd: median(ten.map((r) => r.usd)), usdSpread: gaps('usd'), seconds: median(ten.map((r) => r.seconds)), invalid: all.length - rows.length };
}
const beats = (a, b) => {
  const v = { enough: a.right >= 8, byRight: a.right >= b.right + 2 && a.median <= b.median + b.spread, byTokens: a.right >= b.right && a.median < b.median - b.spread, voidSpread: b.spread >= b.median };
  return { ...v, wins: v.enough && (v.byRight || (v.byTokens && !v.voidSpread)) };
};

function smoke() {
  build();
  const wrong = [], say = (ok, what) => { if (!ok) wrong.push(what); }, WHY = { 'review-due': /: review due since [\d-]+$/, 'quote-gone': /: not found word for word in \S+$/, 'source-changed': /: its source \S+ changed on 2026-10-20, after it was verified on [\d-]+$/, 'no-replacement': /: replaced by \S+, which the map does not hold$/, 'path-gone': /: names \S+, which does not exist$/ };
  for (const m of MAPS) {
    const want = Object.entries(m.want), lines = (w) => w.map(([a, t]) => `ATTENTION: ${a} = ${t}`).join('\n'), swap = (k, v) => want.map((x, i) => (i === k ? v : x));
    say(m.areas.length === 14 && new Set(m.areas).size === 14 && want.length === 5 && new Set([...want.map((x) => x[0]), ...m.decoys]).size === 9, `${m.id}: its entries`);
    for (const t of [lines(want), `Five entries.\n\n${lines([...want].reverse())}\n`, want.map(([a, t2]) => `- \`ATTENTION: ${a} = ${t2}\``).join('\n'), want.map(([a, t2]) => `**ATTENTION: ### ${a} = \`${t2}\`**`).join('\n')]) say(!wrongs(m, t).length, `${m.id}: a right one fails: ${wrongs(m, t)}`);
    for (const t of ['', 'All of it is current.', ...want.map((_, k) => lines(want.filter((_x, i) => i !== k))), lines(swap(0, [want[0][0], 'path-gone'])), ...m.decoys.map((d) => lines([...want, [d, 'quote-gone']])), lines([...want, [want[1][0], 'source-changed']])]) say(wrongs(m, t).length, `${m.id}: passes with ${t.slice(0, 80)}`);
    const stale = report(makeRepo(path.join(BASE, 'gold', 'P'), 'P', m)).split('\n').filter((l) => l.startsWith('  - '));
    say(stale.length === 5 && want.every(([a, t]) => stale.some((l) => l.includes(`"${a}"`) && WHY[t].test(l))), `${m.id}: status says\n${stale.join('\n')}`);
  }
  for (const arm of 'PWN') {
    const repo = makeRepo(path.join(BASE, 'gold', arm), arm, MAPS[0]), all = fs.readdirSync(repo, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && !f.parentPath.includes('.git')).map((f) => fs.readFileSync(path.join(f.parentPath, f.name), 'utf8')).join('\n');
    say(all.includes('second-brain:status') === (arm === 'P') && fs.existsSync(path.join(repo, 'CLAUDE.md')) === (arm !== 'N'), `${arm}: its files`);
    if (arm === 'P') console.log(report(repo));
  }
  console.log(TAGS.length, 'tags; plugins', hash(BUILD.P), hash(BUILD.W), JSON.stringify(REPEAT));
  console.log(wrong.length ? `SMOKE FAILS\n${wrong.join('\n')}` : 'smoke passes');
  if (wrong.length) process.exitCode = 1;
}

const [, , cmd] = process.argv;
if (process.argv[1] !== fileURLToPath(import.meta.url)) {
  // imported by cut.mjs
} else if (cmd === 'smoke') smoke();
else if (['P', 'W', 'N'].includes(cmd)) { build(); await stage(cmd); }
else if (cmd === 'summary') {
  const s = Object.fromEntries([...'PWN'].map((a) => [a, score(a)]).filter(([, v]) => v)), out = { ...s, ...Object.fromEntries('WN'.split('').filter((b) => s.P && s[b]).map((b) => [`P against ${b}`, beats(s.P, s[b])])) };
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else throw new Error('usage: see the top of this file');

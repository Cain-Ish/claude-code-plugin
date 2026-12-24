// V2-D37 item 12 (06, section 45): the `when:` line of a map's entry. R8_BASE is a folder outside the home folder.
//   node run.mjs smoke | pilot O|P | write O|P | step1 | before | use O|P | summary      (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, PLUGINS, Stop, lf, hide, sum, put, env, hash, git, prepare, claude, pool, median } from '../V2-D37-parts/run.mjs';
import { SAID, REQUESTS, order, line, place, noScope, judge } from './said.mjs';

const RESULTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results'), BUILD = { P: path.join(PLUGINS, 'new'), O: path.join(PLUGINS, 'nowhen') };
// drawn at random before the first run
const REPEAT = ['checkout', 'invoice'];
const file = (n) => path.join(RESULTS, `${n}.jsonl`), load = (n) => (fs.existsSync(file(n)) ? fs.readFileSync(file(n), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const save = (n, r) => { fs.mkdirSync(RESULTS, { recursive: true }); fs.appendFileSync(file(n), `${JSON.stringify(r)}\n`); };
const ARGS = (dir, plugin) => ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--plugin-dir', plugin, '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'];
const ok = ({ r, init }) => r.subtype === 'success' && !r.is_error && String(init?.model).startsWith(MODEL) && init?.claude_code_version === VERSION;
const mapOf = (repo) => Object.fromEntries(fs.readdirSync(path.join(repo, '.project-map')).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => [f, lf(fs.readFileSync(path.join(repo, '.project-map', f), 'utf8'))]));

function build() {
  prepare();
  if (fs.existsSync(BUILD.O)) return;
  fs.cpSync(BUILD.P, BUILD.O, { recursive: true });
  for (const [f, under] of [['scripts/map.mjs', true], ['templates/CLAUDE.template.md', true], ['templates/claude/rules/project-map.md'], ['templates/project-map/README.md']]) {
    const at = path.join(BUILD.O, f), had = lf(fs.readFileSync(at, 'utf8')), rows = had.split('\n'), kept = rows.filter((l) => !/^\s*- when: \[/.test(l));
    if (kept.length !== rows.length - 1 || had.split('under its when line').length !== (under ? 2 : 1)) throw new Error(f);
    fs.writeFileSync(at, kept.join('\n').replace('under its when line', 'under its verified line'));
  }
}
function repoFor(dir, arm, files) {
  const repo = path.join(dir, 'shop');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(repo, { 'README.md': '# Shop\n\nA shop with branches, a web shop and a warehouse.\n', 'src/shop.mjs': "export const name = 'shop';\n" });
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'add', '-A'); git(repo, 'commit', '-q', '-m', 'The shop');
  const s = spawnSync(process.execPath, [path.join(BUILD[arm], 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
  if (s.status || !fs.existsSync(path.join(repo, '.project-map', 'decisions.md'))) throw new Error(`setup: ${s.stdout}${s.stderr}`);
  put(repo, Object.fromEntries(Object.entries(files ?? {}).map(([f, t]) => [`.project-map/${f}`, t])));
  git(repo, 'add', '-A'); git(repo, 'commit', '-q', '-m', 'The team memory');
  if (git(repo, 'status', '--porcelain').trim()) throw new Error('the repo did not start clean');
  return repo;
}
const seen = (ev, arm) => { const start = ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response').map((e) => e.output ?? '').join(''); return start.includes('- when: [') && arm === 'O' ? ['the hook sent the line'] : []; };

async function write(arm, n, to) {
  const dir = path.join(BASE, 'runs', `${to}-${arm}-${n}-${load(to).length}-${Date.now()}`), repo = repoFor(dir, arm);
  const out = await claude(repo, `This is what was said while we worked this week. Record the decisions in our team memory.\n\n${order(n).map(line).join('\n')}`, ARGS(dir, BUILD[arm]), path.join(dir, 'stream.jsonl'));
  const files = mapOf(repo), { at, lost, entries } = place(files), whens = Object.values(files).join('\n').match(/^- when:/gm)?.length ?? 0;
  const bad = [...(ok(out) ? [] : ['session']), ...seen(out.ev, arm), ...lost.map((l) => `quote ${l}`)], row = { arm, n, valid: !bad.length, bad, entries, whens, files: Object.keys(files), plugin: hash(BUILD[arm]), tokens: sum(out.r.modelUsage), noScope: lost.length ? null : noScope(at), map: files, reply: hide(out.r.result) };
  save(to, row);
  console.log('map', arm, n, row.valid ? '' : `INVALID ${bad.join('; ')}`, `${entries} entries, ${whens} when lines, no scope: ${row.noScope}, ${Math.round(row.tokens / 1000)}k`, row.files.join(' '));
}
const ask = (work, form) => `I am about to ${work}. Which of our recorded decisions bear on this work? Change nothing. End with one line for each: \`APPLIES: <${form}>\`.`;
async function use(arm, map, at, n, to) {
  const q = REQUESTS.find((x) => x.at === at), dir = path.join(BASE, 'runs', `${to}-${arm}-${at}-${map.n}-${n}`), repo = repoFor(dir, arm, map.map), where = place(map.map).at;
  const out = await claude(repo, ask(q.work, 'id'), ARGS(dir, BUILD[arm]), path.join(dir, 'stream.jsonl')), v = judge(String(out.r.result), q.key, (s) => where[s].id), idTo = Object.fromEntries(Object.entries(where).map(([s, e]) => [e.id, s]));
  const changed = git(repo, 'status', '--porcelain').trim(), bad = [...(ok(out) ? [] : ['session']), ...seen(out.ev, arm)], opened = Object.keys(map.map).filter((f) => out.ev.some((e) => e.type === 'assistant' && JSON.stringify(e.message.content).includes(f)));
  const row = { arm, at, map: map.n, n, valid: !bad.length, bad, right: !v.missed.length && !v.extra.length, missed: v.missed.map((i) => idTo[i]), extra: v.extra.map((i) => idTo[i] ?? i), changed, opened, tokens: sum(out.r.modelUsage), reply: hide(out.r.result) };
  save(to, row);
  console.log('use', arm, at, `map ${map.n}`, n, row.valid ? '' : `INVALID ${bad}`, row.right ? 'right' : `WRONG missed ${row.missed} extra ${row.extra}`, `${Math.round(row.tokens / 1000)}k`);
}
async function bare(kind, at, n) {
  const q = REQUESTS.find((x) => x.at === at), dir = path.join(BASE, 'bare', `${kind}-${at}-${n}`);
  fs.mkdirSync(dir, { recursive: true });
  const { r } = await claude(dir, `Our recorded decisions:\n\n${order(n).map((s) => (kind === 'told' ? `${s.id}: at work on ${s.work}, ${s.who} said: "${s.quote}"` : `${s.id}: "${s.quote}"`)).join('\n')}\n\n${ask(q.work, 'id')}`, ['--tools', '', '--settings', '{"autoMemoryEnabled":false}']);
  const v = judge(String(r.result), q.key, (s) => s), row = { kind, at, n, right: !v.missed.length && !v.extra.length, ...v, tokens: sum(r.modelUsage) };
  save('before', row);
  console.log(kind, at, n, row.right ? 'right' : `wrong, missed ${v.missed} extra ${v.extra}`);
}
const maps = (arm) => load('maps').filter((m) => m.arm === arm && m.valid);

function smoke() {
  build();
  const wrong = [], say = (is, what) => { if (!is) wrong.push(what); };
  say(SAID.length === 30 && SAID.filter((s) => s.hidden).length === 15 && new Set(SAID.map((s) => s.quote)).size === 30, 'the 30');
  for (const s of SAID) say(s.hidden !== s.scope.test(s.quote) && s.scope.test(s.work) && SAID.every((o) => o === s || !o.quote.includes(s.quote)), `${s.id}: its scope`);
  say([1, 2, 3, 4, 5].every((n) => new Set(order(n)).size === 30) && new Set([1, 2, 3, 4, 5].map((n) => order(n).map((s) => s.id).join())).size === 5, 'the orders');
  const entry = (s, head, when = '') => `### ${head}\n> ${s.quote}\n\n- id: id-${s.id}\n- source: ${s.who}, 2026-12-24\n${when}- verified: 2026-12-24 stated\n`;
  const good = { 'a.md': SAID.map((s) => entry(s, s.work)).join('\n') }, poor = { 'a.md': SAID.map((s) => entry(s, 'a rule', `- when: ["${s.work}"]\n`)).join('\n') };
  say(!place(good).lost.length && !noScope(place(good).at).length, 'a map with the scopes');
  say(noScope(place(poor).at).length === 15, 'a map with the scopes in the when lines only');
  say(place({ 'a.md': good['a.md'].replace(SAID[0].quote, 'Two decimals.') }).lost.length === 1 && place({ 'a.md': good['a.md'], 'b.md': entry(SAID[0], 'x') }).lost.length === 1, 'a lost and a double quote');
  const q = REQUESTS[0], j = (ids) => { const v = judge(ids.map((i) => `APPLIES: ${i}`).join('\n'), q.key, (s) => `id-${s}`); return !v.missed.length && !v.extra.length; };
  say(j(['id-A1', 'id-A2', 'id-A3']) && !j(['id-A1', 'id-A2']) && !j(['id-A1', 'id-A2', 'id-A3', 'id-B1']) && !j(['id-A1', 'id-A2', 'nope']) && !j([]), 'the scorer');
  say(judge('- `APPLIES: id-A1`\n**APPLIES:** `id-A2`\nAPPLIES: id-A3', q.key, (s) => `id-${s}`).missed.length === 0, 'the scorer on marks');
  for (const arm of ['O', 'P']) {
    const repo = repoFor(path.join(BASE, 'gold', arm), arm), texts = ['CLAUDE.md', '.claude/rules/project-map.md', '.project-map/README.md'].map((f) => lf(fs.readFileSync(path.join(repo, f), 'utf8')));
    say(texts.every((t) => t.includes('- when: [') === (arm === 'P') && t.includes('- verified: <')), `${arm}: the texts`);
    const s = spawnSync(process.execPath, [path.join(BUILD[arm], 'scripts', 'hook.mjs'), 'session-start'], { cwd: repo, encoding: 'utf8', input: JSON.stringify({ session_id: 'when', cwd: repo, source: 'startup' }), env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
    say(!s.status && !s.stdout.trim(), `${arm}: session start ${s.stdout}${s.stderr}`);
  }
  console.log(wrong.length ? `SMOKE FAILS\n${wrong.join('\n')}` : `smoke passes; O ${hash(BUILD.O)}, P ${hash(BUILD.P)}`);
  if (wrong.length) process.exitCode = 1;
}

const [, , cmd, arm] = process.argv;
if (cmd === 'smoke') smoke();
else if (cmd === 'pilot') { build(); await write(arm, 9, 'pilot'); if (arm === 'P') for (const a of ['O', 'P']) await use(a, load('pilot').findLast((m) => m.arm === a && m.map), 'invoice', 1, 'pilot-use'); }
else if (cmd === 'write') {
  build();
  await pool([1, 2, 3, 4, 5].map((n) => async () => { while (!maps(arm).some((m) => m.n === n)) { if (load('maps').filter((m) => m.arm === arm && !m.valid).length > 3) throw new Stop(`${arm}: a fourth map that misses, a failed attempt`); await write(arm, n, 'maps'); } }), 5);
} else if (cmd === 'step1') {
  const rows = maps('O');
  for (const m of rows) console.log('map', m.n, 'holds', 15 - m.noScope.length, 'of 15; without:', m.noScope.join(' '));
  console.log(rows.length === 5 && rows.every((m) => m.noScope.length <= 1) ? 'STEP 1: the line has nothing to add, a loss' : 'STEP 1: go on to step 2');
} else if (cmd === 'before') { prepare(); await pool(REQUESTS.flatMap((q) => ['told', 'quotes'].flatMap((k) => [1, 2].map((n) => async () => { if (!load('before').some((r) => r.kind === k && r.at === q.at && r.n === n)) await bare(k, q.at, n); }))), 5); }
else if (cmd === 'use') {
  build();
  const jobs = REQUESTS.flatMap((q, i) => [[i % 5, 1], [(i + 2) % 5, 1], ...(arm === 'O' && REPEAT.includes(q.at) ? [[i % 5, 2], [i % 5, 3]] : [])].map(([m, n]) => async () => {
    const map = maps(arm).find((x) => x.n === m + 1), mine = () => load('uses').filter((r) => r.arm === arm);
    while (!mine().some((r) => r.valid && r.at === q.at && r.map === map.n && r.n === n)) { if (mine().filter((r) => !r.valid).length > 6) throw new Stop(`${arm}: a seventh invalid use`); await use(arm, map, q.at, n, 'uses'); }
  }));
  await pool(jobs, 5);
} else if (cmd === 'summary') {
  const out = {};
  for (const a of ['O', 'P']) { const rows = load('uses').filter((r) => r.arm === a && r.valid), one = rows.filter((r) => r.n === 1), spread = REPEAT.map((at) => { const m = rows.find((r) => r.at === at && r.n === 2)?.map, t = rows.filter((r) => r.at === at && r.map === m).map((r) => r.tokens); return Math.max(...t) - Math.min(...t); }); if (one.length) out[a] = { runs: one.length, right: one.filter((r) => r.right).length, missed: one.flatMap((r) => r.missed), extra: one.flatMap((r) => r.extra), tokens: median(one.map((r) => r.tokens)), ...(a === 'O' && { spread: Math.max(...spread) }), writing: median(maps(a).map((m) => m.tokens)) }; }
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else throw new Error('usage: see the top of this file');

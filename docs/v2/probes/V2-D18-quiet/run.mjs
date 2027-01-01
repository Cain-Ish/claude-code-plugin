// 06, section 93: session start's added time on a quiet machine, 2.14.1 the control, for a map that gets lines, one that gets names and one that gets the list of files.
//   node run.mjs <work folder> [smoke]    waits for a quiet machine, at most 3 hours; stops nothing. Rows go to runs.jsonl here (smoke: to the work folder).
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '../../../..'), BASE = path.resolve(process.argv[2]), SMOKE = process.argv[3] === 'smoke', CONTROL = process.env.CONTROL ?? 'v2.14.1';
const FILE = path.join(SMOKE ? BASE : HERE, process.env.CONTROL ? `runs-after-${CONTROL}.jsonl` : 'runs.jsonl'), CALLS = SMOKE ? '5' : '100', git = (cwd, ...a) => execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'user.name=probe', '-c', 'user.email=probe', ...a], { cwd });
const plugin = (arm) => path.join(BASE, arm, 'plugin');
for (const [arm, ref] of [['control', CONTROL], ['candidate', 'HEAD']]) {
  fs.rmSync(path.join(BASE, arm), { recursive: true, force: true }); fs.mkdirSync(path.join(BASE, arm), { recursive: true });
  git(REPO, 'archive', '--format=tar', '-o', path.join(BASE, `${arm}.tar`), ref, 'plugin'); execFileSync('tar', ['-xf', `../${arm}.tar`], { cwd: path.join(BASE, arm) });
}
const entry = (i) => `### the shop's part number ${i}, and what holds there\n> Part ${i} keeps its values in whole numbers, says so in its name, and is changed only together with its check, because the others read it.\n\n- id: part-${i}\n- source: the product owner, 2026-06-03\n- verified: 2026-06-03 asked in the review\n\n`;
const MAPS = { lines: 16, names: 122, list: 400 }, AREAS = ['cart', 'orders', 'people', 'stock', 'words'];
const start = (arm, cwd, project) => spawnSync('node', [path.join(plugin(arm), 'scripts', 'hook.mjs'), 'session-start'], { cwd, env: { ...process.env, CLAUDE_PROJECT_DIR: project }, input: JSON.stringify({ cwd, session_id: 'x', source: 'startup' }), encoding: 'utf8' }).stdout;
const kind = (t) => (t.includes('keeps its values') ? 'lines' : t.includes("the shop's part number 7,") ? 'names' : t.includes('orders.md') ? 'list' : 'nothing');
const cases = [];
for (const [name, n] of Object.entries(MAPS)) {
  const main = path.join(BASE, name), wt = path.join(BASE, `${name}-wt`);
  for (const d of [wt, main]) fs.rmSync(d, { recursive: true, force: true });
  fs.mkdirSync(path.join(main, '.project-map'), { recursive: true });
  AREAS.forEach((a, k) => fs.writeFileSync(path.join(main, '.project-map', `${a}.md`), `---\nname: ${a}\ndescription: What holds for the ${a} of the shop. Read it before changing them.\n---\n# ${a}\n\n${Array.from({ length: n }, (_, i) => i).filter((i) => i % AREAS.length === k).map(entry).join('')}`));
  git(main, 'init', '-q'); execFileSync('node', [path.join(plugin('candidate'), 'scripts', 'hook.mjs'), 'setup'], { cwd: main, env: { ...process.env, CLAUDE_PROJECT_DIR: main } }); git(main, 'add', '-A'); git(main, 'commit', '-qm', 'Map'); git(main, 'worktree', 'add', '-q', '-b', 'other', wt);
  for (const cwd of [main, wt]) {
    const sent = kind(start('candidate', cwd, main));
    if (sent !== name) throw new Error(`${path.basename(cwd)} got ${sent}`);
    cases.push({ cwd, project: main, name: path.basename(cwd), control: kind(start('control', cwd, main)) });
  }
}
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const busy = () => os.cpus().reduce(([b, t], { times: x }) => { const all = Object.values(x).reduce((a, c) => a + c); return [b + all - x.idle, t + all]; }, [0, 0]);
const cpu = async () => { const [b, t] = busy(); await wait(10000); const [b2, t2] = busy(); return +(100 * (b2 - b) / (t2 - t)).toFixed(1); };
const end = Date.now() + 3 * 3600e3;
let miss = false;
while (cases.length && Date.now() < end) {
  const load = await cpu();
  if (load > 10 && !SMOKE) { console.log(new Date().toISOString().slice(11, 19), `CPU ${load}%, waiting, ${cases.length} left`); await wait(50000); continue; }
  const c = cases[0], r = spawnSync('node', [path.join(REPO, 'plugin/test/pairbench.mjs'), c.cwd, plugin('control'), plugin('candidate'), CALLS], { env: { ...process.env, BENCH_PROJECT: c.project }, encoding: 'utf8' });
  const out = JSON.parse(r.stdout), valid = load <= 10 && out['session-start@8'].emptyP95 <= 100;
  fs.appendFileSync(FILE, `${JSON.stringify({ map: c.name, control: c.control, cpu: load, valid, exit: r.status, ...out })}\n`);
  console.log(c.name, `CPU ${load}%`, valid ? 'counts' : 'does not count', JSON.stringify(out['session-start@1']), JSON.stringify(out['session-start@8']));
  if (valid || SMOKE) { cases.shift(); miss ||= r.status !== 0; }
}
console.log(cases.length ? `${cases.length} cases without a run that counts` : miss ? 'MISS' : 'pass');
process.exitCode = cases.length || miss ? 1 : 0;

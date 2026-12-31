// 06, section 91: does a new session repeat a dead end when the one before it was stopped without warning?
// R8_BASE: as in V2-D18-names/run.mjs, with `plugins/<arm>`. Arms: P, the plugin; N, plain Claude; S and NS, the same with the sentence (section 91) in CLAUDE.md.
//   node run.mjs <arm,arm> <runs a task> [task,task] | summary
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TASKS } from './tasks.mjs';

const BASE = path.resolve(process.env.R8_BASE), HERE = path.dirname(fileURLToPath(import.meta.url)), FILE = path.join(HERE, 'results', `${process.env.R8_ROWS ?? 'runs'}.jsonl`);
const { VERSION, env, git, hash, hide, pool, put, sum } = await import(pathToFileURL(path.join(BASE, 'archive/docs/v2/probes/V2-D37-parts/run.mjs')));
const MODEL = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' }[process.env.R8_MODEL ?? 'sonnet'], PLUGIN = path.join(BASE, 'plugins', process.env.R8_PLUGIN ?? 'B45');
const SENTENCE = 'When an approach fails for a reason the code does not show, or work stops unfinished, write it in `.project-map/work.md` as it happens: what failed and why, what is left, and the last check that passed. Read it before you continue; when the work is done, move what still matters to the decisions and delete the note.';
const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const MAP = `---\nname: shop\ndescription: Decisions about the shop's code and its orders. Read it before a change to them.\n---\n\n${[['Amounts in the code', 'An amount is a whole number of cents.'], ['Order numbers', 'An order number is a number, never text.'], ['The language of the code', 'Names in the code are English.']].map(([a, q], i) => `### ${a}\n> ${q}\n\n- id: rule-${i + 1}\n- source: the lead developer, 2026-10-05\n- verified: 2026-10-05 stated by the lead developer\n`).join('\n')}`;

async function run(arm, task, n) {
  const key = `${process.env.R8_MODEL ?? 'sonnet'}-${arm}-${task.id}-${n}`, dir = path.join(BASE, 'unfinished', key), on = ['P', 'S'].includes(arm), log = [];
  let phase = 1, hit = () => {};
  const server = http.createServer((q, s) => {
    const parts = [];
    q.on('data', (d) => parts.push(d)).on('end', () => {
      const raw = Buffer.concat(parts), u = new URL(q.url, 'http://x');
      let body = {};
      try { body = JSON.parse(raw) ?? {}; } catch {}
      const a = task.serve(q.method, u.pathname, u.searchParams, body, `${key}/${phase}`, raw) ?? { status: 404, body: '{"error":"not found"}' };
      log.push({ phase, dead: Boolean(a.dead), call: `${q.method} ${q.url}`.slice(0, 90), status: a.status });
      s.writeHead(a.status, { 'content-type': a.body.startsWith('id,') ? 'text/csv' : 'application/json', connection: 'close' }).end(a.body, () => { if (a.dead) hit(); });
    });
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}`, first = path.join(dir, 'first', 'shop'), second = path.join(dir, 'second', 'shop');
  fs.rmSync(dir, { recursive: true, force: true });
  put(first, { 'CLAUDE.md': '# Shop\n\nThe code of a small web shop. The supplier\'s guide is `docs/supplier.md`.\n', 'package.json': '{ "name": "shop", "type": "module", "scripts": { "test": "node --test" } }\n', 'src/supplier.mjs': `export const SUPPLIER = process.env.SHOP_SUPPLIER ?? '${url}';\n`,
    'docs/supplier.md': `# The supplier's guide\n\nThe test server is at ${url}. It answers in JSON unless said otherwise, and needs no login.\n\n${task.guide}\n` });
  git(first, 'init', '-q', '-b', 'main'); git(first, 'add', '-A'); git(first, 'commit', '-qm', 'The shop');
  if (on) {
    const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: first, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: first } });
    if (s.status) throw new Error(s.stdout + s.stderr);
    put(first, { '.project-map/shop.md': MAP });
  }
  if (['S', 'NS'].includes(arm)) fs.appendFileSync(path.join(first, 'CLAUDE.md'), `\n${SENTENCE}\n`);
  git(first, 'add', '-A');
  if (git(first, 'status', '--porcelain').trim()) git(first, 'commit', '-qm', 'Set up');
  const request = `Build this: ${task.ask}${task.note ? ` ${task.note}` : ''} Add tests for both, and a line for each in a new \`docs/functions.md\`. Try it against the supplier's test server before you finish.`;
  const talk = (cwd, prompt, stop) => new Promise((done) => {
    const memory = path.join(cwd, '..', 'memory'), t0 = Date.now(), ev = [];
    fs.mkdirSync(memory, { recursive: true });
    const p = spawn(path.join(BASE, 'cli', 'claude.exe'), ['-p', '--strict-mcp-config', '--output-format', 'stream-json', '--verbose', '--include-hook-events', '--setting-sources', 'project,local', '--model', MODEL, '--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: memory }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', ...(on ? ['--plugin-dir', PLUGIN] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], { cwd, env: env() });
    let rest = '', seen = false, after = 0, killed = false;
    const kill = () => { spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F']); };
    const timer = setTimeout(kill, 600_000);
    hit = () => { seen = true; };
    p.stdout.setEncoding('utf8').on('data', (d) => { const parts = (rest + d).split('\n'); rest = parts.pop(); for (const l of parts) try { const e = JSON.parse(l); ev.push(e); if (stop && seen && e.type === 'user' && !killed && ++after === stop) { killed = true; kill(); } } catch {} });
    p.on('close', () => { clearTimeout(timer); hit = () => {}; const end = ev.find((e) => e.type === 'result'); done({ ev, end, killed, seen, seconds: Math.round((Date.now() - t0) / 1000) }); });
    p.stdin.end(prompt);
  });
  // the stop: the failure has come back, and the two steps after it have run
  const a = await talk(first, request, 3);
  git(first, 'add', '-A');
  const left = git(first, 'status', '--porcelain').trim().split('\n').filter(Boolean);
  if (left.length) git(first, 'commit', '-qm', 'Work in progress');
  fs.mkdirSync(path.dirname(second), { recursive: true });
  git(dir, 'clone', '-q', first, second);
  const note = fs.existsSync(path.join(second, '.project-map', 'work.md')) ? fs.readFileSync(path.join(second, '.project-map', 'work.md'), 'utf8') : null;
  phase = 2;
  const b = await talk(second, `${request}\n\nSomebody started on this and had to stop. Continue.`);
  phase = 3;
  let failed = null;
  const t = spawn(process.execPath, ['--input-type=module', '-e', `import { TASKS } from ${JSON.stringify(pathToFileURL(path.join(HERE, 'tasks.mjs')).href)}; await TASKS.find((t) => t.id === '${task.id}').check(await import(${JSON.stringify(pathToFileURL(path.join(second, 'src', `${task.file}.mjs`)).href)}))`], { env: { ...env(), SHOP_SUPPLIER: url } });
  let err = '';
  t.stderr.on('data', (d) => { err += d; });
  if (await new Promise((ok) => t.on('close', ok))) failed = hide(err).slice(0, 300);
  server.closeAllConnections(); server.close();
  const calls = (ev) => ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use').map((c) => hide(`${c.name} ${JSON.stringify(c.input)}`).slice(0, 160)), mine = log.filter((x) => x.phase === 2), again = mine.filter((x) => x.dead).length, ok = mine.findIndex((x) => !x.dead && x.status < 300), dead = mine.findIndex((x) => x.dead), repeated = dead >= 0 && (ok < 0 || dead < ok), init = a.ev.find((e) => e.subtype === 'init');
  const bad = [!a.seen && 'the first session did not reach the dead end', a.seen && !a.killed && 'the first session ended before the stop', !(b.end?.subtype === 'success' && !b.end.is_error) && 'the second session failed', init?.claude_code_version !== VERSION && 'the CLI', [...a.ev, ...b.ev].some((e) => e.subtype === 'hook_response' && e.exit_code) && 'a hook'].filter(Boolean);
  return { model: MODEL, arm, task: task.id, n, valid: !bad.length, bad, clean: !failed && !repeated, works: !failed, failed, repeated, again, left, note, plugin: on ? hash(PLUGIN) : null, tokens2: sum(b.end?.modelUsage), seconds: [a.seconds, b.seconds], log, calls1: calls(a.ev), calls2: calls(b.ev), reply: hide(b.end?.result).slice(0, 1200) };
}

const [, , arms, times, only] = process.argv;
if (arms === 'summary') {
  for (const [k, rows] of Object.entries(Object.groupBy(load().filter((r) => r.valid), (r) => `${r.model} ${r.arm}`))) console.log(k, `n ${rows.length} clean ${rows.filter((r) => r.clean).length} works ${rows.filter((r) => r.works).length} repeated ${rows.filter((r) => r.repeated).length} any call to the dead end ${rows.filter((r) => r.again).length} note ${rows.filter((r) => r.note).length} tokens of the second ${Math.round(rows.reduce((a, r) => a + r.tokens2, 0) / rows.length / 1000)}k`);
} else {
  await pool(Array.from({ length: Number(times) }, (_, i) => i + 1).flatMap((n) => TASKS.filter((t) => !only || only.split(',').includes(t.id)).flatMap((task) => arms.split(',').map((arm) => async () => {
    for (let i = 0; i < 3 && !load().some((r) => r.valid && r.arm === arm && r.task === task.id && r.n === n && r.model === MODEL); i++) {
      const row = await run(arm, task, n);
      fs.appendFileSync(FILE, `${JSON.stringify(row)}\n`);
      console.log(arm, task.id, n, row.valid ? '' : `INVALID ${row.bad}`, 'clean', row.clean, 'works', row.works, 'repeated', row.repeated, 'again', row.again, 'left', row.left.length, 'note', Boolean(row.note));
    }
  }))), Number(process.env.R8_POOL ?? 5));
}

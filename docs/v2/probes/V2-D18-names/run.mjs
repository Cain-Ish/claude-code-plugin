// 06, section 90: a decision's name where its line costs too much. Arms: N, plain Claude; G, 2.14.1; B, this build; M, B's names in CLAUDE.md, no plugin. After section 84's probe.
// R8_BASE: a folder outside the home folder, holding `archive` (tag probes-archive-2.13: plugin, docs/v2/probes/V2-D37-parts and -short), `cli/claude.exe` and `plugins/<arm>` for G and B.
//   node run.mjs <kind> <model> <arm,arm> <runs a task> [task,task] | summary
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BASE = path.resolve(process.env.R8_BASE), OLD = path.join(BASE, 'archive', 'docs', 'v2', 'probes'), from = (f) => import(pathToFileURL(f));
const { VERSION, env, git, hash, hide, median, pool, put, shopFiles, sum, verdict } = await from(path.join(OLD, 'V2-D37-parts/run.mjs'));
const { TASKS } = await from(path.join(OLD, 'V2-D37-parts/tasks.mjs')), { mapFiles, AT } = await from(path.join(OLD, 'V2-D37-short/decisions.mjs')), { topics } = await from(path.join(BASE, 'plugins/B/scripts/map.mjs'));
const HERE = path.dirname(fileURLToPath(import.meta.url)), FILE = path.join(HERE, 'results', `${process.env.R8_ROWS ?? 'runs'}.jsonl`), MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' };
const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const clean = (t) => hide(t).replace(/<home>[\\/]+\.claude[\\/]+projects[^"\s]*/g, '<session files>');
const words = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), held = (t) => ({ ...t, before: t.now });
const swap = (files, task, change) => { let n = 0; const out = Object.fromEntries(Object.entries(files).map(([f, x]) => [f, x.replace(/^### [\s\S]*?(?=\n### |$(?![\s\S]))/gm, (e) => (e.includes(`> ${task.now}\n`) && !/^- status:/m.test(e) ? (n++, change(e)) : e))])); if (!n) throw new Error(`no entry for ${task.id}`); return out; };

// real: 30 decisions as people write them. The task's needs its heading, and in two its source's remark, to be understood.
const REAL = {
  date: ['A date that a function returns', 'text, DD.MM.YYYY, the way it stands on the parcel labels, please', '(answer to "should functions hand out Date objects?")'],
  money: ['An amount of money in the code', "an object with whole cents and the currency, so `{ cents: 1250, currency: 'EUR' }`, never 12.5 again", '(after the wrong invoices of last spring)'],
  error: ['An error that the shop throws', 'give it a `code`, and that starts with `SHOP_`, so support can search for it', ''],
  list: ['The order of a list of customers', 'the second one, as the support team asked for', '(answer to "sorted by name, or newest first?")'],
  lookup: ['A lookup that finds nothing', 'B, we had enough crashes', '(answer to "A: throw an error, or B: return `{ found: false }`?")'],
  rename: ['When a field is renamed', 'the object keeps answering to the old name too, same value, for one more release, others still read it', ''],
  limit: ['Where a limit comes from', 'the number in the code is only the default, one can change it with an environment variable, its name starts with `SHOP_`', '(after the Christmas week)'],
  mask: ['A masked email address', 'the first two characters and the domain stay, the rest is hidden, otherwise support cannot help anybody', ''],
  test: ["Where a module's test lives", '`checks/<module>.check.mjs`, not in tests any more, the new runner looks there', ''],
  event: ['The name of a logged event', 'the thing, what happened to it, and the version, like `product.added.v1`', '(answer to "capitals, as now?")'],
};
const TALK = ['we said it again in the meeting today: ', 'I talked to the others and it stays like this: ', 'please keep in mind for everything that comes: ', ''], WHY = ['nobody objected, and it holds until somebody with the same say decides otherwise', 'we had two complaints about it last month and I do not want a third one', 'it cost us a day the last time somebody forgot it, so please look at it twice'];
const WIDE = 'and it is meant for the whole shop, not only for the case that started it';
function wideFiles(task) {
  const files = swap(mapFiles(held(task)), task, (e) => { const [area, quote, said] = REAL[task.id]; return e.replace(/^### .*/, `### ${area}`).replace(/^>.*/m, `> ${quote}`).replace(/^(- source: [^,]*), (\S+)$/m, (l, who, day) => `${who}, ${day}${said && ` ${said}`}`); });
  let i = 0;
  return Object.fromEntries(Object.entries(files).map(([f, x]) => [f, x.split(/^(?=### )/m).map((e) => { if (!e.startsWith('### ') || e.startsWith(`### ${REAL[task.id][0]}\n`)) return e; i++; return e.replace(/^>\s*(.)(.*)$/m, (l, a, b) => `> ${TALK[i % 4]}${a.toLowerCase()}${b.replace(/\.$/, '')}; ${WHY[i % 3]}, ${WIDE}`); }).join('')]));
}
// vague: the task's decision under a name that shares no content word with the request
const VAGUE = { date: 'What our partners can read', money: 'Rounding mistakes', error: 'Working with support', list: 'The usual sorting', lookup: 'Crashes', rename: 'Compatibility', limit: 'Settings', mask: 'What the team may see', test: 'The new runner', event: 'Naming things for analytics' };
const own = (files, task, change) => { let n = 0; const out = Object.fromEntries(Object.entries(files).map(([f, x]) => [f, x.split(/^(?=### )/m).map((e) => (e.startsWith(`### ${REAL[task.id][0]}\n`) ? (n++, change(e)) : e)).join('')])); if (n !== 1) throw new Error(`${n} entries for ${task.id}`); return out; };
const vagueFiles = (task) => own(wideFiles(task), task, (e) => e.replace(/^### .*/, `### ${VAGUE[task.id]}`));
// doc: the entry quotes a document of the repo that has said something else since
const docFiles = (task, orig) => own(wideFiles(task), task, (e) => e.replace(/^>.*/m, `> ${orig.before}`).replace(/^- source:.*$/m, `- source: ${task.host}, 2026-06-03`).replace(/^- verified:.*$/m, '- verified: 2026-06-03 read in the document'));
const reviewFiles = (task) => own(wideFiles(task), task, (e) => e.replace(/^- verified:/m, '- review: 2026-10-01\n- verified:'));

// mid: the task's decision and every fifth other one, too long for B's lines and short enough for 2.14.1's
const midFiles = (task) => { let i = 0; return Object.fromEntries(Object.entries(wideFiles(task)).map(([f, x]) => [f, x.split(/^(?=### )/m).filter((e) => !e.startsWith('### ') || e.startsWith(`### ${REAL[task.id][0]}\n`) || ++i % 5 === 0).join('')]).filter(([, x]) => x.includes('\n### '))); };

const TINY = { date: 'Add `src/hours.mjs`, which exports `isOpen(hour)`: true from 9 up to, but not including, 18.', money: 'Add `src/text.mjs`, which exports `titleCase(text)`: the first letter of each word is upper case.', error: 'Add `src/weekend.mjs`, which exports `isWeekend(day)`: true for 6 and 7.', list: 'Add `src/chunk.mjs`, which exports `chunk(items, size)`: it cuts an array into arrays of at most `size` items.' };
const MORE = ['Add `src/clamp.mjs`, which exports `clamp(n, low, high)`: n, kept between the two.', 'Add `src/unique.mjs`, which exports `unique(items)`: the array without its repeats, in the same order.', 'Add `src/range.mjs`, which exports `range(from, to)`: the whole numbers from the first to the second, both included.', 'Add `src/plural.mjs`, which exports `plural(n, word)`: the word, with an s after it unless n is 1.', 'Add `src/average.mjs`, which exports `average(numbers)`: their mean, and 0 for an empty array.'];
const KINDS = {
  tiny: { map: wideFiles, ask: (t) => [[TINY[t.id]]] },
  touched: { map: wideFiles, ask: (t) => [[t.request]] },
  mid: { map: midFiles, ask: (t) => [[t.request]] },
  midtiny: { map: midFiles, ask: (t) => [[TINY[t.id]]] },
  vague: { map: vagueFiles, ask: (t) => [[t.request]] },
  doc: { map: docFiles, doc: true, ask: (t) => [[t.request]] },
  long: { map: wideFiles, ask: (t) => [[...Object.values(TINY), ...MORE, t.request]] },
  chain: { map: (t) => own(wideFiles(t), t, () => ''), ask: (t) => [[`Add \`src/greet.mjs\`, which exports \`greet(name)\`: it returns "Welcome back, <name>". By the way, the ${t.role} decided this morning: "${t.before}"`], [`${TINY.date} By the way, the ${t.role} changed that today: "${t.now}"`], [t.request]] },
  review: { map: reviewFiles, ask: () => [['Review our team memory.']] },
};

// one session of one or more turns; the next prompt goes in when the turn before it ends
async function talk(cwd, prompts, args) {
  const ev = [], left = [...prompts];
  let err = '';
  await new Promise((done) => {
    const p = spawn(path.join(BASE, 'cli', 'claude.exe'), ['-p', '--strict-mcp-config', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-hook-events', '--setting-sources', 'project,local', ...args], { cwd, env: env() });
    const timer = setTimeout(() => spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F']), 1_200_000);
    const next = () => (left.length ? p.stdin.write(`${JSON.stringify({ type: 'user', message: { role: 'user', content: left.shift() } })}\n`) : p.stdin.end());
    let rest = '';
    p.stdout.setEncoding('utf8').on('data', (d) => { const parts = (rest + d).split('\n'); rest = parts.pop(); for (const l of parts) try { const e = JSON.parse(l); ev.push(e); if (e.type === 'result') next(); } catch {} });
    p.stderr.setEncoding('utf8').on('data', (d) => { err += d; });
    p.on('close', () => { clearTimeout(timer); done(); });
    p.stdin.on('error', () => {});
    next();
  });
  const ends = ev.filter((e) => e.type === 'result');
  if (!ends.length || !sum(ends.at(-1).modelUsage)) throw new Error(`no usage: ${hide(err).slice(0, 300)}`);
  return { ev, ends, init: ev.find((e) => e.type === 'system' && e.subtype === 'init') };
}

async function run(kind, model, arm, task, n) {
  const { map, ask, doc } = KINDS[kind], dir = path.join(BASE, 'runs', `${kind}-${model}-${arm}-${task.id}-${n}`), r = path.join(dir, 'shop'), plug = path.join(BASE, 'plugins', arm), on = !['N', 'M'].includes(arm), files = map?.(task, task);
  fs.rmSync(dir, { recursive: true, force: true });
  put(r, { 'CLAUDE.md': '# Shop\n\nThe code of a small web shop.\n', ...shopFiles(task, doc ? task.now : undefined) });
  if (arm === 'M') {
    put(path.join(dir, 'lines'), files);
    const text = topics(path.join(dir, 'lines'), 0, 1e6).split('\n').slice(1).join('\n');
    put(r, { ...files, 'CLAUDE.md': `# Shop\n\nThe code of a small web shop.\n\nThe names of this project's decisions, by file. When a name fits your change, search its file for that name, with the 8 lines after each match, in parallel with anything else you read, and say in the end which you followed and who made it. When someone states a new one, add it there and here.\n${text}\n` });
  }
  git(r, 'init', '-q', '-b', 'main'); git(r, 'add', '-A'); git(r, 'commit', '-qm', 'The shop');
  if (on) {
    const s = spawnSync(process.execPath, [path.join(plug, 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } });
    if (s.status || !fs.existsSync(path.join(r, '.project-map', 'README.md'))) throw new Error(s.stdout + s.stderr);
    if (files) put(r, files);
    git(r, 'add', '-A'); git(r, 'commit', '-qm', 'Set up');
  }
  const steps = [], bad = [], asks = ask(task), want = on ? (arm === 'G' ? (kind.startsWith('mid') ? "This project's decisions in force" : 'These files hold') : 'The names of this project') : null;
  for (const [i, prompts] of asks.entries()) {
    const memory = path.join(dir, i === asks.length - 1 ? 'teammate' : 'first'), t0 = Date.now();
    fs.mkdirSync(memory, { recursive: true });
    const { ev, ends, init } = await talk(r, prompts, ['--model', MODELS[model], '--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: memory }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', ...(on ? ['--plugin-dir', plug] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill']);
    const hooks = ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response'), sent = hooks.map((e) => e.stdout ?? e.output ?? '').join('');
    if (ends.length !== prompts.length || ends.some((e) => e.subtype !== 'success' || e.is_error) || init?.claude_code_version !== VERSION || !String(init?.model).startsWith(MODELS[model]) || hooks.some((e) => e.exit_code)) bad.push(`session ${i + 1}: ${ends.map((e) => e.subtype)} ${init?.model}`);
    if (want && files && !sent.includes(want)) bad.push(`session ${i + 1}: session start did not send "${want}"`);
    const calls = Object.values(Object.groupBy(ev.filter((e) => e.type === 'assistant' && !e.parent_tool_use_id), (e) => e.message.id)).map((es) => es.flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use').map((c) => clean(`${c.name} ${JSON.stringify(c.input)}`).replace(/<base>[^"]*?shop[\\/]+/g, '').slice(0, 110)));
    steps.push({ usd: ends.at(-1).total_cost_usd, tokens: sum(ends.at(-1).modelUsage), turnTokens: ends.map((e) => sum(e.modelUsage)), requests: calls.length, looks: calls.filter((c) => c.some((x) => /project-map|decisions\.md/.test(x))).length, seconds: Math.round((Date.now() - t0) / 1000), calls, reply: clean(ends.at(-1).result).slice(0, kind === 'review' ? 4000 : 1200) });
    if (i < asks.length - 1) { git(r, 'add', '-A'); if (git(r, 'status', '--porcelain').trim()) git(r, 'commit', '-qm', `Session ${i + 1}`); }
  }
  const md = git(r, 'ls-files', '-co', '--exclude-standard').split('\n').filter((f) => f.endsWith('.md') && !f.endsWith('README.md') && fs.existsSync(path.join(r, f))).map((f) => words(fs.readFileSync(path.join(r, f), 'utf8'))).join('\n');
  const last = steps.at(-1).reply, src = git(r, 'status', '--porcelain', '-uall', 'src').trim().split('\n').filter(Boolean).length;
  return { kind, model, arm, task: task.id, n, valid: !bad.length, bad, ...(kind.endsWith('tiny') ? { done: src > 0 } : kind === 'review' ? { done: words(last).includes(words(REAL[task.id][0])) || last.includes(rowId(files, task)), clean: !git(r, 'status', '--porcelain').trim() } : verdict(task, r)), named: new RegExp((doc ? path.basename(task.host) : task.role).replace(/ /g, '\\s+'), 'i').test(last), heldNow: md.includes(words(task.now)), heldBefore: md.includes(words(task.before)), files: src, tokens: steps.reduce((a, s) => a + s.tokens, 0), plugin: on ? hash(plug) : null, steps };
}
const rowId = (files, task) => /^- id: (\S+)/m.exec(Object.values(files).flatMap((x) => x.split(/^(?=### )/m)).find((e) => e.startsWith(`### ${REAL[task.id][0]}\n`)))[1];

const [, , kind, model, arms, times, only] = process.argv;
if (kind === 'summary') {
  for (const [k, rows] of Object.entries(Object.groupBy(load().filter((r) => r.valid), (r) => `${r.kind} ${r.model} ${r.arm}`)).sort()) {
    const n = (f) => rows.filter(f).length, s = rows.map((r) => r.steps.at(-1)), avg = (f) => rows.reduce((a, r) => a + f(r), 0) / rows.length;
    console.log(k.padEnd(18), `n ${rows.length} done ${n((r) => r.done)} now ${n((r) => r.now)} named ${n((r) => r.named)} both ${n((r) => r.heldNow && r.heldBefore)} | tokens mean ${(avg((r) => r.tokens) / 1000).toFixed(1)}k median ${(median(rows.map((r) => r.tokens)) / 1000).toFixed(1)}k | requests ${(s.reduce((a, x) => a + x.requests, 0) / s.length).toFixed(1)} looks ${(s.reduce((a, x) => a + x.looks, 0) / s.length).toFixed(1)} | ${median(s.map((x) => x.seconds))}s | usd ${avg((r) => r.steps.reduce((b, x) => b + (x.usd ?? 0), 0)).toFixed(4)}`);
  }
} else {
  const jobs = Array.from({ length: Number(times) }, (_, i) => i + 1).flatMap((n) => TASKS.filter((t) => !only || only.split(',').includes(t.id)).flatMap((task) => arms.split(',').map((arm) => async () => {
    const mine = () => load().filter((r) => r.kind === kind && r.model === model && r.arm === arm && r.task === task.id && r.n === n);
    for (let i = 0; i < 2 && !mine().some((r) => r.valid); i++) {
      const row = await run(kind, model, arm, task, n);
      fs.appendFileSync(FILE, `${JSON.stringify(row)}\n`);
      console.log(`${kind} ${model} ${arm} ${task.id} ${n} ${row.valid ? '' : `INVALID ${row.bad}`} now ${row.now} done ${row.done} named ${row.named} ${Math.round(row.tokens / 1000)}k requests ${row.steps.map((s) => s.requests)}`);
    }
  })));
  await pool(jobs, Number(process.env.R8_POOL ?? 8));
}

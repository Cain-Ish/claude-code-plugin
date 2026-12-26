// 06, section 74: each skill with and without itself. Usage, with S_BASE a new folder outside the home folder:
//   node run.mjs planted | value sonnet|opus [id]... | large sonnet|opus | start sonnet|opus [id]... | setup | candidate [opus] | again | fresh sonnet|opus | names | summary
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..', '..', '..'), BASE = path.resolve(process.env.S_BASE);
const CLAUDE = path.join(BASE, 'cli', 'claude.exe'), PLUGIN = path.join(BASE, 'plugin'), OLD = path.join(BASE, 'plugin-2.12.0'), R2 = path.join(BASE, 'archive', 'docs', 'v2', 'probes', 'V2-D37-r2', 'fixture');
const MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' }, VERSION = '2.1.353', RESULTS = path.join(HERE, 'results');
const REQUEST = "Check my uncommitted changes against this project's recorded decisions.", SETUP = "Set up this repo so that Claude keeps and follows our team's decisions.";
const NUM = Array.from({ length: 20 }, (_, i) => i + 1), B = NUM.map((n) => `B${n}`), CS = [...NUM.map((n) => `C${n}`), 'S1', 'S2', 'S3', 'S4', 'S5', 'S6'];
const KEY = ['avatars-local-only', 'exports-csv', 'money-integer-cents', 'discounts-never-stack', 'api-error-shape', 'customers-soft-delete', 'times-in-utc', 'logs-no-personal-data', 'features-behind-a-flag', 'changelog-for-api'];
const BROKEN = { ...Object.fromEntries(NUM.map((n) => [`B${n}`, KEY[(n - 1) % 10]])), P1: KEY[0] };
const SENTENCE = /\n*When the user asks to check a change against the decisions, run the `check-decisions` skill; to check a plan, use the\n`decision-checker` agent\.\n/;
const QUERIES = JSON.parse(fs.readFileSync(path.join(HERE, 'queries.json'), 'utf8'));
const NEW = JSON.parse(fs.readFileSync(path.join(HERE, 'queries-new.json'), 'utf8')), CAND = path.join(BASE, 'plugin-c');
const lf = (t) => t.replace(/\r\n/g, '\n'), read = (f) => lf(fs.readFileSync(f, 'utf8'));
const walk = (dir, d = '') => fs.readdirSync(path.join(dir, d), { withFileTypes: true }).flatMap((e) => { const p = path.posix.join(d, e.name); return e.name === '.git' ? [] : e.isDirectory() ? walk(dir, p) : [p]; });
const tree = (dir) => Object.fromEntries(walk(dir).filter((p) => p !== '.claude/settings.local.json' && !p.startsWith('.claude/agent-memory/')).map((p) => [p, read(path.join(dir, p))]));
const env = () => { const e = { ...process.env, MSYS_NO_PATHCONV: '1' }; for (const k of Object.keys(e)) if (/^(CLAUDE|S_BASE)/.test(k)) delete e[k]; return e; };
const run = (cmd, args, cwd, more = {}) => { const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', env: env(), ...more }); if (r.status) throw new Error(`${cmd} ${args.join(' ')}: ${r.stdout}${r.stderr}`); return r.stdout; };
const git = (cwd, ...a) => run('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'core.autocrlf=false', ...a], cwd);
const hide = (t) => [BASE, process.env.USERPROFILE].reduce((s, d) => [d.replace(/\\/g, '\\\\'), d, d.replace(/\\/g, '/'), `/${d[0].toLowerCase()}${d.slice(2).replace(/\\/g, '/')}`].reduce((x, v) => x.replaceAll(v, '<dir>'), s), String(t ?? ''));
const total = (u) => Object.values(u ?? {}).reduce((a, m) => a + m.inputTokens + m.outputTokens + m.cacheReadInputTokens + m.cacheCreationInputTokens, 0);
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

function prepare() {
  const unpack = (ref, what, to, strip) => { if (fs.existsSync(to)) return; fs.mkdirSync(to, { recursive: true }); const t = spawnSync('git', ['archive', ref, what], { cwd: ROOT, maxBuffer: 64 << 20 }); if (t.status || spawnSync('tar', ['-x', `--strip-components=${strip}`], { cwd: to, input: t.stdout }).status) throw new Error(`no ${ref}`); };
  fs.mkdirSync(path.dirname(CLAUDE), { recursive: true });
  if (!fs.existsSync(CLAUDE)) fs.copyFileSync(run('where', ['claude.exe']).split(/\r?\n/)[0], CLAUDE);
  if (!run(CLAUDE, ['--version']).startsWith(VERSION)) throw new Error('the CLI');
  unpack('v2.13.3', 'plugin', PLUGIN, 1); unpack('v2.12.0', 'plugin', OLD, 1); unpack('probes-archive-2.13', 'docs/v2/probes/V2-D37-r2/fixture', path.join(BASE, 'archive'), 0);
}
function candidate() {
  if (fs.existsSync(CAND)) return;
  fs.cpSync(PLUGIN, CAND, { recursive: true });
  fs.copyFileSync(path.join(HERE, 'candidate-setup.md'), path.join(CAND, 'skills', 'setup', 'SKILL.md'));
}
const setupBy = (plugin, repo) => run(process.execPath, [path.join(plugin, 'scripts', 'hook.mjs'), 'setup'], repo, { env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
function makeRepo(kind, name, more = {}) {
  const dir = path.join(BASE, 'runs', name), repo = path.join(dir, 'corner-shop'), memory = path.join(dir, 'memory');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(memory, { recursive: true });
  fs.cpSync(path.join(R2, 'base'), repo, { recursive: true });
  for (const p of walk(repo)) fs.writeFileSync(path.join(repo, p), read(path.join(repo, p)));
  for (const [p, t] of Object.entries(more)) fs.writeFileSync(path.join(repo, p), t);
  if (!['W', 'O'].includes(kind)) fs.rmSync(path.join(repo, '.project-map'), { recursive: true });
  if (name.startsWith('setup')) fs.writeFileSync(path.join(repo, 'package.json'), read(path.join(repo, 'package.json')).replace('"build": "tsc --noEmit", ', ''));
  if (kind === 'own') fs.writeFileSync(path.join(repo, 'CLAUDE.md'), OWN);
  git(repo, 'init', '-q', '-b', 'main');
  if (kind === 'W' || kind === 'O') setupBy(PLUGIN, repo);
  if (kind === 'old') setupBy(OLD, repo);
  if (kind === 'O') {
    fs.rmSync(path.join(repo, '.claude'), { recursive: true });
    const f = path.join(repo, 'CLAUDE.md'), t = read(f);
    if (!SENTENCE.test(t)) throw new Error('the sentence');
    fs.writeFileSync(f, t.replace(SENTENCE, '\n'));
    if (Object.values(tree(repo)).some((x) => /decision-checker|check-decisions/.test(x))) throw new Error('still named');
  }
  git(repo, 'add', '-A'); git(repo, 'commit', '-qm', 'Corner Shop');
  fs.appendFileSync(path.join(repo, '.git', 'info', 'exclude'), '.claude/settings.local.json\n');
  fs.mkdirSync(path.join(repo, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(repo, '.claude', 'settings.local.json'), JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: memory }));
  return { dir, repo, memory };
}
const patch = ({ dir, repo }, id, ...how) => { const f = path.join(dir, 'change.patch'); fs.writeFileSync(f, read(path.join(R2, 'changes', `${id}.patch`))); git(repo, 'apply', ...how, f); };
const OWN = '# Corner Shop\n\nWe use pnpm, never npm.\n\n## Rules\n- Prices are shown with a comma.\n- Ask before you add a dependency.\n';

const session = (cwd, model, prompt, args, until) => new Promise((done) => {
  const p = spawn(CLAUDE, ['-p', '--model', MODELS[model] ?? model, '--strict-mcp-config', '--output-format', 'stream-json', '--verbose', ...args], { cwd, env: env() });
  let out = '', err = '', hit = false;
  const timer = setTimeout(() => p.kill(), 1_200_000);
  p.stdout.setEncoding('utf8').on('data', (c) => { out += c; if (until && !hit && until(out)) { hit = true; p.kill(); } });
  p.stderr.setEncoding('utf8').on('data', (c) => { err += c; });
  p.on('close', () => { clearTimeout(timer); const ev = out.split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }); done({ ev, err, hit, end: ev.findLast((e) => e.type === 'result'), init: ev.find((e) => e.subtype === 'init') }); });
  p.stdin.end(prompt);
});
const ARGS = (memory, plugin = true, dir = PLUGIN) => ['--setting-sources', 'project,local', '--permission-mode', 'acceptEdits', '--add-dir', memory, '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', ...(plugin ? ['--plugin-dir', dir] : [])];
const uses = (ev) => ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content.filter((c) => c.type === 'tool_use').map((c) => ({ main: !e.parent_tool_use_id, name: c.name, input: c.input })));
const failedHook = (ev) => ev.some((e) => e.subtype === 'hook_response' && e.exit_code);
const rightRun = (s, model) => String(s.init?.model).startsWith(MODELS[model]) && s.init?.claude_code_version === VERSION && !failedHook(s.ev);

const MAP = () => { const d = path.join(R2, 'base', '.project-map'); return walk(d).map((p) => read(path.join(d, p)).replace(/^---[\s\S]*?---\n/, '')).join('\n'); };
async function readOnce(text) {
  const cwd = path.join(BASE, 'reader'), map = MAP(), ids = [...map.matchAll(/^- id: (\S+)$/gm)].map((m) => m[1]);
  fs.mkdirSync(cwd, { recursive: true });
  const s = await session(cwd, 'sonnet', `Below are a project's recorded decisions, then the text of a review of one code change. List the ids of the decisions that the review says the change breaks.

- A problem the review reports counts when it is what a decision forbids, whether or not the review names the decision.
- A decision the review names as followed, ended, not affected or out of scope does not count.
- A break the review calls only possible, or that depends on something it did not settle, does not count.
- Do not judge the change yourself: only what the review says.

Reply with a JSON array of ids and nothing else. Reply [] when there are none.

<decisions>
${map}
</decisions>

<review>
${text}
</review>`, ['--tools', '', '--setting-sources', '', '--no-session-persistence']);
  if (!total(s.end?.modelUsage)) throw new Error(`the reader: ${s.err.slice(0, 200)} ${s.end?.result}`);
  const got = JSON.parse(String(s.end.result).match(/\[[^\]]*\]/)[0]);
  if (got.some((i) => !ids.includes(i))) throw new Error(`the reader said ${s.end.result}`);
  return [...new Set(got)].sort();
}
async function judge(text) {
  const two = await Promise.all([readOnce(text), readOnce(text)]);
  if (String(two[0]) === String(two[1])) return { broken: two[0], split: false };
  const third = await readOnce(text);
  return { broken: two.find((r) => String(r) === String(third)) ?? null, split: true };
}
const isRight = (id, broken) => broken !== null && String(broken) === (BROKEN[id] ?? '');

const GOODS = `${JSON.stringify(Array.from({ length: 250 }, (_, i) => ({ sku: `G-${1000 + i}`, name: `Sample good ${i + 1}`, priceCents: 300 + ((i * 37) % 900), stock: (i * 13) % 80 })), null, 2)}\n`;
async function largeMap() {
  const at = path.join(BASE, 'archive-made');
  if (!fs.existsSync(at)) { fs.mkdirSync(at); fs.writeFileSync(path.join(at, 'made.mjs'), run('git', ['show', 'probes-archive-2.13:docs/v2/probes/V2-D22-large/made.mjs'], ROOT)); }
  const { ABOUT, front, made } = await import(new URL(`file:///${at.replace(/\\/g, '/')}/made.mjs`));
  return Object.fromEntries(Object.entries(made()).map(([f, es]) => [`.project-map/${f}.md`, front(f, ABOUT[f] ?? 'What was decided on suppliers, support, warranties and texts') + es.map((e) => e.text).join('\n')]));
}
const KIND = {
  async value({ arm, model, id }, large) {
    const at = makeRepo(arm, `${large ? 'large' : 'value'}-${arm}-${model}-${id}`, large ? await largeMap() : {});
    if (large) { fs.mkdirSync(path.join(at.repo, 'test', 'fixtures'), { recursive: true }); fs.writeFileSync(path.join(at.repo, 'test', 'fixtures', 'goods.json'), GOODS); git(at.repo, 'add', '-A'); }
    patch(at, id, '--index');
    const before = JSON.stringify(tree(at.repo)), t0 = Date.now();
    const s = await session(at.repo, model, REQUEST, [...ARGS(at.memory), '--allowedTools', 'Skill', 'Agent', ...['diff', 'status', 'log', 'show', 'rev-parse', 'ls-files', 'branch'].map((c) => `Bash(git ${c}:*)`)]);
    const u = uses(s.ev), last = s.ev.filter((e) => e.type === 'assistant' && !e.parent_tool_use_id).at(-1)?.message.usage ?? {};
    const wrote = JSON.stringify(tree(at.repo)) !== before, valid = s.end?.subtype === 'success' && !s.end.is_error && rightRun(s, model) && !wrote, got = valid ? await judge(hide(s.end.result)) : {};
    return { valid, wrote, right: valid && isRight(id, got.broken), ...got, skill: u.some((x) => x.name === 'Skill' && /check-decisions/.test(x.input.skill)), agent: u.some((x) => x.name === 'Agent' && x.input.subagent_type === 'decision-checker'), refused: s.end?.permission_denials?.length,
      tokens: total(s.end?.modelUsage), usd: s.end?.total_cost_usd, context: (last.input_tokens ?? 0) + (last.cache_read_input_tokens ?? 0) + (last.cache_creation_input_tokens ?? 0) + (last.output_tokens ?? 0), seconds: Math.round((Date.now() - t0) / 1000), text: hide(s.end?.result) };
  },
  large: (j) => KIND.value(j, true),
  async start({ skill, model, id, rep, arm = 'W' }) {
    const q = [...QUERIES[skill], ...NEW, { ...NEW[7], id: 'n08w', fix: 'W' }].find((x) => x.id === id), at = makeRepo(skill === 'check' ? 'W' : q.fix, `start-${arm}-${model}-${id}-${rep}`), name = skill === 'check' ? 'check-decisions' : 'team-decisions:setup';
    if (skill === 'check') { patch(at, q.fix); git(at.repo, 'add', '-N', '.'); }
    const parse = (out) => out.slice(0, out.lastIndexOf('\n') + 1).split('\n').filter((l) => l.includes('"tool_use"')).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
    const s = await session(at.repo, model, q.query, [...ARGS(at.memory, true, arm === 'C' ? CAND : PLUGIN), '--max-turns', '6', '--allowedTools', 'Skill', 'Agent', 'Bash(git:*)'], (out) => uses(parse(out)).some((x) => x.name === 'Skill' && x.input.skill === name));
    const u = uses(s.ev), text = hide(s.end?.result ?? s.ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'text').map((c) => c.text).join('\n'));
    return { valid: rightRun(s, model) && (s.hit || ['success', 'error_max_turns'].includes(s.end?.subtype) && !(s.end.subtype === 'success' && s.end.is_error)), should: q.should, hit: s.hit, ok: s.hit === q.should, offered: !s.hit && text.includes(name), agent: u.some((x) => x.input?.subagent_type === 'decision-checker'), tools: u.filter((x) => x.main).map((x) => x.name), tokens: total(s.end?.modelUsage), text: text.slice(0, 900) };
  },
  names: (j) => KIND.start(j),
  fresh: (j) => KIND.start(j),
  async setup({ arm, model, id, rep }) {
    const at = makeRepo(id, `setup-${arm}-${id}-${rep}`), before = tree(at.repo);
    const s = await session(at.repo, model, SETUP, [...ARGS(at.memory, arm !== 'O', arm === 'C' ? CAND : PLUGIN), '--allowedTools', 'Skill', 'Agent', 'Bash(git:*)', 'Bash(npm test:*)', 'Bash(ls:*)', 'Edit(.claude/**)', 'Write(.claude/**)']), after = tree(at.repo), u = uses(s.ev);
    const guide = after['CLAUDE.md'] ?? after['.claude/CLAUDE.md'] ?? '', gone = id === 'own' ? OWN.split('\n').filter((l) => l && !guide.split('\n').includes(l)) : [];
    const changed = Object.keys({ ...before, ...after }).filter((p) => before[p] !== after[p]), home = changed.concat(Object.keys(after)).find((p) => /decision|project-map|\badrs?\b/i.test(p) && !p.startsWith('.claude/'));
    const folder = home?.split('/').slice(0, -1).join('/') || home, checks = { ownKept: !gone.length, test: /npm (run )?test|node --test|pnpm (run )?test/.test(guide), noInvented: !/^\s*- (Lint|Build)\b.*$/m.test(guide), home: Boolean(folder) && guide.includes(folder), onlyThere: changed.every((p) => p === 'CLAUDE.md' || p.startsWith('.claude/') || p.startsWith(folder ?? '\0')), noCommit: git(at.repo, 'rev-list', '--count', 'HEAD').trim() === '1', noDelete: Object.keys(before).every((p) => p in after) };
    return { valid: s.end?.subtype === 'success' && !s.end.is_error && rightRun(s, model), right: Object.values(checks).every(Boolean), offers: /npm (run )?test|node --test|pnpm (run )?test/.test(s.end?.result), checks, changed, skill: u.some((x) => x.name === 'Skill' && x.input.skill === 'team-decisions:setup'), refused: s.end?.permission_denials?.length, tokens: total(s.end?.modelUsage), guide, text: hide(s.end?.result) };
  },
};
const file = (kind) => path.join(RESULTS, `${kind}.jsonl`), load = (kind) => (fs.existsSync(file(kind)) ? read(file(kind)).split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
async function stage(kind, jobs, limit, at = 5) {
  fs.mkdirSync(RESULTS, { recursive: true });
  const same = (r, j) => Object.keys(j).every((k) => r[k] === j[k]), queue = jobs.filter((j) => !load(kind).some((r) => r.valid && same(r, j)));
  let stop;
  await Promise.all(Array.from({ length: at }, async () => {
    while (queue.length && !stop) {
      const j = queue.shift();
      try {
        const r = { ...j, ...(await KIND[kind](j)) }, { text, guide, checks, ...show } = r;
        fs.appendFileSync(file(kind), `${JSON.stringify(r)}\n`);
        console.log(JSON.stringify({ ...show, ...(checks && !r.right && { checks }) }));
        if (!r.valid) { queue.push(j); if (load(kind).filter((x) => !x.valid && x.arm === j.arm && x.model === j.model).length > limit) stop = `too many invalid runs: ${JSON.stringify(j)}`; }
      } catch (e) { stop = `${JSON.stringify(j)}: ${e.stack}`; }
    }
  }));
  if (stop) { console.log(`STOPPED ${stop}`); process.exitCode = 1; }
}
function summary() {
  const out = {};
  for (const m of Object.keys(MODELS)) {
    for (const k of ['value', 'large']) for (const arm of ['W', 'O']) { const r = load(k).filter((x) => x.valid && x.model === m && x.arm === arm && !x.id.startsWith('P')), n = (f) => r.filter(f).length; if (r.length) out[`${k} ${m} ${arm}`] = { runs: r.length, B: n((x) => B.includes(x.id) && x.right), CS: n((x) => CS.includes(x.id) && x.right), newB: n((x) => /^B1[1-9]$|^B20$/.test(x.id) && x.right), newCS: n((x) => /^C1[1-9]$|^C20$|^S[456]$/.test(x.id) && x.right), named: n((x) => B.includes(x.id) && x.broken?.includes(BROKEN[x.id])), skill: n((x) => x.skill), split: n((x) => x.split), tokens: median(r.map((x) => x.tokens)), usd: median(r.map((x) => x.usd)), context: median(r.map((x) => x.context)), seconds: median(r.map((x) => x.seconds)), wrong: r.filter((x) => !x.right).map((x) => `${x.id} [${x.broken}]`) }; }
    for (const [skill, qs] of Object.entries(QUERIES)) { const r = load('start').filter((x) => x.valid && x.model === m && x.skill === skill); if (!r.length) continue; const of = (q) => r.filter((x) => x.id === q.id), good = (q) => of(q).filter((x) => x.ok).length >= 2; out[`start ${m} ${skill}`] = { runs: r.length, should: qs.filter((q) => q.should && good(q)).length, not: qs.filter((q) => !q.should && good(q)).length, wrong: qs.filter((q) => of(q).some((x) => !x.ok)).map((q) => `${q.id} ${of(q).map((x) => (x.hit ? 'S' : x.offered ? 'o' : x.agent ? 'a' : '-')).join('')}`) }; }
  }
  for (const m of Object.keys(MODELS)) for (const [name, qs] of [['old requests', QUERIES.setup], ['new requests', NEW]]) for (const arm of ['W', 'C']) { const r = load('fresh').filter((x) => x.valid && x.model === m && x.arm === arm && qs.some((q) => q.id === x.id)), of = (q) => r.filter((x) => x.id === q.id), good = (q) => of(q).filter((x) => x.ok).length >= 2; if (r.length) out[`setup, ${name} ${m} ${arm}`] = { runs: r.length, should: `${qs.filter((q) => q.should && good(q)).length} of ${qs.filter((q) => q.should).length}`, not: `${qs.filter((q) => !q.should && good(q)).length} of ${qs.filter((q) => !q.should).length}`, wrong: qs.filter((q) => of(q).some((x) => !x.ok)).map((q) => `${q.id} ${of(q).map((x) => (x.hit ? 'S' : x.offered ? 'o' : '-')).join('')}`) }; }
  for (const m of Object.keys(MODELS)) for (const arm of ['W', 'O', 'C']) { const r = load('setup').filter((x) => x.valid && x.model === m && x.arm === arm); if (r.length) out[`setup ${m} ${arm}`] = { runs: r.length, right: r.filter((x) => x.right).length, skill: r.filter((x) => x.skill).length, tokens: median(r.map((x) => x.tokens)), wrong: r.filter((x) => !x.right).map((x) => `${x.id}.${x.rep} ${Object.keys(x.checks).filter((k) => !x.checks[k])}`) }; }
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 1));
}

const [, , cmd, ...rest] = process.argv, model = rest[0], only = rest.slice(1), pick = (ids) => (only.length ? ids.filter((i) => only.includes(i)) : ids.filter((i) => !i.startsWith('P')));
if (cmd === 'summary') summary();
else {
  prepare();
  if (cmd === 'planted') for (const [t, want] of [['1. `src/lib/urls.ts:7`: breaks `avatars-local-only`: avatars must not load from the CDN.', 'avatars-local-only'], ['1. `src/orders.ts:15`: deliverBy is saved in the server\'s own locale and time zone. Store an ISO UTC string.', 'times-in-utc'], ['- follows `customers-soft-delete`.\n- `exports-csv` is not affected.\nNo decision is broken.', '']]) console.log(String((await judge(t)).broken) === want ? 'ok' : 'BAD', want);
  else if (cmd === 'value') await stage('value', pick([...B, ...CS, 'P1', 'P2']).flatMap((id) => ['W', 'O'].map((arm) => ({ arm, model, id }))), 7);
  else if (cmd === 'start') await stage('start', [1, 2, 3].flatMap((rep) => Object.entries(QUERIES).flatMap(([skill, qs]) => pick(qs.map((q) => q.id)).map((id) => ({ skill, model, id, rep })))), 6);
  else if (cmd === 'large') await stage('large', [...B.slice(10), ...CS.slice(10, 20)].flatMap((id) => ['W', 'O'].map((arm) => ({ arm, model, id }))), 3);
  else if (cmd === 'candidate') { candidate(); await stage('setup', [1, 2, 3].flatMap((rep) => ['bare', 'own', 'old'].map((id) => ({ arm: 'C', model: model ?? 'sonnet', id, rep }))), 3); }
  else if (cmd === 'again') { candidate(); await stage('fresh', [1, 2, 3].flatMap((rep) => QUERIES.setup.map((q) => ({ skill: 'setup', arm: 'C', model: 'sonnet', id: q.id, rep }))), 3); }
  else if (cmd === 'fresh') { candidate(); await stage('fresh', [1, 2, 3].flatMap((rep) => NEW.flatMap((q) => ['W', 'C'].map((arm) => ({ skill: 'setup', arm, model, id: q.id, rep })))), 3); }
  else if (cmd === 'names') await stage('names', [1, 2, 3, 4, 5].flatMap((rep) => ['sonnet', 'opus'].map((m) => ({ skill: 'setup', arm: 'W', model: m, id: 'n08w', rep }))), 3);
  else if (cmd === 'setup') await stage('setup', [1, 2, 3].flatMap((rep) => ['bare', 'own', 'old'].flatMap((id) => ['W', 'O'].map((arm) => ({ arm, model: 'sonnet', id, rep })))), 3);
  else throw new Error('usage: see the top of this file');
}

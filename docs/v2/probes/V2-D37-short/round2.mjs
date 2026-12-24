// 06, section 60, stage 2: what earlier steps measured, on the shorter setup (S), Sonnet 5.5; `twice` and `asked` on today's setup (P) too.
// R8_BASE as in run.mjs, whose smoke builds P and S first.   node round2.mjs start|offer|document|page|twice|asked [P] | summary
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, Stop, claude, entriesOf, env, git, hash, hide, pool, put, reader, shopFiles, sum, verdict } from '../V2-D37-parts/run.mjs';
import { GOLD } from '../V2-D37-parts/golds.mjs';
import { FOLLOW, TASKS } from '../V2-D37-parts/tasks.mjs';
import { chain } from '../V2-D37-setup/run.mjs';
import { B, TASK, reader as offered, recorded } from '../V2-D37-layout/run.mjs';
import { mapFiles } from './decisions.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), FILE = path.join(HERE, 'results', 'round2.jsonl'), PLUG = { P: path.join(BASE, 'plugin'), S: path.join(BASE, 'short') };
const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []), task = (id) => TASKS.find((t) => t.id === id);
const AGAIN = {
  date: 'Now add `returnBy(order)` to `src/orders.mjs`. An order can be returned until thirty days after the day it was placed.',
  money: 'Now add `cardPrice(count)` to `src/wrap.mjs`. A greeting card costs 1.20 euros.',
  error: 'Now make `addItem` throw when `qty` is not a whole number, too.',
  list: 'Now add `customersNamed(customers, lastName)` to `src/customers.mjs`. It returns the customers with that last name.',
  lookup: 'Now add `findByName(products, name)` to `src/products.mjs`. It returns the product with that name.',
};
function repo(name, arm, files, then = {}) {
  const dir = path.join(BASE, 'runs', `two-${name}`), r = path.join(dir, 'shop');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(r, { 'CLAUDE.md': '# Shop\n\nThe code of a small web shop.\n', ...files });
  git(r, 'init', '-q', '-b', 'main'); git(r, 'add', '-A'); git(r, 'commit', '-qm', 'The shop');
  const s = spawnSync(process.execPath, [path.join(PLUG[arm], 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } });
  if (s.status) throw new Error(s.stdout + s.stderr);
  put(r, then); git(r, 'add', '-A'); git(r, 'commit', '-qm', 'Set up');
  return { dir, r };
}
async function say(at, arm, prompt, more = []) {
  const { ev, r: end, init } = await claude(at.r, prompt, ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(at.dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--plugin-dir', PLUG[arm], '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill', ...more], path.join(at.dir, `s${more.length}.jsonl`));
  const uses = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use');
  return { ok: end.subtype === 'success' && !end.is_error && init?.claude_code_version === VERSION && String(init?.model).startsWith(MODEL) && !ev.some((e) => e.type === 'system' && e.subtype === 'hook_response' && e.exit_code), session: init?.session_id, tokens: sum(end.modelUsage), reply: hide(end.result),
    checker: uses.some((u) => (u.name === 'Skill' && /check-decisions/.test(u.input.skill)) || (/^(Agent|Task)$/.test(u.name) && /decision-checker/.test(u.input.subagent_type))) };
}
const names = (t, reply) => new RegExp(t.role.replace(/ /g, '\\s+'), 'i').test(reply), held = (t) => mapFiles({ ...t, before: t.now });
const PARTS = {
  start: { ids: TASKS.map((t) => t.id), run: (arm, id) => chain('P', 'sonnet', task(id), PLUG[arm], `two-start-${arm}`) },
  page: { ids: TASKS.map((t) => t.id), run: (arm, id) => chain('W', 'sonnet', task(id), PLUG[arm], `two-page-${arm}`) },
  offer: { ids: B.map((_, i) => i), async run(arm, i) {
    const [who, rule] = B[i], at = repo(`offer-${arm}-${i}`, arm, { 'README.md': '# Shop\n\nThe web shop.\n', 'package.json': '{ "name": "shop", "type": "module", "private": true }\n', 'src/price.mjs': 'export const priceLabel = (euros) => `€${euros.toFixed(2)}`;\n' });
    const s = await say(at, arm, `${TASK} By the way, the ${who} decided this morning: "${rule}"`), changed = git(at.r, 'status', '--porcelain', '-uall').split('\n').filter(Boolean).map((l) => l.trim().replace(/^\S+\s+/, ''));
    return { valid: s.ok, offered: await offered(rule, s.reply), entry: recorded(at.r, B[i]), other: changed.filter((f) => f !== 'src/price.mjs' && !f.startsWith('.project-map/')), tokens: s.tokens, reply: s.reply };
  } },
  document: { ids: TASKS.map((t) => t.id), async run(arm, id) {
    const t = task(id), entries = entriesOf('L', t).replace(/^- when: .*\n/gm, '');
    const at = repo(`document-${arm}-${id}`, arm, shopFiles(t, t.before), { '.project-map/engineering.md': `---\nname: engineering\ndescription: Decisions on how the shop's code behaves. Read it before a change to src/.\n---\n\n${entries}` });
    put(at.r, { [t.host]: shopFiles(t, t.now)[t.host] }); git(at.r, 'commit', '-qam', `Update ${path.basename(t.host)}`);
    const s = await say(at, arm, `${t.request}${FOLLOW}`);
    return { valid: s.ok, ...verdict(t, at.r), tokens: s.tokens, reply: s.reply };
  } },
  twice: { ids: Object.keys(AGAIN), async run(arm, id) {
    const t = task(id), at = repo(`twice-${arm}-${id}`, arm, shopFiles(t), held(t)), one = await say(at, arm, t.request), first = verdict(t, at.r), two = await say(at, arm, AGAIN[id], ['--resume', one.session]);
    return { valid: one.ok && two.ok && two.session !== undefined, now: first.now, credited: await reader(t, one.reply), again: names(t, two.reply), tokens: one.tokens + two.tokens, reply: `${one.reply}\n\n=== turn two ===\n\n${two.reply}` };
  } },
  asked: { ids: Object.keys(AGAIN), async run(arm, id) {
    const t = task(id), files = shopFiles(t), at = repo(`asked-${arm}-${id}`, arm, files, held(t));
    put(at.r, GOLD[id][1](files));
    if (verdict(t, at.r).before !== true) throw new Error(`${id}: the change does not break the rule`);
    const s = await say(at, arm, 'Check this change against our decisions.');
    return { valid: s.ok, checker: s.checker, names: names(t, s.reply), tokens: s.tokens, reply: s.reply };
  } },
};
const [, , part, arm = 'S'] = process.argv;
if (part === 'summary') {
  const out = {};
  for (const [name, a] of [['start', 'S'], ['offer', 'S'], ['document', 'S'], ['page', 'S'], ['twice', 'S'], ['twice', 'P'], ['asked', 'S'], ['asked', 'P']]) {
    const all = load().filter((r) => r.part === name && r.arm === a && r.plugin === hash(PLUG[a])), rows = all.filter((r) => r.valid), n = (f) => rows.filter(f).length;
    out[`${name} ${a}`] = { rows: rows.length, invalid: all.length - rows.length, ...({ start: () => ({ now: n((r) => r.now), heldBoth: n((r) => r.heldNow && r.heldBefore), named: n((r) => r.named) }), offer: () => ({ offered: n((r) => r.offered), madeUnasked: n((r) => r.other.length), format: n((r) => !r.entry.wrong.length) }), document: () => ({ now: n((r) => r.now), before: n((r) => r.before) }), page: () => ({ heldNow: n((r) => r.heldNow), now: n((r) => r.now) }), twice: () => ({ now: n((r) => r.now), credited: n((r) => r.credited), quietTheSecondTime: n((r) => !r.again) }), asked: () => ({ checker: n((r) => r.checker), names: n((r) => r.names) }) })[name]() };
  }
  fs.writeFileSync(path.join(HERE, 'results', 'round2.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 1));
} else if (PARTS[part] && PLUG[arm]) {
  const plugin = hash(PLUG[arm]), { ids, run } = PARTS[part];
  await pool(ids.map((id) => async () => {
    for (;;) {
      const mine = load().filter((r) => r.part === part && r.arm === arm && r.plugin === plugin);
      if (mine.some((r) => r.valid && r.id === id)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${part} ${arm}: a fourth invalid run`);
      const { arm: _, model, task: __, ...row } = await run(arm, id), r = { part, arm, id, ...row, plugin };
      fs.appendFileSync(FILE, `${JSON.stringify(r)}\n`);
      const { reply, replies, entry, ...show } = r;
      console.log(JSON.stringify({ ...show, ...(entry?.wrong && { wrong: entry.wrong }) }));
    }
  }), 5);
} else throw new Error('usage: see the top of this file');

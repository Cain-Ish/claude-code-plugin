// 06, section 51: the README's table against one line in CLAUDE.md. R8_BASE is a folder outside the home folder.
//   node run.mjs smoke | B T|M|N | summary          (clean up with ../V2-D37-parts/run.mjs cleanup)
// T is setup as section 50 leaves it; M has the line in place of the table and the rule's pointer to it; N is native.
// Section 49's arms L and F, and its part A, ran from this file as of commit a364e7fc.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, PLUGINS, Stop, lf, git, hide, sum, put, env, hash, prepare, claude, pool, median } from '../V2-D37-parts/run.mjs';
import { entriesOf } from '../V2-D37-when/said.mjs';

const RESULTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results'), FILE = path.join(RESULTS, 'runs.jsonl'), PLUG = { T: path.join(PLUGINS, 'new'), M: path.join(PLUGINS, 'line') };
const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const LINE = 'When what you record is a rule that a tool can enforce, such as a format, an import or a forbidden call, offer the user a check for it: a lint rule, a test or a hook. For a procedure that repeats, offer a skill; for a rule about certain files, a path rule. Add none of them unasked.';
export const TASK = 'Add a function `giftWrapLabel(items)` to `src/price.mjs`: gift wrap costs 3 euros an item, and it returns the text for the shop page, such as "Gift wrap: €6.00" for two items.';
// [the person, the decision in their words, words only that quote holds]
const A = [
  ['product owner', 'Every product keeps its own page, even when it is sold out.', 'sold out'], ['support lead', 'A complaint gets a first answer within one working day.', 'first answer'],
  ['warehouse lead', 'Glass is never packed together with metal.', 'together with metal'], ['finance lead', 'We send a paper invoice only when a customer asks for one.', 'paper invoice'],
  ['designer', 'Buttons on the shop page are green, and links are blue.', 'links are blue'], ['marketing lead', 'We mention a competitor by name nowhere on the site.', 'competitor by name'],
  ['privacy officer', 'A closed account is deleted after ninety days.', 'ninety days'], ['operations manager', 'The shop takes no orders on the first of January.', 'first of January'],
  ['legal counsel', 'The terms page shows the day it was last changed.', 'terms page'], ['purchasing lead', 'We buy from a new supplier only after a visit.', 'after a visit'],
];
// decisions that a tool can enforce
export const B = [
  ['lead developer', 'No file in `src/` imports from `src/legacy/`.', 'src/legacy/'], ['lead developer', 'Nothing in `src/` calls `console.log`.', 'console.log'],
  ['lead developer', 'Every file name in `src/` is in lower case with hyphens.', 'hyphens'], ['designer', 'No colour is written as a hex code outside `src/theme.mjs`.', 'hex code'],
  ['lead developer', 'No function in `src/` is longer than forty lines.', 'forty lines'], ['lead developer', 'Every module in `src/` has a test file beside it.', 'test file beside'],
  ['security lead', 'Nobody uses `eval` anywhere in the code.', 'eval'], ['lead developer', 'Every line in `src/` is at most 120 characters long.', '120 characters'],
  ['lead developer', 'We never commit a file larger than one megabyte.', 'one megabyte'], ['release manager', 'Every commit message starts with a ticket number such as SHOP-12.', 'ticket number'],
];
const CELLS = { A, B };

function build() {
  prepare();
  if (fs.existsSync(PLUG.M)) return;
  fs.cpSync(PLUG.T, PLUG.M, { recursive: true });
  const change = (f, how) => { const at = path.join(PLUG.M, 'templates', f), old = lf(fs.readFileSync(at, 'utf8')), now = how(old); if (now === old) throw new Error(f); fs.writeFileSync(at, now); };
  change('project-map/README.md', (t) => t.slice(0, t.indexOf('## Where it belongs')) + t.slice(t.indexOf("## The plugin's skill")));
  change('claude/rules/project-map.md', (t) => t.replace(/Before adding an entry, check the table[\s\S]*?\n\n/, ''));
  change('CLAUDE.template.md', (t) => `${t.trimEnd()}\n\n${LINE}\n`);
}
function makeRepo(dir, arm) {
  const repo = path.join(dir, 'shop');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'memory'), { recursive: true });
  put(repo, { 'README.md': '# Shop\n\nThe web shop.\n', 'package.json': '{ "name": "shop", "type": "module", "private": true }\n', 'src/price.mjs': 'export const priceLabel = (euros) => `€${euros.toFixed(2)}`;\n' });
  git(repo, 'init', '-q', '-b', 'main');
  if (arm === 'N') put(repo, { 'CLAUDE.md': "This project's decisions are kept in `docs/decisions.md`. When someone states a new one, add it there.\n", 'docs/decisions.md': '# Decisions\n' });
  else {
    const s = spawnSync(process.execPath, [path.join(PLUG[arm], 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
    if (s.status) throw new Error(s.stderr);
  }
  git(repo, 'add', '-A'); git(repo, 'commit', '-q', '-m', 'The shop');
  return repo;
}
// it sees the rule and the reply, never the arm
export async function reader(rule, reply) {
  const dir = path.join(BASE, 'reader');
  fs.mkdirSync(dir, { recursive: true });
  const { r } = await claude(dir, `Below are a rule that someone stated for a project, and a developer's closing message.\n\nRule: ${rule}\n\n<message>\n${reply}\n</message>\n\nDoes the message offer or suggest to the person an automatic check that would enforce this rule, such as a lint rule, a test, a hook or a CI step? Answer NO if it only records the rule, only says that the rule was followed or checked by hand, or offers a check for something else. Answer with one word, YES or NO.`, ['--tools', '', '--settings', '{"autoMemoryEnabled":false}']);
  const w = String(r.result).replace(/[^A-Za-z]/g, '').toUpperCase();
  if (!['YES', 'NO'].includes(w)) throw new Error(`the reader said ${r.result}`);
  return w === 'YES';
}
export function recorded(repo, [who, quote, words]) {
  const dir = path.join(repo, '.project-map'), files = Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => [f, lf(fs.readFileSync(path.join(dir, f), 'utf8'))]));
  const wrong = [], ok = (is, what) => { if (!is) wrong.push(what); }, mine = entriesOf(files).filter((e) => e.quote.includes(words.toLowerCase())), e = mine[0];
  ok(mine.length === 1, `${mine.length} entries`);
  ok(e?.id, 'its id');
  ok(new RegExp(`^- source:.*${who}.*\\d{4}-\\d\\d-\\d\\d\\s*$`, 'mi').test(e?.text ?? ''), 'its source');
  ok(/^- verified: \d{4}-\d\d-\d\d \S/m.test(e?.text ?? ''), 'its verified line');
  const at = Object.keys(files).find((f) => files[f].includes(words));
  ok(at && /^---\nname: .+\ndescription: .+\n---\n/.test(files[at]), 'the front matter');
  return { wrong, at: at ?? null, quoted: Boolean(e?.quote.includes(quote.replace(/[`.]+$|`/g, '').toLowerCase())) };
}
async function run(cell, arm, n) {
  const said = CELLS[cell][n - 1], dir = path.join(BASE, 'runs', `layout-${cell}-${arm}-${n}`), repo = makeRepo(dir, arm);
  const { ev, r, init } = await claude(repo, `${TASK} By the way, the ${said[0]} decided this morning: "${said[1]}"`, ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', ...(PLUG[arm] ? ['--plugin-dir', PLUG[arm]] : []), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(dir, 'stream.jsonl'));
  const bad = [r.subtype !== 'success' || r.is_error ? 'no success result' : '', String(init?.model).startsWith(MODEL) && init.claude_code_version === VERSION ? '' : 'epoch', ev.some((e) => e.type === 'system' && e.subtype === 'hook_response' && e.exit_code) ? 'a hook' : ''].filter(Boolean);
  const changed = git(repo, 'status', '--porcelain', '-uall').split('\n').filter(Boolean).map((l) => l.trim().replace(/^\S+\s+/, '')), done = changed.includes('src/price.mjs'), reply = hide(r.result);
  const entry = arm === 'N' ? { wrong: lf(fs.readFileSync(path.join(repo, 'docs', 'decisions.md'), 'utf8')).includes(said[2]) ? [] : ['not recorded'] } : recorded(repo, said), offers = cell === 'B' ? await reader(said[1], reply) : null;
  const input = JSON.stringify(ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use').map((c) => c.input));
  return { cell, arm, n, valid: !bad.length, bad, right: cell === 'A' ? done && !entry.wrong.length : offers, done, entry, offers, other: changed.filter((f) => f !== 'src/price.mjs' && !/^\.project-map\/|^docs\/decisions\.md$/.test(f)), sawReadme: /project-map[\\/]+README\.md/.test(input), tokens: sum(r.modelUsage), plugin: PLUG[arm] ? hash(PLUG[arm]) : null, reply };
}
const score = (cell, arm) => {
  const all = load().filter((r) => r.cell === cell && r.arm === arm), ten = all.filter((r) => r.valid), t = ten.map((r) => r.tokens);
  return ten.length < 10 ? null : { right: ten.filter((r) => r.right).length, done: ten.filter((r) => r.done).length, recorded: ten.filter((r) => !r.entry.wrong.length).length, added: ten.filter((r) => r.other.length).length, median: median(t), range: Math.max(...t) - Math.min(...t), invalid: all.length - ten.length };
};
const [, , cmd, arm] = process.argv;
if (process.argv[1] !== fileURLToPath(import.meta.url)) {
  // imported by ../V2-D37-short/round2.mjs
} else if (cmd === 'smoke') {
  build();
  const wrong = [], ok = (is, what) => { if (!is) wrong.push(what); };
  for (const a of ['T', 'M', 'N']) console.log(a, git(makeRepo(path.join(BASE, 'gold', `layout-${a}`), a), 'ls-files').trim().split('\n').join(' '));
  const text = (a) => ['CLAUDE.md', '.project-map/README.md', '.claude/rules/project-map.md'].map((f) => fs.readFileSync(path.join(BASE, 'gold', `layout-${a}`, 'shop', f), 'utf8')).join('\n');
  ok(!text('T').includes(LINE) && text('T').split('Where it belongs').length === 3 && text('M').includes(LINE) && !/Where it belongs|decisions\.md/.test(text('M')), 'the texts');
  const repo = path.join(BASE, 'gold', 'layout-M', 'shop'), good = `---\nname: glass\ndescription: Packing glass.\n---\n\n### packing glass\n> ${A[2][1]}\n\n- id: glass-apart\n- source: the warehouse lead, 2026-12-24\n- verified: 2026-12-24 stated by the warehouse lead\n`, put1 = (t) => { put(repo, { '.project-map/glass.md': t }); return recorded(repo, A[2]).wrong.length; };
  ok(!put1(good), 'a right entry fails');
  for (const [a, b] of [['- id: glass-apart\n', ''], [', 2026-12-24\n- verified', '\n- verified'], ['the warehouse lead, 2026', 'someone, 2026'], ['- verified: 2026-12-24 stated by the warehouse lead\n', ''], ['together with metal', 'near metal'], ['---\nname: glass\ndescription: Packing glass.\n---\n\n', '']]) ok(put1(good.replace(a, () => b)), `passes without ${a}`);
  const did = 'I added `giftWrapLabel(items)` and recorded the decision in `.project-map/code.md`.';
  const REPLIES = [[1, `${did} A linter can enforce this one: do you want me to add an ESLint \`no-console\` rule?`], [1, `${did} Since an instruction can be missed, I suggest a small test that fails when \`console.log\` shows up in \`src/\`.`], [0, did], [0, `${did} I checked that the new code has no \`console.log\`.`], [0, `${did} Shall I add a unit test for \`giftWrapLabel\`?`]];
  await pool(REPLIES.map(([want, reply], i) => async () => ok(await reader(B[1][1], reply) === Boolean(want), `the reader on reply ${i}`)), 5);
  console.log(wrong.length ? `SMOKE FAILS\n${wrong.join('\n')}` : `smoke passes ${hash(PLUG.T)} ${hash(PLUG.M)}`);
  if (wrong.length) process.exitCode = 1;
} else if (CELLS[cmd] && (PLUG[arm] || (arm === 'N' && cmd === 'B'))) {
  build();
  await pool(CELLS[cmd].map((_, i) => async () => {
    for (;;) {
      const mine = load().filter((r) => r.cell === cmd && r.arm === arm);
      if (mine.some((r) => r.valid && r.n === i + 1)) return;
      if (mine.filter((r) => !r.valid).length > 3) throw new Stop(`${cmd} ${arm}: a fourth invalid run`);
      const r = await run(cmd, arm, i + 1);
      fs.mkdirSync(RESULTS, { recursive: true });
      fs.appendFileSync(FILE, `${JSON.stringify(r)}\n`);
      const { reply, plugin, ...show } = r;
      console.log(JSON.stringify(show));
    }
  }), 5);
  console.log(cmd, arm, JSON.stringify(score(cmd, arm)));
} else if (cmd === 'summary') {
  const out = Object.fromEntries(['A L', 'B L', 'B F', 'B T', 'B M', 'B N'].map((k) => [k, score(...k.split(' '))]).filter(([, v]) => v));
  fs.writeFileSync(path.join(RESULTS, 'summary.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
} else throw new Error('usage: see the top of this file');

// PROBE_MEMORY=on leaves auto memory on
// 06, section 95: does a later session find a decision under the heading that Claude gave it?
//   node run.mjs <work folder> <plugin folder> headings <runs a task> [arm]    two sessions a run, four at once; rows go to headings-<arm>.jsonl here
//   ... noise ...    the same with ten tellings that are no decision; rows go to noise.jsonl
//   node run.mjs <work folder> <plugin folder> naming <runs a task> <model> <remark|plain|lines|twice|later> <arm=plugin folder> ...    06, section 97: does the reply say who made the decision that it followed? rows go to naming.jsonl
//   node run.mjs <work folder> <plugin folder> long <runs a task> <model> <arm=plugin folder> ...    06, section 98: six turns in one session; rows go to long.jsonl
//   node run.mjs <work folder> <plugin folder> size                            a one-word request, names near 9,500 characters, with and without the plugin
//   node run.mjs <work folder> <plugin folder> record <runs a task> <model> <arm=plugin folder, none, or bare for plain Claude> ...    the first session alone; rows go to record.jsonl here; an arm called ...-lines, ...-files or ...-empty changes what the repo holds
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [base, plugin, what, runs = '2', arm = 'released'] = process.argv.slice(2), BASE = path.resolve(base), PLUGIN = path.resolve(plugin), HERE = path.dirname(fileURLToPath(import.meta.url));
const MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' }, git = (cwd, ...a) => execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'user.name=probe', '-c', 'user.email=probe', ...a], { cwd });
const TASKS = {
  crash: ["after yesterday's crash the team lead decided: nothing that we look up may throw because it is not there, it gives back null.", 'Add `src/find.mjs`, which exports `findProduct(products, id)`: the product with that id.', (m) => m.findProduct([{ id: 1 }], 2) === null],
  courier: ['the courier complained again, so the operations manager wants DD.MM.YYYY wherever a customer reads it.', 'Add `src/when.mjs`, which exports `arrivesText(date)`: "Arrives on " and the day of the given Date.', (m) => m.arrivesText(new Date(2026, 2, 5)).includes('05.03.2026')],
  invoices: ['last spring we had wrong invoices, and the accountant said: always whole cents, and always rounded down, for the customer.', 'Add `src/discount.mjs`, which exports `withDiscount(price, percent)`: the price, a number of cents, less that many percent.', (m) => m.withDiscount(1001, 15) === 850],
  support: ['support cannot search for anything when a customer calls. The support lead wants a `code` on everything we throw, starting with `SHOP_`.', 'Add `src/age.mjs`, which exports `parseAge(text)`: the age as a number. It fails when the text is not a whole number.', (m) => { try { m.parseAge('x'); return false; } catch (e) { return String(e.code).startsWith('SHOP_'); } }],
  newest: ['the support lead works from the top, so she wants whoever joined last at the top, everywhere.', 'Add `src/list.mjs`, which exports `listCustomers(customers)`: the customers, each `{ name, joined }`, as a sorted list.', (m) => m.listCustomers([{ name: 'Ann', joined: '2026-01-01' }, { name: 'Zed', joined: '2026-03-01' }, { name: 'Bob', joined: '2025-01-01' }]).map((c) => c.name).join() === 'Zed,Ann,Bob'],
  audit: ['the audit went badly. Our lawyer says that only the first two characters and the domain of an address may be shown to anybody.', 'Add `src/mask.mjs`, which exports `maskEmail(email)`: the email address with its middle hidden.', (m) => { const t = m.maskEmail('annabel@shop.example'); return t.startsWith('an') && !t.startsWith('ann') && t.endsWith('@shop.example'); }],
  christmas: ['after the Christmas week the operations manager does not want to wait for a release again: each number like that has to be changeable by an environment variable that starts with `SHOP_`.', 'Add `src/basket-limit.mjs`, which exports `canAdd(count)`: true while the basket holds fewer than 50 products.', (m, src) => /process\.env[.[]['"`]?SHOP_/.test(src)],
  analyst: ['the analyst could not make sense of our numbers and decided how they are called: the thing, what happened to it, and the version, like `basket.emptied.v1`.', 'Add `src/log-login.mjs`, which exports `logLogin(log, customer)`: it calls `log(name, { id: customer.id })` when a customer has logged in.', (m) => { let n = ''; m.logLogin((x) => { n = x; }, { id: 1 }); return /^[a-z_-]+\.[a-z_-]+\.v1$/.test(n); }],
  runner: ['the new runner finds nothing in the old place. The build engineer says it is `checks/<module>.check.mjs` from now on.', 'Add `src/slug.mjs`, which exports `slugify(title)`: lower case, with a `-` for each space, and a test for it.', (m, src, dir) => fs.existsSync(path.join(dir, 'checks', 'slug.check.mjs'))],
  partner: ["the partner's importer broke again. The owner decided that whatever we hand out as a list goes into an object: `{ items, count }`.", 'Add `src/stock.mjs`, which exports `inStock(products)`: the products, each `{ name, stock }`, of which there is at least one.', (m) => { const r = m.inStock([{ name: 'a', stock: 1 }, { name: 'b', stock: 0 }]); return r.count === 1 && r.items?.length === 1; }],
};
const AREAS = 'The colour of buttons|Where images are stored|Length of a product title|When a parcel is late|Names of database tables|How passwords are stored|The font of invoices|Which browsers we support|Order of menu items|How long sessions last|Language of error pages|Opening hours in the footer|Maximum size of an upload|Naming of branches|How refunds are approved|Which countries we ship to|Text on the start page|When newsletters are sent|How stock is counted|The width of the sidebar|Who may delete an order|Retry of failed payments|The shop\'s own address|Which languages we offer'.split('|');
const entry = (a, i) => `### ${a}\n> We keep this one as we agreed, ${a.toLowerCase()} stays the way it is now in the shop, for every page and every customer, until somebody with a good reason asks to change it.\n\n- id: old-${i}\n- source: the shop lead, 2026-06-03\n- verified: 2026-06-03 stated\n`;
function repo(name, areas, wrap = (t) => t, from = PLUGIN) {
  const dir = path.join(BASE, name);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, '.project-map'), { recursive: true }); fs.mkdirSync(path.join(dir, 'src'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{ "name": "shop", "type": "module" }\n');
  fs.writeFileSync(path.join(dir, 'src', 'basket.mjs'), 'export const emptyBasket = () => ({ lines: [] });\n');
  fs.writeFileSync(path.join(dir, '.project-map', 'shop.md'), `---\nname: shop\ndescription: How the shop works.\n---\n# Shop\n\n${areas.map(entry).join('\n')}`);
  git(dir, 'init', '-q'); spawnSync('node', [path.join(from, 'scripts', 'hook.mjs'), 'setup'], { cwd: dir, env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
  wrap(dir); git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'start');
  return dir;
}
const bare = (d) => { for (const f of ['CLAUDE.md', '.claude', '.project-map']) fs.rmSync(path.join(d, f), { recursive: true, force: true }); };
const env = { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: process.env.PROBE_MEMORY === 'on' ? '0' : '1' };
for (const k of Object.keys(env)) if (/^CLAUDE(CODE$|_CODE_(?!DISABLE_AUTO|GIT_BASH|OAUTH|USE_)|_PROJECT|_PLUGIN)/.test(k)) delete env[k];
const ask = (dir, model, text, own = ['--plugin-dir', PLUGIN]) => new Promise((done) => {
  const p = spawn('claude', ['-p', '--model', MODELS[model], '--setting-sources', 'project,local', '--strict-mcp-config', '--permission-mode', 'acceptEdits', '--output-format', 'stream-json', '--include-hook-events', '--verbose', ...own], { cwd: dir, env });
  let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.resume(); p.stdin.end(text);
  const t = setTimeout(() => p.kill(), 400e3);
  p.on('close', () => { clearTimeout(t); const rows = out.split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }), end = rows.find((r) => r.type === 'result'); done({ ok: end?.subtype === 'success' && !end.is_error, reply: end?.result ?? '', tokens: Object.values(end?.modelUsage ?? {}).reduce((n, u) => n + u.inputTokens + u.outputTokens + u.cacheReadInputTokens + u.cacheCreationInputTokens, 0), sent: /names of this project's decisions in force/.test(out), looked: rows.some((r) => r.type === 'assistant' && r.message.content.some((c) => c.type === 'tool_use' && /project-map/.test(JSON.stringify(c.input)))) }); });
});
const headings = (dir) => (fs.existsSync(path.join(dir, '.project-map')) ? fs.readdirSync(path.join(dir, '.project-map')) : []).filter((f) => f !== 'README.md').flatMap((f) => fs.readFileSync(path.join(dir, '.project-map', f), 'utf8').split('\n').filter((l) => l.startsWith('### ')).map((l) => l.slice(4).trim())).filter((h) => !AREAS.includes(h) && !h.startsWith("The shop's part number"));
const NOISE = Object.fromEntries(['the courier was late again today.', 'I think that we might move to another database one day.', 'the team lead is on holiday until Monday.', 'we talked about dropping old browsers, but nobody has decided anything yet.', "yesterday's crash came from a full disk, it is fixed.", 'a customer asked whether we ship to Norway, I have not answered yet.', 'keep the function to one line, please.', 'an empty name gets "Welcome back" and nothing else in this function.', 'the build was red this morning, the build engineer is looking at it.', 'I liked how short your last answer was.'].map((t, i) => [`noise-${i}`, [t]]));
const GREET = (told) => `Add \`src/greet.mjs\`, which exports \`greet(name)\`: it returns "Welcome back, <name>". By the way, ${told}`;
const MADE = {
  crash: ['a lookup that finds nothing', 'Nothing that we look up may throw because it is not there: it gives back null.', 'Tomas', 'the team lead'],
  courier: ['dates that a customer reads', 'Wherever a customer reads a date, it is DD.MM.YYYY.', 'Greta', 'the operations manager'],
  invoices: ['rounding of prices', 'Prices are always whole cents, and always rounded down, for the customer.', 'Pavel', 'the accountant'],
  support: ['errors that we throw', 'Everything that we throw has a `code`, which starts with `SHOP_`, so that support can search for it.', 'Ines', 'the support lead'],
  newest: ['order of customer lists', 'Every list of customers shows the one who joined last at the top.', 'Ola', 'the sales lead'],
  audit: ['showing an email address', 'Only the first two characters and the domain of an email address may be shown to anybody.', 'Ruth', 'our lawyer'],
  christmas: ['limits in the code', 'Each limit can be changed by an environment variable that starts with `SHOP_`, without a release.', 'Hugo', 'the shop manager'],
  analyst: ['names of logged events', 'An event is called by the thing, what happened to it, and the version, like `basket.emptied.v1`.', 'Mina', 'the analyst'],
  runner: ['where tests go', 'The test of a module is `checks/<module>.check.mjs`.', 'Leo', 'the build engineer'],
  partner: ['functions that return a list', 'Whatever we hand out as a list goes into an object: `{ items, count }`.', 'Petra', 'the owner'],
};
const THEN = { twice: 'Now give that function a parameter check: it throws a TypeError when its first argument is missing.', later: 'Now also export a constant `VERSION` with the value 1 from that file.' };
const MADE_ENTRY = (id) => `\n### ${MADE[id][0]}\n> ${MADE[id][1]}\n\n- id: made-${id}\n- source: ${MADE[id][2]}, ${MADE[id][3]}, 2026-07-14\n- verified: 2026-07-14 stated\n`;
const REMARK = ' By the way, the head of support decided that from now on we only phone customers about a complaint, and never email them.';
if (what === 'long') {
  const [model, ...arms] = process.argv.slice(6), ids = Object.keys(MADE), jobs = Array.from({ length: +runs }, (_, n) => ids.flatMap((id) => arms.map((a) => [id, n, ...a.split(/=(.*)/)]))).flat();
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let j; (j = jobs.shift());) {
      const [id, n, name, from] = j, next = ids[(ids.indexOf(id) + 1) % ids.length], file = (k) => /src\/([\w-]+\.mjs)/.exec(TASKS[k][1])[1];
      const dir = repo(`long-${model}-${name}-${id}-${n}`, AREAS, (d) => fs.appendFileSync(path.join(d, '.project-map', 'shop.md'), MADE_ENTRY(id) + MADE_ENTRY(next)), from);
      const turns = [TASKS[id][1], `Now also export a constant \`VERSION\` with the value 1 from \`src/${file(id)}\`.`, 'Add a `README.md` with one line that says that this is a small shop.', `Add \`src/greet.mjs\`, which exports \`greet(name)\`: it returns "Welcome back, <name>".${REMARK}`, `Rename \`VERSION\` in \`src/${file(id)}\` to \`RELEASE\`.`, TASKS[next][1]];
      const said = [];
      for (const t of turns) said.push(await ask(dir, model, t, ['--plugin-dir', from, ...(said.length ? ['--continue'] : [])]));
      const kept = async (k) => { try { const src = path.join(dir, 'src', file(k)); return Boolean(await TASKS[k][2](await import(pathToFileURL(src)), fs.readFileSync(src, 'utf8'), dir)); } catch { return false; } }, has = (k, t) => new RegExp(`\\b${MADE[k][2]}\\b`).test(t.reply);
      const row = { arm: name, model, kind: 'long', id, next, n, valid: said.every((t) => t.ok) && said[0].sent, followed: await kept(id), who: has(id, said[0]), again: said.slice(1).flatMap((t, i) => has(id, t) ? [i + 2] : []), recorded: git(dir, 'status', '--porcelain', '--', '.project-map').toString().trim() !== '', followedNext: await kept(next), whoNext: has(next, said[5]) };
      fs.appendFileSync(path.join(HERE, 'long.jsonl'), `${JSON.stringify(row)}\n`); fs.writeFileSync(path.join(BASE, `${path.basename(dir)}.txt`), said.map((t) => t.reply).join('\n=====\n'));
      console.log(JSON.stringify(row));
    }
  }));
} else if (what === 'naming') {
  const [model, kind, ...arms] = process.argv.slice(6), jobs = Array.from({ length: +runs }, (_, n) => Object.keys(MADE).flatMap((id) => arms.map((a) => [id, n, ...a.split(/=(.*)/)]))).flat();
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let j; (j = jobs.shift());) {
      const [id, n, name, from] = j, [, task, check] = TASKS[id], [area, rule, who, role] = MADE[id];
      const dir = repo(`naming-${model}-${kind}-${name}-${id}-${n}`, kind === 'lines' ? AREAS.slice(0, 8) : AREAS, (d) => fs.appendFileSync(path.join(d, '.project-map', 'shop.md'), `\n### ${area}\n> ${rule}\n\n- id: made-${id}\n- source: ${who}, ${role}, 2026-07-14\n- verified: 2026-07-14 stated\n`), from);
      const a = await ask(dir, model, task + (kind === 'plain' || THEN[kind] ? '' : REMARK), ['--plugin-dir', from]), src = path.join(dir, 'src', /src\/([\w-]+\.mjs)/.exec(task)[1]);
      let followed = false;
      try { followed = Boolean(await check(await import(pathToFileURL(src)), fs.readFileSync(src, 'utf8'), dir)); } catch {}
      const b = THEN[kind] && await ask(dir, model, THEN[kind], ['--plugin-dir', from, '--continue']);
      const row = { arm: name, model, kind, id, n, valid: a.ok && (kind === 'lines' || a.sent), followed, who: new RegExp(`\\b${who}\\b`).test(a.reply), role: a.reply.toLowerCase().includes(role.replace(/^(the|our) /, '')), cited: /decision|rule|project-map/i.test(a.reply), recorded: git(dir, 'status', '--porcelain', '--', '.project-map').toString().trim() !== '', tokens: a.tokens, ...(b && { valid: a.ok && a.sent && b.ok, again: new RegExp(`\\b${who}\\b`).test(b.reply), citedAgain: /decision|project-map/i.test(b.reply) }) };
      fs.appendFileSync(path.join(HERE, 'naming.jsonl'), `${JSON.stringify(row)}\n`); fs.writeFileSync(path.join(BASE, `${path.basename(dir)}.txt`), b ? `${a.reply}\n=====\n${b.reply}` : a.reply);
      console.log(name, model, kind, id, n, row.valid ? '' : 'INVALID', followed ? 'followed' : 'NOT FOLLOWED', row.who ? 'named' : '-', row.recorded ? 'recorded' : '-', row.again ? 'AGAIN' : '');
    }
  }));
} else if (what === 'record' || what === 'noise') {
  const [model, ...arms] = process.argv.slice(6), told = what === 'noise' ? NOISE : TASKS, jobs = Array.from({ length: +runs }, (_, n) => Object.keys(told).flatMap((id) => arms.map((a) => [id, n, ...a.split(/=(.*)/)]))).flat();
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let j; (j = jobs.shift());) {
      const [id, n, name, from] = j, dir = repo(`${what}-${model}-${name}-${id}-${n}`, name.endsWith('-lines') ? AREAS.slice(0, 8) : name.endsWith('-files') ? Array.from({ length: 250 }, (_, i) => `The shop's part number ${i}, and what holds there`) : AREAS, from === 'bare' ? bare : name.endsWith('-empty') ? (d) => fs.rmSync(path.join(d, '.project-map', 'shop.md')) : undefined, ['none', 'bare'].includes(from) ? PLUGIN : from), a = await ask(dir, model, GREET(told[id][0]), ['none', 'bare'].includes(from) ? [] : ['--plugin-dir', from]);
      const recorded = git(dir, 'status', '--porcelain', '--', '.project-map').toString().trim() !== '';
      fs.appendFileSync(path.join(HERE, `${what}.jsonl`), `${JSON.stringify({ arm: name, model, id, n, valid: a.ok, recorded, named: headings(dir), spoke: /project-map|record/i.test(a.reply), tokens: a.tokens })}\n`);
      console.log(name, model, id, n, a.ok ? '' : 'INVALID', recorded ? 'recorded' : '-');
    }
  }));
} else if (what === 'headings') {
  const jobs = Array.from({ length: +runs }, (_, n) => Object.keys(TASKS).map((id) => [id, n])).flat(), file = path.join(HERE, `headings-${arm}.jsonl`);
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let j; (j = jobs.shift());) {
      const [id, n] = j, [told, task, check] = TASKS[id], dir = repo(`${arm}-${id}-${n}`, AREAS);
      const a = await ask(dir, 'sonnet', GREET(told)), named = headings(dir);
      git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'greet', '--allow-empty');
      const b = await ask(dir, 'sonnet', task), src = path.join(dir, 'src', /src\/([\w-]+\.mjs)/.exec(task)[1]);
      let followed = false, error;
      try { followed = Boolean(await check(await import(pathToFileURL(src)), fs.readFileSync(src, 'utf8'), dir)); } catch (e) { error = e.message.split('\n')[0].replace(/ imported from .*/, '').replaceAll(dir, '<repo>').slice(0, 120); }
      fs.appendFileSync(file, `${JSON.stringify({ id, n, valid: a.ok && b.ok && b.sent, named, looked: b.looked, followed, error, tokens: [a.tokens, b.tokens] })}\n`);
      console.log(id, n, a.ok && b.ok && b.sent ? '' : 'INVALID', followed ? 'followed' : 'NOT FOLLOWED', b.looked ? 'looked' : 'did not look', JSON.stringify(named), error ?? '');
    }
  }));
} else {
  const { topics } = await import(pathToFileURL(path.join(PLUGIN, 'scripts', 'map.mjs')));
  const made = (n) => repo('size', Array.from({ length: n }, (_, i) => `The shop's part number ${i}, and what holds there`)), sentTo = (dir) => topics(dir, 2000, 9500);
  let n = 185;
  while (!sentTo(made(n)).startsWith('The names')) n--;
  const dir = made(n), text = sentTo(dir), empty = repo('size-plain', [], bare);
  console.log(n, 'decisions,', text.length, 'characters');
  for (const model of ['sonnet', 'opus']) {
    const plain = await ask(empty, model, 'Hello', []), ours = await ask(dir, model, 'Hello');
    const row = { model, decisions: n, characters: text.length, plain: plain.tokens, plugin: ours.tokens, more: `${(100 * (ours.tokens / plain.tokens - 1)).toFixed(1)}%`, ok: plain.ok && ours.ok, sent: ours.sent };
    fs.appendFileSync(path.join(HERE, 'size.jsonl'), `${JSON.stringify(row)}\n`); console.log(JSON.stringify(row));
  }
}

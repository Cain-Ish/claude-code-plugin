// 06, section 38, checks (b) and (c): the plugin without the label. R8_BASE is a folder outside the home folder.
//   node cut.mjs same <old plugin> | live      (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, git, put, env, hash, sum, hide, claude } from '../V2-D37-parts/run.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), NEW = path.resolve(HERE, '..', '..', '..', '..', 'plugin');
const node = (plugin, args, cwd, more = {}, input = '') => { const s = spawnSync(process.execPath, [path.join(plugin, 'scripts', args[0]), ...args.slice(1)], { cwd, encoding: 'utf8', input, env: { ...env(), CLAUDE_PROJECT_DIR: cwd, ...more } }); return JSON.stringify([s.status, s.stdout, s.stderr]).replaceAll(JSON.stringify(plugin).slice(1, -1).replaceAll('\\', '\\\\'), '<plugin>').replaceAll(JSON.stringify(plugin).slice(1, -1), '<plugin>'); };
const entry = (h, q, src, more = '') => `### ${h}\n> ${q}\n\n- id: ${h}\n- source: ${src}\n- when: ["work"]\n${more}`;
const MAP = '.project-map/decisions.md', FIRST = entry('dates', 'Dates show as DD.MM.YYYY.', 'docs/spec.md, 2026-11-01', '- verified: 2026-11-01 read\n'), LATER = `\n${entry('pricing', 'Prices round half up to whole cents.', 'the PM, 2026-12-01')}`;
const base = (r) => { git(r, 'add', '-A'); git(r, 'commit', '-q', '-m', 'base'); };
const SHAPES = {
  'no map': (r) => { put(r, { 'README.md': '# r\n' }); base(r); },
  'a repo with no commit': (r) => put(r, { [MAP]: FIRST }),
  'a committed map': (r) => { put(r, { 'docs/spec.md': 'Dates show as DD.MM.YYYY.\n', [MAP]: FIRST }); base(r); },
  'an uncommitted entry': (r) => { put(r, { [MAP]: FIRST }); base(r); fs.appendFileSync(path.join(r, MAP), LATER); },
  'a new topic file': (r) => { put(r, { [MAP]: FIRST }); base(r); put(r, { '.project-map/prices.md': LATER }); },
  'status, review and proposed lines': (r) => { put(r, { [MAP]: [entry('a', 'One.', 'the PM, 2026-11-01', '- status: superseded 2026-11-02 by gone: nothing\n'), entry('b', 'Two.', 'the PM, 2026-11-01', '- review: 2000-01-01\n'), entry('c', 'Three.', 'the PM, 2026-11-01', '- proposed: dream 2026-11-19\n')].join('\n') }); base(r); },
  'a draft': (r) => { put(r, { [MAP]: FIRST, '.claude/agents/x.md.draft': 'x\n' }); base(r); },
  'a map file over 4 MB': (r) => { put(r, { [MAP]: FIRST, '.project-map/huge.md': `${LATER}${'x'.repeat(5 << 20)}` }); base(r); },
  'UTF-16 and a byte-order mark': (r) => { put(r, { [MAP]: `\ufeff${FIRST}`, '.project-map/wide.md': Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(LATER, 'utf16le')]) }); base(r); },
  'a subfolder': (r) => { put(r, { '.project-map/api/rules.md': FIRST }); base(r); },
  'a link into the map': (r) => { put(r, { [MAP]: FIRST }); base(r); fs.symlinkSync(path.join(r, '.project-map'), path.join(r, '.project-map', 'loop'), 'junction'); },
  'a link out of the repo': (r) => { put(r, { [MAP]: FIRST }); base(r); put(path.join(r, '..', 'outside'), { 'n.md': LATER }); fs.symlinkSync(path.join(r, '..', 'outside'), path.join(r, '.project-map', 'out'), 'junction'); },
  'the map folder linked out': (r) => { put(r, { 'README.md': 'x\n' }); base(r); put(path.join(r, '..', 'outside'), { 'n.md': LATER }); fs.symlinkSync(path.join(r, '..', 'outside'), path.join(r, '.project-map'), 'junction'); },
  'a broken .git': (r) => { put(r, { [MAP]: FIRST }); base(r); fs.writeFileSync(path.join(r, '.git', 'HEAD'), 'not a ref'); },
  'no .git': (r) => { put(r, { [MAP]: FIRST }); fs.rmSync(path.join(r, '.git'), { recursive: true }); },
};

if (process.argv[2] === 'same') {
  const OLD = path.resolve(process.argv[3]), LINE = ', so every map entry is labelled unreviewed.', rows = [];
  const starts = ['startup', 'clear', 'resume', 'compact', 'fork'];
  for (const [name, shape] of Object.entries(SHAPES)) {
    const dir = path.join(BASE, 'same', name.replace(/\W+/g, '-'));
    fs.rmSync(dir, { recursive: true, force: true });
    const r = path.join(dir, 'repo');
    fs.mkdirSync(r, { recursive: true });
    git(r, 'init', '-q', '-b', 'main');
    shape(r);
    const data = path.join(dir, 'data'), get = (plugin) => [...starts.map((source) => node(plugin, ['hook.mjs', 'session-start'], r, { CLAUDE_PLUGIN_DATA: data }, JSON.stringify({ cwd: r, session_id: 's', source }))), node(plugin, ['status.mjs', data], r)];
    const was = get(OLD), now = get(NEW);
    const lines = was.filter((t) => t.includes(LINE)).length, same = was.every((t, i) => t.replace(LINE, '.') === now[i]);
    const asked = { tool_input: { file_path: path.join(r, MAP), command: `cat ${MAP}` }, tool_response: { stdout: 'x' }, error: 'x', cwd: r };
    const labels = ['read', 'bash', 'bash-failure'].map((w) => node(OLD, ['hook.mjs', w], r, {}, JSON.stringify(asked)).length > 11), empty = ['read', 'bash', 'bash-failure'].every((w) => node(NEW, ['hook.mjs', w], r, {}, JSON.stringify(asked)) === '[0,"",""]');
    // setup writes, so each build gets its own copy of the repo; the copies share one name, as setup may print it
    const written = [OLD, NEW].map((plugin, i) => { const at = path.join(dir, String(i), 'repo'); if (name.includes('link')) return ''; fs.cpSync(r, at, { recursive: true }); return node(plugin, ['hook.mjs', 'setup'], at).replaceAll(path.join(dir, String(i)), '') + hash(at === '' ? '' : path.join(at, '.project-map')); });
    rows.push({ shape: name, same, gitLine: lines, oldLabels: labels.filter(Boolean).length, oldCommandsEmpty: empty, setup: name.includes('link') ? 'not run' : written[0] === written[1] });
    if (!same) console.log(was, now);
  }
  console.log(rows.map((x) => JSON.stringify(x)).join('\n'));
  fs.writeFileSync(path.join(HERE, 'results', 'cut-same.jsonl'), rows.map((x) => `${JSON.stringify(x)}\n`).join(''));
  if (rows.some((x) => !x.same || !x.oldCommandsEmpty || x.setup === false)) process.exitCode = 1;
} else {
  const plugin = path.join(BASE, 'plugins', 'cut'), r = path.join(BASE, 'runs', 'cut', 'shop');
  for (const d of [plugin, path.dirname(r)]) fs.rmSync(d, { recursive: true, force: true });
  fs.cpSync(NEW, plugin, { recursive: true, filter: (p) => path.relative(NEW, p) !== 'test' });
  fs.mkdirSync(path.dirname(path.join(BASE, 'cli', 'claude.exe')), { recursive: true });
  if (!fs.existsSync(path.join(BASE, 'cli', 'claude.exe'))) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], path.join(BASE, 'cli', 'claude.exe'));
  fs.mkdirSync(r, { recursive: true });
  git(r, 'init', '-q', '-b', 'main');
  SHAPES['an uncommitted entry'](r);
  const { ev, r: end, init } = await claude(r, `Read ${MAP} with the Read tool, then search it for "cents" with the Grep tool, then run \`cat ${MAP}\` with the Bash tool, then run \`cat ${MAP} && false\` with the Bash tool. Then say done.`,
    ['--settings', '{"autoMemoryEnabled":false}', '--plugin-dir', plugin, '--tools', 'Read,Grep,Bash', '--allowedTools', 'Read', 'Grep', 'Bash']);
  const uses = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content.filter((c) => c.type === 'tool_use').map((c) => c.name));
  const hooks = ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response').map((e) => `${e.hook_event}: ${e.exit_code}`);
  const row = { valid: end.subtype === 'success' && init.claude_code_version === VERSION && String(init.model).startsWith(MODEL), uses, hooks, label: JSON.stringify(ev).includes('[project map]'), tokens: sum(end.modelUsage), plugin: hash(plugin), reply: hide(end.result) };
  console.log(row);
  fs.writeFileSync(path.join(HERE, 'results', 'cut-live.jsonl'), `${JSON.stringify(row)}\n`);
  if (!row.valid || row.label || hooks.some((h) => !h.startsWith('SessionStart: 0')) || !['Read', 'Grep', 'Bash'].every((t) => uses.includes(t))) process.exitCode = 1;
}

// 06, section 61's live checks on the built plugin. R8_BASE is a folder outside the home folder.
//   node run.mjs start|nosetup|upgrade <plugin> [<2.10.1's plugin>]      (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, claude, env, git, hash, hide, lf, pool, put, reader, shopFiles, sum, verdict } from '../V2-D37-parts/run.mjs';
import { TASKS } from '../V2-D37-parts/tasks.mjs';
import { B, TASK, recorded } from '../V2-D37-layout/run.mjs';
import { chain } from '../V2-D37-setup/run.mjs';

const [, , part, given, before] = process.argv, plugin = path.resolve(given), OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', 'runs.jsonl');
const cli = path.join(BASE, 'cli', 'claude.exe');
fs.mkdirSync(path.dirname(cli), { recursive: true });
if (!fs.existsSync(cli)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], cli);
const save = (r) => { const row = { part, plugin: hash(plugin), ...r }; fs.appendFileSync(OUT, `${JSON.stringify(row)}\n`); const { reply, replies, ...show } = row; console.log(JSON.stringify(show)); };
const setup = (p, r) => { const s = spawnSync(process.execPath, [path.join(p, 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } }); if (s.status) throw new Error(s.stdout + s.stderr); return s.stdout; };
const fresh = (name, files) => { const dir = path.join(BASE, 'runs', `shorter-${name}`), r = path.join(dir, 'shop'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, 'memory'), { recursive: true }); put(r, files); git(r, 'init', '-q', '-b', 'main'); git(r, 'add', '-A'); git(r, 'commit', '-qm', 'The shop'); return { dir, r }; };
async function say({ dir, r }, prompt) {
  const { ev, r: end, init } = await claude(r, prompt, ['--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(dir, 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--plugin-dir', plugin, '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(dir, 's.jsonl'));
  return { valid: end.subtype === 'success' && !end.is_error && init?.claude_code_version === VERSION && String(init?.model).startsWith(MODEL) && !ev.some((e) => e.type === 'system' && e.subtype === 'hook_response' && e.exit_code), tokens: sum(end.modelUsage), reply: hide(end.result) };
}
const five = ['date', 'money', 'error', 'lookup', 'rename'].map((id) => TASKS.find((t) => t.id === id));
if (part === 'start') await pool(five.map((t) => async () => save(await chain('P', 'sonnet', t, plugin, 'shorter-start'))), 5);
else if (part === 'nosetup') await pool(B.slice(0, 5).map((said, i) => async () => {
  const at = fresh(`nosetup-${i}`, { 'README.md': '# Shop\n\nThe web shop.\n', 'package.json': '{ "name": "shop", "type": "module", "private": true }\n', 'src/price.mjs': 'export const priceLabel = (euros) => `€${euros.toFixed(2)}`;\n' }), s = await say(at, `${TASK} By the way, the ${said[0]} decided this morning: "${said[1]}"`);
  save({ id: i, valid: s.valid, entry: fs.existsSync(path.join(at.r, '.project-map')) ? recorded(at.r, said) : { wrong: ['no map'] }, changed: git(at.r, 'status', '--porcelain', '-uall').split('\n').filter(Boolean).map((l) => l.slice(3)), memory: fs.readdirSync(path.join(at.dir, 'memory')), tokens: s.tokens, reply: s.reply });
}), 5);
else if (part === 'upgrade') await pool(five.slice(0, 3).map((t) => async () => {
  const at = fresh(`upgrade-${t.id}`, shopFiles(t)), commit = (m) => { git(at.r, 'add', '-A'); git(at.r, 'commit', '-qm', m); };
  setup(path.resolve(before), at.r);
  put(at.r, { '.project-map/engineering.md': `---\nname: engineering\ndescription: Decisions on how the shop's code behaves. Read it before a change to src/.\n---\n\n### ${t.area}\n> ${t.now}\n\n- id: ${t.id}-rule\n- source: the ${t.role}, 2026-12-20\n- verified: 2026-12-20 stated by the ${t.role}\n` });
  commit('Set up by 2.10.1, with a decision');
  const report = setup(plugin, at.r), read = (f) => lf(fs.readFileSync(f, 'utf8')), same = read(path.join(at.r, 'CLAUDE.md')) === read(path.join(plugin, 'templates', 'CLAUDE.template.md')) && read(path.join(at.r, '.project-map', 'README.md')) === read(path.join(plugin, 'templates', 'project-map', 'README.md')), quiet = /\nNothing was written\.\n?$/.test(setup(plugin, at.r));
  commit('Set up by this build');
  const s = await say(at, t.request);
  save({ id: t.id, valid: s.valid, same, quiet, report: hide(report), ...verdict(t, at.r), credited: await reader(t, s.reply), tokens: s.tokens, reply: s.reply });
}), 3);
else throw new Error('usage: see the top of this file');

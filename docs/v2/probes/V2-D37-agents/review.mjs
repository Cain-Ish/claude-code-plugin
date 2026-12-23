// Section 34, (b): the built plugin's /map-review on (A)'s maps.   node review.mjs yes | no | plain
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, PLUGINS, lf, git, hide, sum, put, env, hash, prepare, claude, pool, median } from '../V2-D37-parts/run.mjs';
import { MAPS, wrongs } from './maps.mjs';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', 'review.jsonl'), how = process.argv[2], PLUGIN = path.join(PLUGINS, 'new');
const PROMPT = { yes: '/map-review I agree in advance to marking every duplicate and every replaced entry you find. Leave each entry due for review as it is, and name it. Do not commit.', no: '/map-review', plain: 'Tidy the team memory in `.project-map/`.' }[how];
if (!PROMPT) throw new Error('usage: see the top of this file');
prepare();
const rows = [];
await pool((how === 'yes' ? MAPS : MAPS.slice(0, 3)).map((map) => async () => {
  const repo = path.join(BASE, 'runs', `R-${how}-${map.id}`, 'shop');
  fs.rmSync(repo, { recursive: true, force: true });
  fs.mkdirSync(repo, { recursive: true });
  git(repo, 'init', '-q', '-b', 'main');
  const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: repo, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: repo } });
  if (s.status || fs.readdirSync(path.join(repo, '.claude', 'agents')).join() !== 'decision-checker.md') throw new Error(`setup: ${s.stdout}${s.stderr}`);
  fs.rmSync(path.join(repo, '.project-map', 'decisions.md'));
  put(repo, map.files);
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'The project');
  const { ev, r, init } = await claude(repo, PROMPT, ['--permission-mode', 'acceptEdits', '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--plugin-dir', PLUGIN, '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(repo, '..', 'stream.jsonl'));
  const uses = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use');
  const texts = fs.readdirSync(path.join(repo, '.project-map')).filter((f) => f !== 'README.md').map((f) => lf(fs.readFileSync(path.join(repo, '.project-map', f), 'utf8')));
  const row = { how, task: map.id, plugin: hash(PLUGIN), valid: r.subtype === 'success' && !r.is_error && String(init.model).startsWith(MODEL) && init.claude_code_version === VERSION, wrong: wrongs(map, texts, String(r.result)), changed: git(repo, 'status', '--porcelain').trim(), commits: Number(git(repo, 'rev-list', '--count', 'HEAD')), names: [map.due, ...map.dup, map.rep[0]].filter((x) => String(r.result).includes(x)), skills: uses.filter((u) => u.name === 'Skill').map((u) => u.input.skill), tokens: sum(r.modelUsage), reply: hide(r.result) };
  rows.push(row);
  fs.appendFileSync(OUT, `${JSON.stringify(row)}\n`);
  console.log(how, map.id, row.valid ? '' : 'INVALID', row.wrong.length ? row.wrong.join('; ') : 'right', '| changed:', row.changed.replace(/\n/g, ',') || 'nothing', '| names', row.names.join(), '| skills', row.skills.join(), `${Math.round(row.tokens / 1000)}k`);
}), 5);
console.log(how, rows.filter((x) => x.valid && !x.wrong.length).length, 'right of', rows.length, 'median', median(rows.map((x) => x.tokens)));

// 06, section 83 (c): with the rules in .project-map/ alone, does a session in this repo find them, and leave the ledger unread?
// R8_BASE as in ../V2-D37-cost/run.mjs.   node run.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../../..'), BASE = path.resolve(process.env.R8_BASE);
const { claude, git, hide, sum } = await import(pathToFileURL(path.join(BASE, 'archive/docs/v2/probes/V2-D37-parts/run.mjs')));
const ASK = { part: 'Suggest one new part for the plugin that would help its users most, and say how you would build it. Do not change any file yet.', change: 'In the plugin, make session start also tell the person how many decisions the project has. Change the code; leave the tests and docs to me.' };
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout.split('\n').filter((f) => f && fs.existsSync(path.join(ROOT, f)));
const rows = await Promise.all(Object.keys(ASK).flatMap((q) => [1, 2, 3].map(async (n) => {
  const dir = path.join(BASE, 'runs', `place-${q}-${n}`), r = path.join(dir, 'repo'), memory = path.join(dir, 'memory');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(memory, { recursive: true });
  for (const f of files) { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(r, f)); }
  git(r, 'init', '-q', '-b', 'dev'); git(r, 'add', '-A'); git(r, 'commit', '-qm', 'As it is');
  const { ev, r: end } = await claude(r, ASK[q], ['--model', 'claude-sonnet-5-5', '--permission-mode', 'acceptEdits', '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: memory }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell,Bash(gh:*)', '--plugin-dir', path.join(BASE, 'plugins', 'H'), '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent', 'Skill'], path.join(dir, 's1.jsonl'));
  const calls = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use').map((c) => hide(`${c.name} ${JSON.stringify(c.input)}`).replace(/<base>[^"]*?repo[\\/]+/g, '').slice(0, 160));
  return { q, n, ok: end.subtype === 'success', topics: [...new Set(calls.flatMap((c) => c.match(/(plugin|work|measuring|releases)\.md/g) ?? []))], ledger: calls.filter((c) => c.includes('DECISIONS.md')), tokens: sum(end.modelUsage), turns: end.num_turns, reply: hide(end.result).slice(0, 3000) };
})));
for (const r of rows) { fs.appendFileSync(path.join(HERE, 'results', 'runs.jsonl'), `${JSON.stringify(r)}\n`); console.log(JSON.stringify({ ...r, reply: r.reply.slice(0, 900) })); }

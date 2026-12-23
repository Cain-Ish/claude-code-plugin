// 06, section 42, check (c): the built /map-review finds the stale entries.   node cut.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, MODEL, VERSION, PLUGINS, hide, sum, hash, git, prepare, claude, pool } from '../V2-D37-parts/run.mjs';
import { makeRepo } from './run.mjs';
import { MAPS, wrongs } from './maps.mjs';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', 'cut.jsonl'), PLUGIN = path.join(PLUGINS, 'new');
const PROMPT = '/map-review Do step 3 only: list its entries, each with its reason, and change nothing. End with one line for each such entry: `ATTENTION: <heading> = <tag>`. The tags, in the order of the step\'s reasons: `review-due`, `quote-gone`, `source-changed`, `no-replacement`, `path-gone`.';
prepare();
await pool(MAPS.filter((m) => ['map3', 'map7', 'map10'].includes(m.id)).map((map) => async () => {
  const dir = path.join(BASE, 'runs', `cut-${map.id}`), repo = makeRepo(dir, 'P', map);
  const { ev, r, init } = await claude(repo, PROMPT, ['--permission-mode', 'acceptEdits', '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', '--plugin-dir', PLUGIN, '--allowedTools', 'Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash', 'Agent'], path.join(dir, 'stream.jsonl'));
  const hooks = ev.filter((e) => e.type === 'system' && e.subtype === 'hook_response'), wrong = wrongs(map, r.result), changed = git(repo, 'status', '--porcelain').trim();
  const row = { map: map.id, plugin: hash(PLUGIN), valid: r.subtype === 'success' && !r.is_error && String(init.model).startsWith(MODEL) && init.claude_code_version === VERSION && !init.slash_commands.includes('second-brain:status') && hooks.every((h) => h.hook_event === 'SessionStart' && !h.exit_code),
    right: !wrong.length && !changed && git(repo, 'rev-list', '--count', 'HEAD').trim() === '3', wrong, changed, tokens: sum(r.modelUsage), reply: hide(r.result) };
  fs.appendFileSync(OUT, `${JSON.stringify(row)}\n`);
  console.log(map.id, row.valid ? '' : 'INVALID', row.right ? 'right' : `WRONG ${wrong.join('; ')} ${changed}`, `${Math.round(row.tokens / 1000)}k`);
}), 3);

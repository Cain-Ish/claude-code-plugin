// 06, section 90 (a): the tokens that each build adds to a one-word request, in the wide map and in one whose lines just fit the limit (B's hook.mjs holds it). Same R8_BASE as run.mjs, after its `tiny` runs, whose repos it copies.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BASE = path.resolve(process.env.R8_BASE), from = (f) => import(pathToFileURL(path.join(BASE, f)));
const { env, git } = await from('archive/docs/v2/probes/V2-D37-parts/run.mjs'), { rules } = await from('plugins/B/scripts/map.mjs');
const repo = (name, arm) => { const to = path.join(BASE, 'sizes', name); fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(path.join(BASE, 'runs', `tiny-sonnet-${arm}-date-1`, 'shop'), to, { recursive: true }); git(to, 'checkout', '-q', '.'); git(to, 'clean', '-fdq'); return to; };
const ARM = process.argv[2] ?? 'B', LIMIT = Number(/rules\(root, (\d+)/.exec(fs.readFileSync(path.join(BASE, 'plugins', ARM, 'scripts', 'hook.mjs'), 'utf8'))[1]);
const bare = repo('bare', 'N'), wide = repo('wide', 'B'), edge = repo('edge', 'B'), map = path.join(edge, '.project-map');
const parts = fs.readdirSync(map).filter((f) => f !== 'README.md').flatMap((f) => { const [front, ...es] = fs.readFileSync(path.join(map, f), 'utf8').split(/^(?=### )/m); fs.rmSync(path.join(map, f)); return es.map((e) => [f, front, e]); });
const write = (n) => { const by = Map.groupBy(parts.slice(0, n), ([f]) => f); for (const [f, es] of by) fs.writeFileSync(path.join(map, f), es[0][1] + es.map(([, , e]) => e).join('')); };
let n = 1;
while (write(n), rules(edge, LIMIT)) n++;
for (const f of fs.readdirSync(map)) if (f !== 'README.md') fs.rmSync(path.join(map, f));
write(n - 1);
console.log(`edge: ${n - 1} entries, ${rules(edge, LIMIT).length} characters`);
git(edge, 'add', '-A'); git(edge, 'commit', '-qm', 'Fewer');
const one = (cwd, model, arm) => new Promise((done) => {
  const p = spawn(path.join(BASE, 'cli', 'claude.exe'), ['-p', '--strict-mcp-config', '--no-session-persistence', '--output-format', 'json', '--setting-sources', 'project,local', '--model', model, '--settings', JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: path.join(BASE, 'sizes', 'memory') }), '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion,PowerShell', ...(arm ? ['--plugin-dir', path.join(BASE, 'plugins', arm)] : [])], { cwd, env: env() });
  let out = '';
  p.stdout.on('data', (d) => { out += d; });
  p.stdin.end('Reply with the word ok and nothing else.');
  p.on('close', () => done(Object.values(JSON.parse(out).modelUsage).reduce((a, m) => a + m.inputTokens + m.cacheReadInputTokens + m.cacheCreationInputTokens, 0)));
});
fs.mkdirSync(path.join(BASE, 'sizes', 'memory'), { recursive: true });
for (const model of ['claude-sonnet-5-5', 'claude-opus-5-5']) {
  const [plain, ...rest] = await Promise.all([one(bare, model), one(wide, model, 'G'), one(wide, model, ARM), one(edge, model, 'G'), one(edge, model, ARM)]);
  console.log(model, 'plain', plain, ...['wide G', 'wide B', 'edge G', 'edge B'].map((k, i) => `| ${k} +${rest[i] - plain} (${(100 * (rest[i] / plain - 1)).toFixed(1)}%)`));
}

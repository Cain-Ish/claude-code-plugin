// stands in for `claude` in a session an arm starts itself: the pinned CLI and model, no outer session's variables, and one log line per session.
// It is copied beside wrapper.json, { claude, model, log }.
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const { claude, model, log } = JSON.parse(fs.readFileSync(new URL('./wrapper.json', import.meta.url), 'utf8'));
const given = process.argv.slice(2), args = [], env = { ...process.env };
for (const k of Object.keys(env)) if (/^CLAUDE/i.test(k)) delete env[k];
let format = 'text';
for (let i = 0; i < given.length; i++) {
  const [flag, value] = given[i].split(/=(.*)/s);
  if (flag !== '--model' && flag !== '--output-format') { args.push(given[i]); continue; }
  const v = value ?? given[++i];
  if (flag === '--output-format') format = v;
}
const note = (o) => fs.appendFileSync(log, `${JSON.stringify({ id: process.pid, ...o })}\n`);
if (!given.some((a) => a === '-p' || a === '--print')) {
  note({ other: given.slice(0, 3).join(' ').slice(0, 80) });
  spawn(claude, given, { env, stdio: 'inherit' }).on('close', (c) => { process.exitCode = c ?? 1; });
} else {
  note({ start: true });
  const p = spawn(claude, ['--model', model, '--setting-sources', 'project,local', '--strict-mcp-config', ...args, '--output-format', format === 'text' ? 'json' : format], { env, stdio: ['inherit', 'pipe', 'inherit'] });
  let out = '';
  p.stdout.setEncoding('utf8').on('data', (d) => { out += d; if (format !== 'text') process.stdout.write(d); });
  p.on('close', (code) => {
    let all = [];
    try { all = [JSON.parse(out)].flat(); } catch { all = out.split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }); }
    const r = all.findLast((e) => e?.type === 'result');
    note({ end: true, code, usage: r?.modelUsage ?? null, usd: r?.total_cost_usd ?? 0, error: !r || r.is_error ? String(r?.result ?? r?.subtype ?? 'no result').slice(0, 200) : null });
    if (format === 'text') process.stdout.write(r ? `${r.result ?? ''}\n` : out);
    process.exitCode = code ?? 1;
  });
}

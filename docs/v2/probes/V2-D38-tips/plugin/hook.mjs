import fs from 'node:fs';
import path from 'node:path';

let input = {};
try { input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch {}
const cwd = input.cwd || process.cwd();
const dir = process.env.D38_PROJECTS || (input.transcript_path ? path.dirname(input.transcript_path) : '');

const catalog = [];
const mapDir = path.join(cwd, '.project-map');
for (const f of fs.existsSync(mapDir) ? fs.readdirSync(mapDir).filter((n) => n.endsWith('.md')) : []) {
  let head = '';
  for (const line of fs.readFileSync(path.join(mapDir, f), 'utf8').split(/\r?\n/)) {
    if (line.startsWith('### ')) head = line.slice(4).trim();
    else if (line.startsWith('> ') && head) { catalog.push(`- ${head}: ${line.slice(2).trim()} (.project-map/${f})`); head = ''; }
  }
}

const seen = new Map();
const files = dir && fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith('.jsonl')) : [];
for (const f of files) {
  const here = new Set();
  for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
    let r;
    try { r = JSON.parse(line); } catch { continue; }
    const c = r.message?.content;
    if (r.type === 'user' && typeof c === 'string') here.add(`request: ${c.toLowerCase().replace(/[^\p{L}\p{N}\s/]/gu, '').replace(/\s+/g, ' ').trim()}`);
    if (r.type === 'assistant' && Array.isArray(c)) {
      for (const u of c) if (u.type === 'tool_use' && u.name === 'Bash' && u.input?.command) here.add(`command: ${u.input.command.replace(/\s+/g, ' ').trim()}`);
    }
  }
  for (const k of here) seen.set(k, (seen.get(k) || 0) + 1);
}
const digest = [...seen].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 10)
  .map(([k, n]) => `- \`${k}\`: in ${n} of the last ${files.length} sessions`);

const text = [
  "This repo's recorded decisions (.project-map/):", ...(catalog.length ? catalog : ['- none']),
  '', "Patterns repeated across this repo's past sessions:", ...(digest.length ? digest : ['- none']),
].join('\n');
if (process.env.D38_LOG) fs.appendFileSync(process.env.D38_LOG, JSON.stringify({ bytes: Buffer.byteLength(text), catalog: catalog.length, digest: digest.length, sessions: files.length }) + '\n');
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text } }));

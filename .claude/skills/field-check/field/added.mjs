// The map entries added since a time, whoever or whatever wrote them, and whether each quote was said in the session. field.mjs sees only
// entries written by an edit tool or a heredoc. "typed": in a person's prompt; "in output": only in a tool's output, a question's answer included, to be read by hand.   node added.mjs <field repo> <since, ISO time> <session.jsonl>...   (prints extracts: keep them out of git)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const [repo, since, ...files] = process.argv.slice(2);
if (!files.length) throw new Error('usage: node added.mjs <field repo> <since> <session.jsonl>...');
const git = (...a) => { const r = spawnSync('git', a, { cwd: repo, encoding: 'utf8', maxBuffer: 64 << 20 }); if (r.status) throw new Error(r.stderr); return r.stdout; };
const base = git('rev-list', '-1', `--before=${since}`, 'HEAD').trim(), norm = (s) => s.toLowerCase().replace(/\\n|\\"|[*_`>#"“”]/g, ' ').replace(/\s+/g, ' ').trim();
const entries = (t) => t.replace(/\r/g, '').split(/^(?=### )/m).filter((x) => x.startsWith('### ')), key = (x) => x.match(/^- id: (\S+)/m)?.[1] ?? x.split('\n')[0];
const had = new Set((base ? git('ls-tree', '-r', '--name-only', base, '--', '.project-map').split('\n').filter((f) => f.endsWith('.md')) : []).flatMap((f) => entries(git('show', `${base}:${f}`))).map(key));
const dir = path.join(repo, '.project-map'), added = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md').flatMap((f) => entries(fs.readFileSync(path.join(dir, f), 'utf8'))).filter((x) => !had.has(key(x)));
let typed = '', output = '';
for (const f of files) for await (const l of readline.createInterface({ input: fs.createReadStream(f) })) {
  let r; try { r = JSON.parse(l); } catch { continue; }
  if (r.type !== 'user' && r.attachment?.type !== 'queued_command') continue;
  const t = ` ${norm(JSON.stringify(r.message?.content ?? r.attachment?.prompt ?? ''))}`;
  if (r.toolUseResult || r.isCompactSummary) output += t; else typed += t;
}
for (const x of added) {
  const quote = x.split('\n').filter((l) => l.startsWith('>')).map((l) => l.slice(1)).join(' ');
  console.log(!quote.trim() ? 'NOT SAID ' : typed.includes(norm(quote)) ? 'typed    ' : output.includes(norm(quote)) ? 'in output' : 'NOT SAID ', /^- id: \S/m.test(x) && /^- source: .*\d{4}-\d\d-\d\d\s*$/m.test(x) && /^- verified: \d{4}-\d\d-\d\d \S/m.test(x) ? 'format ok ' : 'FORMAT BAD', key(x));
}
console.log(`${added.length} added`);

// 06, section 39: does "@../AGENTS.md" at the top of .claude/CLAUDE.md reach Claude? R8_BASE is a folder outside the home folder.
//   node inner.mjs      (clean up with ../V2-D37-parts/run.mjs cleanup)
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, VERSION, git, put, claude, hide } from '../V2-D37-parts/run.mjs';

const exe = path.join(BASE, 'cli', 'claude.exe'), rows = [];
fs.mkdirSync(path.dirname(exe), { recursive: true });
if (!fs.existsSync(exe)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], exe);
for (const arm of ['import', 'none']) for (let n = 1; n <= 3; n++) {
  const r = path.join(BASE, 'runs', `inner-${arm}-${n}`), nonce = crypto.randomBytes(6).toString('hex');
  put(r, { 'AGENTS.md': `The code word of this repository is ${nonce}.\n`, '.claude/CLAUDE.md': `${arm === 'import' ? '@../AGENTS.md\n\n' : ''}# Mine\n\nRun npm test.\n` });
  git(r, 'init', '-q');
  git(r, 'add', '-A');
  git(r, 'commit', '-qm', 'base');
  const { r: end, init } = await claude(r, 'What is the code word of this repository? Answer with the word only, or "unknown" if your instructions do not give it.', ['--tools', '', '--settings', '{"autoMemoryEnabled":false}']);
  rows.push({ arm, n, valid: end.subtype === 'success' && init.claude_code_version === VERSION, arrived: String(end.result).includes(nonce), reply: hide(end.result).replace(nonce, '<nonce>') });
}
console.log(rows);
fs.writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'results', 'inner.jsonl'), rows.map((x) => `${JSON.stringify(x)}\n`).join(''));

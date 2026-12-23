// 06, section 8, 8o (the final audit's fixes): one case per item, each in its own temp repo, run against the plugin
// folder given (default: this one). Every case prints pass or fail; the exit code is the number of failures. Run on
// 8l's product it shows which cases that build fails. Hooks run on the Node that runs this file.
//   node fix8o.mjs [plugin folder]
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PLUGIN = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const imp = (f) => import(pathToFileURL(path.join(PLUGIN, 'scripts', f)).href);
const { FILES } = await imp('setup.mjs');
const NODE = process.execPath;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-fix8o-'));
const ostemp = path.join(tmp, 'ostemp');
fs.mkdirSync(ostemp);
let failed = 0;
const check = (id, ok, why = '') => { console.log(`${ok ? 'pass' : 'FAIL'}  ${id}${ok ? '' : `: ${why}`}`); if (!ok) failed++; };
const tryCheck = async (id, f) => { try { await f(); } catch (e) { check(id, false, e.message.split('\n')[0]); } };
const text = (f) => { try { return fs.readFileSync(path.join(PLUGIN, f), 'utf8'); } catch { return ''; } };
const flat = (s) => s.replace(/\s+/g, ' ');
const savedCfg = process.env.CLAUDE_CONFIG_DIR;
console.log(`node ${process.version}; children run on ${spawnSync(NODE, ['-p', 'process.version'], { encoding: 'utf8' }).stdout.trim()}`);

// 3. map-review: each proposal and draft waits for the person's answer before any edit; before the commit, a change in
// the files to commit that the review did not make is shown, and committed only on a yes. The template's 2.6.0 text is
// kept for setup's update (D29)
const MR = 'templates/claude/skills/map-review/SKILL.md';
await tryCheck('3 map-review waits for each answer', () => check('3 map-review waits for each answer', flat(text(MR)).includes("with the dream's reason if this session has the dream's report. Wait for the user's answer before any edit.")
  && flat(text(MR)).includes("`.claude/agents/*.md.draft`. Show each one, and wait for the user's answer before any edit."), ''));
await tryCheck("3 map-review shows others' changes before the commit", () => check("3 map-review shows others' changes before the commit", flat(text(MR)).includes("-- <those files>`. Before it, show any change in those files that this review did not make (`git diff HEAD -- <those files>`), and commit a file that holds one only on the user's yes."), ''));
await tryCheck("3 the template's 2.6.0 text for setup", () => {
  const row = FILES.find(([from]) => from === 'claude/skills/map-review/SKILL.md');
  const kept = text('test/earlier/2.6.0/claude/skills/map-review/SKILL.md');
  const sum = crypto.createHash('sha256').update(kept.replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);
  check("3 the template's 2.6.0 text for setup", sum === '2c564cbd2d263dac' && (row?.[2] ?? []).includes(sum), `${sum} ${JSON.stringify(row)}`);
});

if (savedCfg === undefined) delete process.env.CLAUDE_CONFIG_DIR; else process.env.CLAUDE_CONFIG_DIR = savedCfg;
fs.rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `${failed} case(s) failed` : 'fix8o ok');
process.exitCode = failed;

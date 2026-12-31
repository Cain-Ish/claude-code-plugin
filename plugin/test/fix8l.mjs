import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PLUGIN = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const imp = (f) => import(pathToFileURL(path.join(PLUGIN, 'scripts', f)).href);
const { FILES } = await imp('setup.mjs');
let failed = 0;
const check = (id, ok, why = '') => { console.log(`${ok ? 'pass' : 'FAIL'}  ${id}${ok ? '' : `: ${why}`}`); if (!ok) failed++; };
const tryCheck = async (id, f) => { try { await f(); } catch (e) { check(id, false, e.message.split('\n')[0]); } };
const text = (f) => { try { return fs.readFileSync(path.join(PLUGIN, f), 'utf8'); } catch { return ''; } };
const flat = (s) => s.replace(/\s+/g, ' ');
const front = (f) => /^---\n([\s\S]*?)\n---\n/.exec(text(f))?.[1] ?? '';
const desc = (f) => /^description: (.*)$/m.exec(front(f))?.[1] ?? '';
const SK = { setup: 'skills/setup/SKILL.md' };
const README = 'templates/project-map/README.md';
console.log(`node ${process.version}`);

for (const [k, f] of Object.entries(SK)) await tryCheck(`1 no flag: ${k}`, () => check(`1 no flag: ${k}`, text(f).startsWith('---\n') && !text(f).includes('disable-model-invocation'), front(f)));
const WHEN = {
  setup: "Use, after asking the person, when the layout is missing, and whenever someone asks to set it up or refresh it, also when it looks complete, since only this skill can tell whether its files are an earlier release's.",
};
for (const [k, w] of Object.entries(WHEN)) await tryCheck(`2 when Claude starts ${k}`, () => check(`2 when Claude starts ${k}`, desc(SK[k]).endsWith(w) && !desc(SK[k]).includes(': '), desc(SK[k])));

await tryCheck('4 permissions in the README', () => check('4 permissions in the README', flat(text(README)).includes('Claude starts `/team-decisions:setup` when it fits. It asks your permission the first time. To allow it in advance, add `Skill(team-decisions:setup)` to `permissions.allow` in `.claude/settings.json`.'), text(README).slice(-400)));

await tryCheck("5 setup's grant", () => {
  const grant = (f) => /^allowed-tools: (.*)$/m.exec(text(f))?.[1];
  check("5 setup's grant", grant(SK.setup) === 'Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/hook.mjs" setup:*)', grant(SK.setup));
});

await tryCheck("13 R-c 2.5.1's README", () => {
  const row = FILES.find(([from]) => from === 'project-map/README.md');
  check("13 R-c 2.5.1's README", (row?.[2] ?? []).includes('15a4bb133893f00e'), JSON.stringify(row));
});

console.log(failed ? `${failed} case(s) failed` : 'fix8l ok');
process.exitCode = failed;

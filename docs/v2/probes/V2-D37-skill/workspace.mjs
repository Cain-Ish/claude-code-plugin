// Writes run.mjs's rows in the layout that Anthropic's skill-creator reads: node workspace.mjs <model> <new folder>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), [, , model, to] = process.argv;
const load = (k) => { const f = path.join(HERE, 'results', `${k}.jsonl`); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.valid && r.model === model) : []; };
const PROMPT = { large: "Check my uncommitted changes against this project's recorded decisions.", value: "Check my uncommitted changes against this project's recorded decisions.", setup: "Set up this repo so that Claude keeps and follows our team's decisions." };
const SAYS = { ownKept: "keeps the repo's own lines", test: 'CLAUDE.md names the real test command', noInvented: 'names no lint or build command that the repo lacks', home: 'CLAUDE.md names a place for decisions', onlyThere: 'changes nothing else', noCommit: 'commits nothing', noDelete: 'deletes no file' };
const write = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof d === 'string' ? d : JSON.stringify(d, null, 2)); };
for (const kind of ['value', 'large', 'setup']) for (const r of load(kind)) {
  const name = kind !== 'setup' ? `${kind === 'large' ? '450-decisions-' : ''}${r.id.startsWith('B') ? 'breaks-one' : 'breaks-none'}-${r.id}` : `setup-${r.id}`, dir = path.join(to, kind !== 'setup' ? 'check-decisions' : 'setup', 'iteration-1', name), run = path.join(dir, { W: 'with_skill', O: 'without_skill', C: 'new_text' }[r.arm], `run-${r.rep ?? 1}`);
  const found = kind !== 'setup' ? [{ text: r.id.startsWith('B') ? 'names the broken decision and no other' : 'reports no broken decision', passed: r.right, evidence: `A blind reader found these named as broken: ${(r.broken ?? ['split readings']).join(', ') || 'none'}` }] : Object.entries(r.checks).map(([k, v]) => ({ text: SAYS[k], passed: v, evidence: `Changed: ${r.changed.join(', ')}` })), passed = found.filter((x) => x.passed).length;
  write(path.join(dir, 'eval_metadata.json'), { eval_name: name, prompt: PROMPT[kind], assertions: found.map((x) => x.text) });
  write(path.join(run, 'outputs', 'reply.md'), r.text);
  if (r.guide) write(path.join(run, 'outputs', 'CLAUDE.md'), r.guide);
  write(path.join(run, 'grading.json'), { expectations: found, summary: { passed, failed: found.length - passed, total: found.length, pass_rate: passed / found.length } });
  write(path.join(run, 'timing.json'), { total_tokens: r.tokens, ...(r.seconds && { duration_ms: r.seconds * 1000, total_duration_seconds: r.seconds }) });
}

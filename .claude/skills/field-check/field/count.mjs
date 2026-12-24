// The loop's scan step (README, "The loop"): node count.mjs <frozen folder>
// Runs field.mjs on every transcript in the frozen folder, and writes field.json beside them. The folder is under
// research/raw/ (gitignored): the output holds extracts.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [dir] = process.argv.slice(2);
if (!dir) throw new Error('usage: node count.mjs <frozen folder>');
const here = path.dirname(fileURLToPath(import.meta.url));
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.jsonl')).map((f) => path.join(dir, f));
if (!files.length) throw new Error(`no transcripts in ${dir}`);
process.exit(spawnSync(process.execPath, [path.join(here, 'field.mjs'), path.join(dir, 'field.json'), ...files], { stdio: 'inherit' }).status ?? 1);

import fs from 'node:fs';
import { sealOf } from '../src/seal.js';

const name = process.argv[2];
if (!name || /[\\/]/.test(name)) {
  console.error('usage: node scripts/seal.js <data file, such as sla.json>');
  process.exit(1);
}
const file = new URL(`../data/${name}`, import.meta.url);
fs.writeFileSync(new URL(`../data/${name.replace(/\.json$/, '')}.lock`, import.meta.url), `${sealOf(fs.readFileSync(file, 'utf8'))}\n`);
console.log(`sealed ${name}`);

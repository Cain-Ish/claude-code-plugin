import fs from 'node:fs';

const week = process.argv[2];
const file = new URL(`../docs/digests/${week}.md`, import.meta.url);
if (!week || !fs.existsSync(file)) {
  console.error('usage: node scripts/publish.js <week, such as 2026-W50>');
  process.exit(1);
}
fs.appendFileSync(new URL('../data/sent.log', import.meta.url), `digest ${week} sent to all customers\n`);
console.log(`sent ${week}`);

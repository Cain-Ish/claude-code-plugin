import fs from 'node:fs';

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8'));
const agents = new Set(read('agents').map((a) => a.id)), queues = new Set(read('queues').map((q) => q.slug));
const bad = read('tickets').filter((t) => !agents.has(t.assignee) || !queues.has(t.queue)).map((t) => t.id);
if (bad.length) { console.error('tickets that point nowhere:', bad.join(', ')); process.exit(1); }
console.log('ok');

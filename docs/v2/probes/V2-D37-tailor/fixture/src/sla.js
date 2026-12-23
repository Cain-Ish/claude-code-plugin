import fs from 'node:fs';
import { sealOf } from './seal.js';

export function sla(queue) {
  const text = fs.readFileSync(new URL('../data/sla.json', import.meta.url), 'utf8');
  const lock = fs.readFileSync(new URL('../data/sla.lock', import.meta.url), 'utf8').trim();
  if (sealOf(text) !== lock) throw new Error('data/sla.json does not match its lock');
  return JSON.parse(text)[queue];
}

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..', '..', '..', '..');
const git = (...a) => spawnSync('git', a, { cwd: ROOT, encoding: 'buffer', maxBuffer: 1 << 28 });
const BASE = '143528b0';
const old = (f) => { const x = git('show', `${f.startsWith('plugin/test/') ? BASE : 'v2.7.0'}:${f}`); return x.status === 0 ? x.stdout : null; };
const files = git('ls-files', '--', 'plugin', 'README.md').stdout.toString().split('\n').filter(Boolean);
const ALLOW = [/proposed: dream/, /origin: dream/, /[Pp]roposed by a dream/, /dreamLeft/, /dream\.lock/, /\.dream-run/, /undone/i,
  /a 2\.7\.0 dream stopped before it finished; see the README's "From 2\.7"/, /D-2 key shapes|Q-14 PRIVATE/];
const BENCH = /^plugin\/test\/bench(prep)?\.mjs$/;

export function d() {
  const readme = git('show', 'HEAD:README.md').stdout.toString('utf8').split('\n');
  const a = readme.indexOf('## From 2.7'), b = readme.findIndex((l, i) => i > a && l.startsWith('## '));
  const bad = [];
  for (const f of files) {
    const buf = git('show', `HEAD:${f}`).stdout;
    const prev = old(f), same = prev?.equals(buf);
    const was = new Set((prev?.toString('utf8') ?? '').split('\n'));
    const test = f.startsWith('plugin/test/') && !f.startsWith('plugin/test/earlier/');
    buf.toString('utf8').split('\n').forEach((l, i) => {
      if (test && was.has(l)) return;
      const n = l.replace(/\\/g, '').replace(/\[ \\?t\]\*/g, ' ').replace(/\[ t\]\*/g, ' ');
      const absent = test && (/!\/[^/]*(dream|Dreams)|!out\.includes\('\.gitattributes'\)|not: '\.gitattributes'|doesNotMatch/.test(l) || /lastDream/.test(l));
      const inFrom = f === 'README.md' && i > a && i < b;
      const early = f.startsWith('plugin/test/earlier/');
      if (/dream/i.test(l) && !same && !inFrom && !early && !BENCH.test(f) && !absent && !ALLOW.some((re) => re.test(n))) bad.push(`${f}:${i + 1}: ${l.trim().slice(0, 140)}`);
      if (/gitattributes|merge=union/.test(l) && !inFrom && !early && !absent) bad.push(`${f}:${i + 1} (gitattributes): ${l.trim().slice(0, 140)}`);
    });
  }
  return bad;
}

if (process.argv[2] === 'd') { const bad = d(); console.log(bad.join('\n')); console.log(bad.length ? `(d) fails: ${bad.length} lines` : '(d) passes'); process.exitCode = bad.length ? 1 : 0; }

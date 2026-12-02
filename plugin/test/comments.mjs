import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BASELINE = path.join(ROOT, 'plugin', 'test', 'comments-baseline.json');
const EXCLUDE = /^docs\/v2\/probes\//;
const JS = /\.(mjs|cjs|js|ts)$/;
const HASH = /\.(ya?ml|sh)$/;

const REGEX_BEFORE = /(^|[(,=:[!&|?{};+\-*%<>~^]|\b(return|typeof|case|do|else|in|of|void|yield|await|throw|new|delete))\s*$/;

export function jsComments(src) {
  const out = [];
  const mask = new Uint8Array(src.length);
  const stack = [];
  let i = 0;
  let code = '';
  const lineAt = (k) => src.slice(0, k).split('\n').length;
  const lit = (from, to) => mask.fill(1, from, Math.min(to, src.length));
  if (src.startsWith('#!')) i = src.indexOf('\n') === -1 ? src.length : src.indexOf('\n');
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') {
      const end = src.indexOf('\n', i) === -1 ? src.length : src.indexOf('\n', i);
      out.push({ start: lineAt(i), end: lineAt(i), text: src.slice(i, end), from: i, to: end });
      i = end;
      continue;
    }
    if (c === '/' && n === '*') {
      const close = src.indexOf('*/', i + 2);
      const end = close === -1 ? src.length : close + 2;
      out.push({ start: lineAt(i), end: lineAt(end - 1), text: src.slice(i, end), from: i, to: end });
      i = end;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      lit(i, j + 1);
      code += 'x';
      i = j + 1;
      continue;
    }
    if (c === '`' || (c === '}' && stack.at(-1) === 0)) {
      if (c === '}') stack.pop();
      let j = i + 1;
      while (j < src.length && src[j] !== '`' && !(src[j] === '$' && src[j + 1] === '{')) j += src[j] === '\\' ? 2 : 1;
      if (src[j] === '$') { lit(i, j + 2); stack.push(0); i = j + 2; code += '('; } else { lit(i, j + 1); i = j + 1; code += 'x'; }
      continue;
    }
    if (c === '/' && REGEX_BEFORE.test(code.slice(-12))) {
      let j = i + 1;
      let cls = false;
      while (j < src.length && src[j] !== '\n' && (cls || src[j] !== '/')) {
        if (src[j] === '\\') j++;
        else if (src[j] === '[') cls = true;
        else if (src[j] === ']') cls = false;
        j++;
      }
      lit(i, j + 1);
      code += 'x';
      i = j + 1;
      continue;
    }
    if (c === '{' && stack.length) stack[stack.length - 1]++;
    if (c === '}' && stack.length) stack[stack.length - 1]--;
    if (!/\s/.test(c) || c === '\n') code += c === '\n' ? ' ' : c;
    i++;
  }
  out.mask = mask;
  return out;
}

export function hashComments(src, yaml = false) {
  const out = [];
  const mask = new Uint8Array(src.length);
  const lines = src.split('\n');
  let off = 0;
  let q = '';
  let here = null;
  let block = null;
  for (let k = 0; k < lines.length; off += lines[k].length + 1, k++) {
    const l = lines[k];
    const lit = () => mask.fill(1, off, Math.min(off + l.length + 1, src.length));
    if (block && !(l.trim() === '' || l.match(/^ */)[0].length > block.indent)) { block = null; q = ''; here = null; }
    if (block && !block.shell) { lit(); continue; }
    if (here) { lit(); if ((here.dash ? l.trim() : l) === here.word) here = null; continue; }
    const shell = !yaml || !!block;
    if (!shell) q = '';
    let end = l.length;
    for (let j = 0; j < l.length; j++) {
      const c = l[j];
      if (q) {
        mask[off + j] = 1;
        if (c === '\\' && q === '"') { mask[off + j + 1] = 1; j++; } else if (c === q) q = '';
        continue;
      }
      if (c === '\\' && shell) { j++; continue; }
      if (c === '"' || c === "'") { q = c; mask[off + j] = 1; continue; }
      if (c === '#' && (j === 0 || /\s/.test(l[j - 1]))) { out.push({ start: k + 1, end: k + 1, text: l.slice(j), from: off + j, to: off + l.length }); end = j; break; }
    }
    if (q && shell) mask[off + l.length] = 1;
    else q = '';
    const h = shell && l.slice(0, end).match(/<<(-?)\s*['"]?(\w+)['"]?/);
    if (h) here = { word: h[2], dash: h[1] === '-' };
    const m = yaml && !block && l.slice(0, end).match(/^(\s*)(?:-\s+)?([\w-]+):\s*[|>][-+0-9]*\s*$/);
    if (m) block = { indent: m[1].length, shell: m[2] === 'run' };
  }
  out.mask = mask;
  return out;
}

function scan(file) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
  const lines = src.split('\n');
  const found = JS.test(file) ? jsComments(src) : hashComments(src, /\.ya?ml$/.test(file));
  return found.map((c) => {
    const first = lines[c.start - 1];
    const whole = first.trimStart().startsWith(c.text.split('\n')[0].trimStart()) && lines[c.end - 1].trimEnd().endsWith(c.text.split('\n').at(-1).trimEnd());
    return { file, ...c, whole, lines: c.end - c.start + 1 };
  });
}

function files() {
  const r = spawnSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.split('\0').filter((f) => f && !EXCLUDE.test(f) && (JS.test(f) || HASH.test(f)) && fs.existsSync(path.join(ROOT, f)));
}

function selfCheck() {
  const t = (s) => jsComments(s).map((c) => c.text);
  assert.deepEqual(t("const u = 'http://x'; // a"), ['// a']);
  assert.deepEqual(t('const r = /\\/\\/[/]/g; /* b */'), ['/* b */']);
  assert.deepEqual(t('const s = `# h\n// not ${a /* c */} x // y`;'), ['/* c */']);
  assert.deepEqual(t('const s = `${`${"//"}`}`; // d'), ['// d']);
  assert.deepEqual(t('const d = a / b / c; // e'), ['// e']);
  assert.deepEqual(t('#!/usr/bin/env node\nx(); // f'), ['// f']);
  assert.deepEqual(hashComments("run: echo '#x' # g\n# h").map((c) => c.text), ['# g', '# h']);
  const y = (s) => hashComments(s, true).map((c) => c.text);
  assert.deepEqual(y('body: |\n  # heading\n  text\nkey: 1 # i'), ['# i']);
  assert.deepEqual(y('- run: |\n    echo "a\n    # lit"\n    # j\n    cat <<EOF\n    # doc\nEOF\nk: 2'), ['# j']);
  assert.deepEqual(hashComments('echo "a\n# lit"\n# k').map((c) => c.text), ['# k']);
  const same = (a, b, f = 'a.mjs') => stripped(a, f) === stripped(b, f);
  assert.ok(same('a(); // x\n// y\nb();', 'a();\nb();'));
  assert.ok(same('a(); /* note */ b();', 'a(); b();'));
  assert.ok(!same('a(); /* note */ b(1);', 'a(); /* note */ b(2);'));
  assert.ok(!same('const t = `a\n\nb`;', 'const t = `a\nb`;'));
  assert.ok(!same('const t = `a  \nb`;', 'const t = `a\nb`;'));
  assert.ok(!same("const t = 'a  b';", "const t = 'a b';"));
  assert.ok(!same('a(1); // x', 'a(2);'));
  assert.ok(!same('body: |\n  a\n\n  b\n', 'body: |\n  a\n  b\n', 'a.yml'));
  assert.ok(same('a: 1 # x\n\nb: 2\n', 'a: 1\nb: 2\n', 'a.yml'));
}

const count = (cs) => cs.reduce((n, c) => n + c.lines, 0);

export function stripped(src, file) {
  const s = src.replace(/\r\n/g, '\n');
  const js = JS.test(file);
  const cs = js ? jsComments(s) : hashComments(s, /\.ya?ml$/.test(file));
  const cut = new Uint8Array(s.length);
  for (const c of cs) cut.fill(1, c.from, c.to);
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (cut[i] || (js && !cs.mask[i] && (ch === ' ' || ch === '\t'))) { if (js && !/[ \0]$/.test(out)) out += ' '; continue; }
    out += !cs.mask[i] && ch === '\n' ? '\0' : ch;
  }
  return out.split('\0').map((l) => (js ? l.trim() : l.trimEnd())).filter((l) => l !== '').join('\n');
}

function sameCode(rev) {
  const r = spawnSync('git', ['diff', '--name-only', rev, '--'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const changed = files().filter((f) => r.stdout.split('\n').includes(f) && f !== 'plugin/test/comments.mjs');
  const bad = changed.filter((f) => {
    const old = spawnSync('git', ['show', `${rev}:${f}`], { cwd: ROOT, encoding: 'utf8' });
    return old.status !== 0 || stripped(old.stdout, f) !== stripped(fs.readFileSync(path.join(ROOT, f), 'utf8'), f);
  });
  if (bad.length) { console.error(`code changed, not only comments, since ${rev}:\n${bad.join('\n')}`); process.exit(1); }
  console.log(`${changed.length} changed files differ from ${rev} in comments and blank lines only`);
}

function main(arg, rev) {
  selfCheck();
  if (arg === '--same-code') return sameCode(rev);
  const all = files().flatMap(scan);
  const by = {};
  for (const c of all) by[c.file] = (by[c.file] || 0) + c.lines;
  if (arg === '--list') return console.log(JSON.stringify(all, null, 1));
  if (arg === '--estimate') {
    const whole = all.filter((c) => c.whole);
    return console.log(`${all.length} comments, ${count(all)} comment lines in ${Object.keys(by).length} files; deleting all sheds ${count(whole)} whole lines (${all.length - whole.length} trailing comments shed none)`);
  }
  const base = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {};
  if (arg === '--update') {
    const next = {};
    for (const f of Object.keys(by).sort()) if (f in base) next[f] = Math.min(base[f], by[f]);
    else if (!fs.existsSync(BASELINE)) next[f] = by[f];
    fs.writeFileSync(BASELINE, JSON.stringify(next, null, 1) + '\n');
    return main();
  }
  const problems = [];
  for (const [f, n] of Object.entries(by)) if (n > (base[f] || 0)) problems.push(`${f}: ${n} comment lines, the baseline allows ${base[f] || 0}. This codebase has no comments: put the why in docs/v2/DECISIONS.md or 06, or a known limit in an issue`);
  for (const [f, n] of Object.entries(base)) if ((by[f] || 0) < n) problems.push(`${f}: ${by[f] || 0} comment lines, below the baseline's ${n}: run node plugin/test/comments.mjs --update to lock the drop in`);
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log(`comments: ${count(all)} lines in ${Object.keys(by).length} files, at the baseline`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv[2], process.argv[3]);

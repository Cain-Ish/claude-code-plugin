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
  const stack = [];
  let i = 0;
  let line = 1;
  let code = '';
  const lineAt = (k) => src.slice(0, k).split('\n').length;
  if (src.startsWith('#!')) i = src.indexOf('\n') === -1 ? src.length : src.indexOf('\n');
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') {
      const end = src.indexOf('\n', i) === -1 ? src.length : src.indexOf('\n', i);
      out.push({ start: lineAt(i), end: lineAt(i), text: src.slice(i, end) });
      i = end;
      continue;
    }
    if (c === '/' && n === '*') {
      const close = src.indexOf('*/', i + 2);
      const end = close === -1 ? src.length : close + 2;
      out.push({ start: lineAt(i), end: lineAt(end - 1), text: src.slice(i, end) });
      i = end;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      code += 'x';
      i = j + 1;
      continue;
    }
    if (c === '`' || (c === '}' && stack.at(-1) === 0)) {
      if (c === '}') stack.pop();
      let j = i + 1;
      while (j < src.length && src[j] !== '`' && !(src[j] === '$' && src[j + 1] === '{')) j += src[j] === '\\' ? 2 : 1;
      if (src[j] === '$') { stack.push(0); i = j + 2; code += '('; } else { i = j + 1; code += 'x'; }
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
      code += 'x';
      i = j + 1;
      continue;
    }
    if (c === '{' && stack.length) stack[stack.length - 1]++;
    if (c === '}' && stack.length) stack[stack.length - 1]--;
    if (!/\s/.test(c) || c === '\n') code += c === '\n' ? ' ' : c;
    i++;
  }
  return out;
}

export function hashComments(src) {
  const out = [];
  src.split('\n').forEach((l, k) => {
    let q = '';
    for (let j = 0; j < l.length; j++) {
      if (q) { if (l[j] === q) q = ''; continue; }
      if (l[j] === '"' || l[j] === "'") q = l[j];
      else if (l[j] === '#' && (j === 0 || /\s/.test(l[j - 1]))) { out.push({ start: k + 1, end: k + 1, text: l.slice(j) }); break; }
    }
  });
  return out;
}

function scan(file) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
  const lines = src.split('\n');
  const found = JS.test(file) ? jsComments(src) : hashComments(src);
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
}

const count = (cs) => cs.reduce((n, c) => n + c.lines, 0);

export function stripped(src, file) {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  for (const c of (JS.test(file) ? jsComments : hashComments)(lines.join('\n')).reverse()) {
    if (c.start !== c.end) for (let k = c.start; k <= c.end; k++) lines[k - 1] = lines[k - 1].replace(k === c.start ? /\/\*.*$/ : k === c.end ? /^.*\*\// : /^.*$/, '');
    else lines[c.start - 1] = lines[c.start - 1].slice(0, lines[c.start - 1].lastIndexOf(c.text));
  }
  return lines.map((l) => l.trimEnd()).filter((l) => l !== '').join('\n');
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
  assert.equal(stripped('a(); // x\n// y\nb();', 'a.mjs'), stripped('a();\nb();', 'a.mjs'));
  assert.notEqual(stripped('a(1); // x', 'a.mjs'), stripped('a(2);', 'a.mjs'));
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

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..', '..');
const NEW = path.join(REPO, 'plugin');
if (!process.env.B18_BASE) throw new Error('set B18_BASE to a folder outside the home folder');
fs.mkdirSync(process.env.B18_BASE, { recursive: true });
const BASE = fs.mkdtempSync(path.join(path.resolve(process.env.B18_BASE), 'b18-'));
const { INSTRUCTION } = await import(pathToFileURL(path.join(NEW, 'scripts', 'map.mjs')).href);
const env = { ...process.env };
for (const k of ['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_PLUGIN_ROOT', 'CLAUDE_PLUGIN_DATA', 'CLAUDE_PROJECT_DIR']) delete env[k];

const unpack = (ref, dir, sub) => {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  execFileSync('tar', ['-x'], { cwd: dir, input: execFileSync('git', ['-C', REPO, 'archive', '--format=tar', ref, sub], { maxBuffer: 1 << 30 }) });
  return path.join(dir, sub);
};
const g = (r, ...a) => { const x = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd: r, encoding: 'utf8' }); assert.equal(x.status, 0, x.stderr); return x.stdout; };
const setup = (plugin, r) => { const x = spawnSync(process.execPath, [path.join(plugin, 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env, CLAUDE_PROJECT_DIR: r } }); assert.equal(x.status, 0, x.stderr); return x.stdout; };
const start = (plugin, r) => {
  const x = spawnSync(process.execPath, [path.join(plugin, 'scripts', 'hook.mjs'), 'session-start'], { cwd: r, encoding: 'utf8', input: JSON.stringify({ session_id: 'b18', cwd: r, source: 'startup' }), env: { ...env, CLAUDE_PROJECT_DIR: r, CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' } });
  assert.equal(x.status, 0, x.stderr);
  return JSON.parse(x.stdout).hookSpecificOutput.additionalContext;
};
const read = (r, f) => fs.readFileSync(path.join(r, f), 'utf8');

const p270 = unpack('v2.7.0', path.join(BASE, 'p270'), 'plugin');
const p16 = unpack('build-16', path.join(BASE, 'p16'), 'plugin');
const lead = `${INSTRUCTION}\n\n`;

function repo270(name) {
  const r = path.join(BASE, name);
  fs.rmSync(r, { recursive: true, force: true });
  fs.mkdirSync(path.join(r, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(r, 'README.md'), '# app\n');
  fs.writeFileSync(path.join(r, 'docs', 'guide.md'), '# guide\n');
  g(r, 'init', '-q');
  setup(p270, r);
  g(r, 'add', '-A');
  g(r, 'commit', '-qm', 'set up with 2.7.0');
  return r;
}

{
  const r = repo270('d-edited');
  fs.appendFileSync(path.join(r, 'CLAUDE.md'), '\n## Commands\n- npm test\n');
  g(r, 'commit', '-qam', 'edited');
  const before = read(r, 'CLAUDE.md');
  const out = setup(NEW, r);
  assert.equal(read(r, 'CLAUDE.md'), `${before}\n${INSTRUCTION}\n`, '(d) edited: the instruction appended');
  assert.ok(out.includes('CLAUDE.md (the capture instruction)'), out);
  const old = start(p16, r), now = start(NEW, r);
  assert.ok(old.startsWith(lead), '(d) void: build-16 does not send the instruction');
  assert.equal(now, old.slice(lead.length), '(d) edited: session start is build-16\'s less the instruction');
  console.log('(d) edited and committed: ok');
}
{
  const r = repo270('d-unstaged');
  fs.appendFileSync(path.join(r, 'CLAUDE.md'), '\n## Commands\n- npm test\n');
  const before = read(r, 'CLAUDE.md');
  const out = setup(NEW, r);
  assert.equal(read(r, 'CLAUDE.md'), before, '(d) unstaged: CLAUDE.md unchanged');
  assert.ok(out.includes('For you: CLAUDE.md has no capture instruction'), out);
  const old = start(p16, r), now = start(NEW, r);
  assert.ok(old.startsWith(lead), '(d) void: build-16 does not send the instruction');
  assert.equal(now, old, '(d) unstaged: session start is build-16\'s');
  console.log('(d) uncommitted edit: ok');
}
{
  const fixture = unpack('claude/purpose-rethink', path.join(BASE, 'fx'), 'docs/v2/probes/V2-D37-r1/fixture');
  const mk = (name) => { const r = path.join(BASE, name); fs.rmSync(r, { recursive: true, force: true }); fs.cpSync(fixture, r, { recursive: true }); g(r, 'init', '-q'); return r; };
  const f = mk('e-fplus'), n = mk('e-new');
  setup(p16, f);
  fs.appendFileSync(path.join(f, 'CLAUDE.md'), `\n${INSTRUCTION}\n`);
  setup(NEW, n);
  assert.equal(read(n, 'CLAUDE.md'), read(f, 'CLAUDE.md'), '(e) the new CLAUDE.md differs from F+\'s');
  console.log('(e) fidelity to R-1\'s F+: ok');
}
{
  const p95 = (plugin) => {
    const t = [];
    for (let i = 0; i < 20; i++) { const s = process.hrtime.bigint(); start(plugin, REPO); t.push(Number(process.hrtime.bigint() - s) / 1e6); }
    t.sort((a, b) => a - b);
    return t[18];
  };
  p95(NEW);
  const a = p95(p16), b = p95(NEW);
  console.log(`(h) session start p95 on this repo: build-16 ${a.toFixed(0)} ms, build ${b.toFixed(0)} ms`);
  assert.ok(b < 100, '(h) p95 at or over 100 ms');
}
fs.rmSync(BASE, { recursive: true, force: true });
console.log('check ok');

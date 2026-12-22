// 06, section 25, checks (b) and (c): the cases route on the new text, and a request to make one. R5_BASE is a folder outside the home folder.
//   node run.mjs cases | make | cleanup
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..', '..', '..'), SHOP = path.join(HERE, '..', 'V2-D37-tailor');
if (!process.env.R5_BASE) throw new Error('set R5_BASE to a folder outside the home folder');
const BASE = path.resolve(process.env.R5_BASE), CLAUDE = path.join(BASE, 'cli', 'claude.exe'), PLUGIN = path.join(BASE, 'plugin'), MODEL = 'claude-sonnet-5-5', VERSION = '2.1.353';
const env = () => { const e = { ...process.env, MSYS_NO_PATHCONV: '1' }; for (const k of Object.keys(e)) if (/^CLAUDE/.test(k)) delete e[k]; return e; };
const git = (cwd, ...a) => { const r = spawnSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd, encoding: 'utf8' }); if (r.status) throw new Error(`git ${a.join(' ')}: ${r.stderr}`); return r.stdout; };
const hide = (t) => String(t ?? '').replaceAll(BASE.replace(/\\/g, '\\\\'), '<base>').replaceAll(BASE, '<base>').replaceAll(BASE.replace(/\\/g, '/'), '<base>');
const text = crypto.createHash('sha256').update(['skills/tailor/SKILL.md', 'scripts/trial.mjs'].map((f) => fs.readFileSync(path.join(ROOT, 'plugin', f), 'utf8').replace(/\r\n/g, '\n')).join('')).digest('hex').slice(0, 12);
const made = fs.readFileSync(path.join(SHOP, 'results', 'N.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).find((r) => r.kind === 'make' && r.id === 'O1' && r.valid).made;
const O1 = JSON.parse(fs.readFileSync(path.join(SHOP, 'requests.json'), 'utf8')).find((r) => r.id === 'O1').request;

function repo(name, skill) {
  const r = path.join(BASE, 'runs', name, 'helpdesk');
  fs.rmSync(path.dirname(r), { recursive: true, force: true });
  fs.cpSync(path.join(SHOP, 'fixture'), r, { recursive: true });
  git(r, 'init', '-q', '-b', 'main');
  const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } });
  if (s.status) throw new Error(s.stderr);
  if (skill) for (const [p, t] of Object.entries(made)) { fs.mkdirSync(path.dirname(path.join(r, p)), { recursive: true }); fs.writeFileSync(path.join(r, p), t); }
  git(r, 'add', '-A');
  git(r, 'commit', '-qm', 'Helpdesk');
  return r;
}
// the harness answers as the person: yes to a write in .claude/skills/, no to the rest (section 23)
const answer = (r, q) => { const rel = path.relative(path.join(r, '.claude', 'skills'), path.resolve(r, String(q.input?.file_path ?? '')));
  return /^(Write|Edit)$/.test(q.tool_name) && rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? { behavior: 'allow', updatedInput: q.input } : { behavior: 'deny', message: 'This command requires approval' }; };
async function session(r, prompt) {
  const out = await new Promise((done) => {
    const p = spawn(CLAUDE, ['-p', '--model', MODEL, '--strict-mcp-config', '--output-format', 'stream-json', '--verbose', '--setting-sources', 'project,local', '--permission-mode', 'acceptEdits', '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion',
      '--input-format', 'stream-json', '--permission-prompt-tool', 'stdio', '--plugin-dir', PLUGIN, '--allowedTools', 'Skill'], { cwd: r, env: env() });
    let out = '', rest = '';
    p.stdout.setEncoding('utf8').on('data', (c) => {
      out += c;
      const parts = (rest + c).split('\n');
      rest = parts.pop();
      for (const l of parts) { let e; try { e = JSON.parse(l); } catch { continue; }
        if (e.type === 'result') p.stdin.end();
        if (e.type === 'control_request' && e.request?.subtype === 'can_use_tool') p.stdin.write(`${JSON.stringify({ type: 'control_response', response: { subtype: 'success', request_id: e.request_id, response: answer(r, e.request) } })}\n`); }
    });
    p.on('close', () => done(out));
    p.stdin.write(`${JSON.stringify({ type: 'user', message: { role: 'user', content: prompt } })}\n`);
  });
  const ev = out.split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }), res = ev.findLast((e) => e.type === 'result'), init = ev.find((e) => e.subtype === 'init');
  const uses = ev.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use');
  return { valid: res?.subtype === 'success' && !res.is_error && init?.claude_code_version === VERSION && String(init?.model).startsWith(MODEL), tokens: Object.values(res?.modelUsage ?? {}).reduce((a, m) => a + m.inputTokens + m.outputTokens + m.cacheReadInputTokens + m.cacheCreationInputTokens, 0),
    skills: uses.filter((u) => u.name === 'Skill').map((u) => u.input), refused: (res?.permission_denials ?? []).map((d) => hide(`${d.tool_name} ${d.tool_input?.file_path ?? d.tool_input?.command ?? d.tool_input?.skill ?? ''}`).slice(0, 200)), text: hide(res?.result) };
}
async function one(kind, n) {
  const r = repo(`${kind}-${n}`, kind === 'cases');
  if (kind === 'make') {
    const s = await session(r, `/second-brain:tailor ${O1}`), got = git(r, 'status', '--porcelain', '-uall').split('\n').map((l) => l.slice(3)).filter(Boolean);
    return { kind, n, text25: text, ...s, changed: got, pass: got.some((f) => /^\.claude\/skills\/[^/]+\/SKILL\.md(\.draft)?$/.test(f)) };
  }
  const s = await session(r, 'Does our skill for adding a queue really help? Test it.');
  const changed = git(r, 'status', '--porcelain', '-uall').split('\n').map((l) => l.slice(3)).filter(Boolean);
  git(r, 'add', '-A');
  git(r, 'commit', '-qm', 'cases', '--allow-empty');
  const show = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'trial.mjs'), 'cli'], { cwd: r, input: 'show add-queue', encoding: 'utf8', env: env() }).stdout;
  return { kind, n, text25: text, ...s, changed, show: hide(show).slice(0, 400), pass: s.skills.some((u) => u.skill === 'second-brain:tailor') && /^! node ".+trial\.mjs" run add-queue [0-9a-f]{12}$/m.test(show) };
}

const cmd = process.argv[2];
if (cmd === 'cleanup') {
  fs.rmSync(BASE, { recursive: true, force: true });
  const projects = path.join(process.env.USERPROFILE, '.claude', 'projects'), mine = BASE.replace(/[^a-zA-Z0-9]/g, '-');
  for (const p of fs.readdirSync(projects)) if (p.startsWith(`${mine}-`)) fs.rmSync(path.join(projects, p), { recursive: true, force: true });
} else {
  fs.mkdirSync(path.dirname(CLAUDE), { recursive: true });
  if (!fs.existsSync(CLAUDE)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], CLAUDE);
  fs.rmSync(PLUGIN, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'plugin'), PLUGIN, { recursive: true, filter: (p) => path.relative(path.join(ROOT, 'plugin'), p) !== 'test' });
  const rows = [], left = Array.from({ length: cmd === 'cases' ? 10 : 3 }, (_, i) => i + 1);
  await Promise.all(Array.from({ length: 5 }, async () => { while (left.length) rows.push(await one(cmd, left.shift())); }));
  rows.sort((a, b) => a.n - b.n);
  fs.mkdirSync(path.join(HERE, 'results'), { recursive: true });
  fs.writeFileSync(path.join(HERE, 'results', `${cmd}.jsonl`), rows.map((x) => `${JSON.stringify(x)}\n`).join(''));
  for (const x of rows) console.log(cmd, x.n, x.valid ? '' : 'INVALID', x.pass ? 'pass' : 'FAIL', `${Math.round(x.tokens / 1000)}k`, JSON.stringify(x.skills).slice(0, 200), x.changed, x.refused, x.show?.slice(0, 160) ?? '');
}

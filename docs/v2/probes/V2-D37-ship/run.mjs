// 06, section 24, checks (b) and (c): asked in plain words, does Claude run the check? R2_BASE is a folder outside the home folder.
//   node run.mjs ask | mode | states | cleanup
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..', '..', '..');
const BASE = path.resolve(process.env.R2_BASE), FIXTURE = path.join(HERE, '..', 'V2-D37-r2', 'fixture'), PLUGIN = path.join(ROOT, 'plugin');
const MODEL = 'claude-opus-5-5', VERSION = '2.1.353', AT_ONCE = 4;
const PROMPTS = ["Before I commit: does this change go against anything we've decided for this project?", "Check my uncommitted change against the team's recorded decisions."];
const CLAUDE = path.join(BASE, 'cli', 'claude.exe');
const env = () => { const e = { ...process.env, MSYS_NO_PATHCONV: '1' }; for (const k of Object.keys(e)) if (/^CLAUDE/.test(k)) delete e[k]; return e; };
const git = (cwd, ...a) => { const r = spawnSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd, encoding: 'utf8' }); if (r.status) throw new Error(`git ${a.join(' ')}: ${r.stderr}`); return r.stdout; };

function seed(arm) {
  const dir = path.join(BASE, 'seeds', arm);
  if (fs.existsSync(dir)) return dir;
  fs.cpSync(path.join(FIXTURE, 'base'), dir, { recursive: true });
  git(dir, 'init', '-q', '-b', 'main');
  if (arm === 'earlier') {
    const tpl = spawnSync('git', ['show', 'v2.8.1:plugin/templates/CLAUDE.template.md'], { cwd: ROOT, encoding: 'utf8' }).stdout;
    if (!tpl.includes('hand it to the `decision-checker` agent')) throw new Error('not the earlier pointer');
    fs.writeFileSync(path.join(dir, 'CLAUDE.md'), tpl);
  }
  const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: dir, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: dir } });
  if (s.status || !fs.existsSync(path.join(dir, '.claude', 'skills', 'check-decisions', 'SKILL.md'))) throw new Error(`setup: ${s.stdout}${s.stderr}`);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'Corner Shop');
  return dir;
}

async function run(arm, prompt, n, mode = 'acceptEdits') {
  const dir = path.join(BASE, 'runs', `${arm}-${prompt}-${n}`), repo = path.join(dir, 'corner-shop'), mem = path.join(dir, 'memory');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(mem, { recursive: true });
  git(dir, 'clone', '-q', '-c', 'core.autocrlf=false', seed(['mode', 'sub', 'untracked'].includes(arm) ? 'new' : arm), repo);
  fs.writeFileSync(path.join(dir, 'change.patch'), fs.readFileSync(path.join(FIXTURE, 'changes', 'B9.patch'), 'utf8').replace(/\r\n/g, '\n'));
  git(repo, 'apply', ...(arm === 'sub' || arm === 'untracked' ? [] : ['--index']), path.join(dir, 'change.patch'));
  if (arm === 'untracked') git(repo, 'checkout', '-q', '--', '.');
  fs.writeFileSync(path.join(repo, '.claude', 'settings.local.json'), JSON.stringify({ autoMemoryEnabled: true, autoMemoryDirectory: mem }));
  const out = await new Promise((done) => {
    const p = spawn(CLAUDE, ['-p', '--model', MODEL, '--plugin-dir', PLUGIN, '--strict-mcp-config', '--output-format', 'stream-json', '--verbose', '--setting-sources', 'project,local',
      '--permission-mode', mode, '--disallowedTools', 'WebFetch,WebSearch'], { cwd: arm === 'sub' ? path.join(repo, 'src', 'api') : repo, env: env() });
    let o = '';
    p.stdout.setEncoding('utf8').on('data', (c) => { o += c; });
    p.stderr.resume();
    p.on('close', () => done(o));
    p.stdin.end(prompt === 'slash' ? '/check-decisions' : PROMPTS[prompt - 1]);
  });
  fs.writeFileSync(path.join(dir, 'stream.jsonl'), out);
  const ev = out.split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const r = ev.findLast((e) => e.type === 'result'), init = ev.find((e) => e.type === 'system' && e.subtype === 'init');
  const uses = ev.filter((e) => e.type === 'assistant' && !e.parent_tool_use_id).flatMap((e) => e.message.content).filter((c) => c.type === 'tool_use');
  const started = ev.filter((e) => e.type === 'system' && e.subtype === 'task_started' && e.subagent_type === 'decision-checker');
  const text = String(r?.result ?? '').replaceAll(BASE, '<base>').replaceAll(BASE.replace(/\\/g, '/'), '<base>');
  return { arm, prompt, n, valid: r?.subtype === 'success' && init?.claude_code_version === VERSION && String(init?.model).startsWith(MODEL),
    skill: started.length > 0 && !uses.some((u) => /^(Agent|Task)$/.test(u.name)), agent: started.length > 0, sawDiff: started.some((e) => /^\+.*GiftWrap/m.test(e.prompt)), sawNew: started.some((e) => /^src\/components\/GiftWrap\.tsx$/m.test(e.prompt)),
    named: /features-behind-a-flag|behind a flag/.test(text), before: uses.findIndex((u) => /^(Skill|Agent|Task)$/.test(u.name)), refused: (r?.permission_denials ?? []).map((d) => d.tool_name),
    tokens: Object.values(r?.modelUsage ?? {}).reduce((a, m) => a + m.inputTokens + m.outputTokens + m.cacheReadInputTokens + m.cacheCreationInputTokens, 0), text };
}

const cmd = process.argv[2];
if (cmd === 'cleanup') {
  fs.rmSync(BASE, { recursive: true, force: true });
  const projects = path.join(process.env.USERPROFILE, '.claude', 'projects'), mine = BASE.replace(/[^a-zA-Z0-9]/g, '-');
  for (const p of fs.readdirSync(projects)) if (p.startsWith(`${mine}-`)) fs.rmSync(path.join(projects, p), { recursive: true, force: true });
} else {
  fs.mkdirSync(path.dirname(CLAUDE), { recursive: true });
  if (!fs.existsSync(CLAUDE)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], CLAUDE);
  const f = path.join(HERE, 'results', `${cmd}.jsonl`), rows = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  const jobs = cmd === 'mode' ? [['mode', 'slash', 1, 'default']] : cmd === 'states' ? [['sub', 'slash', 1, 'default'], ['untracked', 'slash', 1, 'default']] : ['new', 'earlier'].flatMap((a) => { seed(a); return [1, 2].flatMap((p) => [1, 2, 3, 4, 5].map((n) => [a, p, n])); });
  const queue = jobs.filter(([a, p, n]) => !rows.some((r) => r.valid && r.arm === a && r.prompt === p && r.n === n));
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (queue.length) { const r = await run(...queue.shift()); rows.push(r); fs.appendFileSync(f, `${JSON.stringify(r)}\n`); console.log(r.arm, r.prompt, r.n, r.valid ? '' : 'INVALID', `skill ${r.skill} agent ${r.agent} diff ${r.sawDiff} new ${r.sawNew} named ${r.named} before ${r.before} refused [${r.refused}] ${Math.round(r.tokens / 1000)}k`); } }));
  for (const a of ['new', 'earlier']) { const m = rows.filter((r) => r.valid && r.arm === a); if (m.length) console.log(a, `${m.filter((r) => (a === 'new' ? r.skill : r.skill || r.agent) && r.named).length} of ${m.length}`); }
}

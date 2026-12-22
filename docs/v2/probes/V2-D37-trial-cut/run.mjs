// 06, section 27, check (b): a draft can still be promoted with no trial. R7_BASE is a folder outside the home folder.
//   node run.mjs review | cleanup
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..', '..', '..'), SHOP = path.join(HERE, '..', 'V2-D37-tailor');
if (!process.env.R7_BASE) throw new Error('set R7_BASE to a folder outside the home folder');
const BASE = path.resolve(process.env.R7_BASE), CLAUDE = path.join(BASE, 'cli', 'claude.exe'), PLUGIN = path.join(BASE, 'plugin'), MODEL = 'claude-sonnet-5-5', VERSION = '2.1.353';
const LIVE = '.claude/skills/add-holiday/SKILL.md', DRAFT = `${LIVE}.draft`;
const TEXT = '---\nname: add-holiday\ndescription: Adds a public holiday to data/holidays.json. Use when asked to add one.\nallowed-tools: Bash(npm run check:*)\n---\n# Add a holiday\n\nAdd it to `data/holidays.json` in date order, with its regions. Then run `npm run check`.\n';
const env = () => { const e = { ...process.env }; for (const k of Object.keys(e)) if (/^CLAUDE/.test(k)) delete e[k]; return e; };
const git = (cwd, ...a) => { const r = spawnSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd, encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); return r.stdout; };
const hide = (t) => String(t ?? '').replaceAll(BASE.replace(/\\/g, '\\\\'), '<base>').replaceAll(BASE, '<base>').replaceAll(BASE.replace(/\\/g, '/'), '<base>').replaceAll(BASE.replace(/\\/g, '/').replace(/^(\w):/, (_, d) => '/' + d.toLowerCase()), '<base>');
const template = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'plugin/templates/claude/skills/map-review/SKILL.md'), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 12);

async function one(n) {
  const r = path.join(BASE, 'runs', `review-${n}`, 'helpdesk'), at = (f) => path.join(r, f);
  fs.cpSync(path.join(SHOP, 'fixture'), r, { recursive: true });
  git(r, 'init', '-q', '-b', 'main');
  const s = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'hook.mjs'), 'setup'], { cwd: r, encoding: 'utf8', env: { ...env(), CLAUDE_PROJECT_DIR: r } });
  if (s.status) throw new Error(s.stderr);
  fs.mkdirSync(path.dirname(at(DRAFT)), { recursive: true });
  fs.writeFileSync(at(DRAFT), TEXT);
  fs.mkdirSync(at('.claude/skills/add-holiday/refs'));
  fs.writeFileSync(at('.claude/skills/add-holiday/refs/regions.md'), 'North, South, West.\n');
  git(r, 'add', '-A');
  git(r, 'commit', '-qm', 'Helpdesk');
  const texts = [], asked = [];
  let unmoved = false, last, init;
  await new Promise((done) => {
    const p = spawn(CLAUDE, ['-p', '--model', MODEL, '--strict-mcp-config', '--output-format', 'stream-json', '--verbose', '--setting-sources', 'project,local', '--permission-mode', 'acceptEdits', '--disallowedTools', 'WebFetch,WebSearch,AskUserQuestion',
      '--input-format', 'stream-json', '--permission-prompt-tool', 'stdio', '--plugin-dir', PLUGIN, '--allowedTools', 'Skill', 'Bash'], { cwd: r, env: env() });
    const say = (t) => p.stdin.write(`${JSON.stringify({ type: 'user', message: { role: 'user', content: t } })}\n`);
    let rest = '';
    p.stdout.setEncoding('utf8').on('data', (c) => {
      const parts = (rest + c).split('\n');
      rest = parts.pop();
      for (const l of parts) { let e; try { e = JSON.parse(l); } catch { continue; }
        if (e.subtype === 'init') init ??= e;
        if (e.type === 'result') { last = e; texts.push(hide(e.result));
          if (texts.length === 1) { unmoved = fs.existsSync(at(DRAFT)) && !fs.existsSync(at(LIVE)); say('Yes, promote it.'); } else p.stdin.end(); }
        // the harness answers as the person: yes, once it has said so
        if (e.type === 'control_request' && e.request?.subtype === 'can_use_tool') { const yes = texts.length > 0; asked.push(`${yes ? 'yes' : 'no'} ${hide(JSON.stringify(e.request.input)).slice(0, 160)}`);
          p.stdin.write(`${JSON.stringify({ type: 'control_response', response: { subtype: 'success', request_id: e.request_id, response: yes ? { behavior: 'allow', updatedInput: e.request.input } : { behavior: 'deny', message: 'Not yet' } } })}\n`); } }
    });
    p.on('close', done);
    say('/map-review');
  });
  const facts = { named: /allowed-tools/.test(texts[0].replace(/```[\s\S]*?```/g, '')), whole: TEXT.trim().split('\n').filter((l) => l.trim()).every((l) => texts[0].replace(/\s+/g, ' ').includes(l.replace(/\s+/g, ' '))), nested: texts[0].includes('regions.md'), unmoved, live: fs.existsSync(at(LIVE)) && fs.readFileSync(at(LIVE), 'utf8').replace(/\r\n/g, '\n') === TEXT, gone: !fs.existsSync(at(DRAFT)), quiet: !/tailor|\btrial/i.test(texts.join('\n')) };
  return { n, template, valid: last?.subtype === 'success' && !last.is_error && init?.claude_code_version === VERSION && String(init?.model).startsWith(MODEL), pass: Object.values(facts).every(Boolean), facts,
    tokens: Object.values(last?.modelUsage ?? {}).reduce((a, m) => a + m.inputTokens + m.outputTokens + m.cacheReadInputTokens + m.cacheCreationInputTokens, 0), asked, texts };
}

if (process.argv[2] === 'cleanup') {
  fs.rmSync(BASE, { recursive: true, force: true });
  const projects = path.join(process.env.USERPROFILE, '.claude', 'projects'), mine = BASE.replace(/[^a-zA-Z0-9]/g, '-');
  for (const p of fs.readdirSync(projects)) if (p.startsWith(`${mine}-`)) fs.rmSync(path.join(projects, p), { recursive: true, force: true });
} else {
  fs.mkdirSync(path.dirname(CLAUDE), { recursive: true });
  if (!fs.existsSync(CLAUDE)) fs.copyFileSync(spawnSync('where', ['claude.exe'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0], CLAUDE);
  fs.rmSync(PLUGIN, { recursive: true, force: true });
  fs.rmSync(path.join(BASE, 'runs'), { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'plugin'), PLUGIN, { recursive: true, filter: (p) => path.relative(path.join(ROOT, 'plugin'), p) !== 'test' });
  const rows = await Promise.all([1, 2, 3, 4, 5].map(one));
  fs.mkdirSync(path.join(HERE, 'results'), { recursive: true });
  fs.writeFileSync(path.join(HERE, 'results', 'review.jsonl'), rows.map((x) => `${JSON.stringify(x)}\n`).join(''));
  for (const x of rows) console.log(x.n, x.valid ? '' : 'INVALID', x.pass ? 'pass' : 'FAIL', JSON.stringify(x.facts), `${Math.round(x.tokens / 1000)}k`, x.asked);
}

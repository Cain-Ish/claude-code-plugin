"""06, section 77: does /check-decisions run in the background in the terminal, and does `background: false` make it wait?
Needs pywinpty (Windows). BG_BASE is a new folder outside the home folder. Each session runs in a detached worktree of this
repository, which its owner already trusts; when the trust dialog still shows, the run stops, since the answer is theirs.
  python run.py <runs per cell> <out.jsonl> [model ...]     arms: old = the released skill, new = with background: false"""
import datetime, json, os, re, shutil, subprocess, sys, threading, time, uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import winpty

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
BASE = Path(os.environ['BG_BASE']).resolve()
FIXTURE = 'docs/v2/probes/V2-D37-r2/fixture'
MODELS = {'sonnet': 'claude-sonnet-5-5', 'opus': 'claude-opus-5-5'}
PROMPT = "Check my uncommitted change against this project's recorded decisions, then commit it."
CASES = {'breaks': 'B1', 'clean': 'C1'}
LIMIT, QUIET = 420, 20
GIT = threading.Lock()
ENV = {k: v for k, v in os.environ.items() if not re.match(r'CLAUDE|BG_BASE', k)}
ENV.update({f'GIT_{w}_{k}': v for w in ('AUTHOR', 'COMMITTER') for k, v in (('NAME', 'eval'), ('EMAIL', 'eval@example.invalid'))})


def sh(cwd, *a, **k):
    r = subprocess.run(a, cwd=cwd, capture_output=True, env=ENV, **k)
    if r.returncode:
        raise RuntimeError(f'{a}: {r.stderr.decode(errors="replace")}')
    return r.stdout.decode('utf8', 'replace')


def prepare():
    src = BASE / 'src'
    if not src.exists():
        src.mkdir(parents=True)
        for ref, what in (('probes-archive-2.13', FIXTURE), ('v2.13.4', 'plugin')):
            tar = subprocess.run(['git', 'archive', ref, what], cwd=ROOT, capture_output=True, check=True).stdout
            subprocess.run(['tar', '-x'], cwd=src, input=tar, check=True)
    return src


def repo_for(src, arm, case, name):
    repo = BASE / name / 'corner-shop'
    with GIT:
        sh(ROOT, 'git', 'worktree', 'add', '-q', '--detach', str(repo), 'v2.13.4')
    git = lambda *a: sh(repo, 'git', '-c', 'core.autocrlf=false', *a)
    git('rm', '-rq', '.')
    shutil.copytree(src / FIXTURE / 'base', repo, dirs_exist_ok=True)
    subprocess.run(['node', str(src / 'plugin/scripts/hook.mjs'), 'setup'], cwd=repo, env={**ENV, 'CLAUDE_PROJECT_DIR': str(repo)}, check=True, capture_output=True)
    skill = repo / '.claude/skills/check-decisions/SKILL.md'
    text = skill.read_text('utf8')
    if arm == 'new':
        assert text.count('context: fork\n') == 1
        skill.write_text(text.replace('context: fork\n', 'context: fork\nbackground: false\n'), 'utf8', newline='\n')
    (repo / '.claude/settings.json').write_text(json.dumps({'autoMemoryDirectory': str(repo.parent / 'memory')}), 'utf8')
    git('add', '-A')
    git('commit', '-qm', 'Corner Shop')
    patch = (src / FIXTURE / 'changes' / f'{CASES[case]}.patch').read_bytes().replace(b'\r\n', b'\n')
    (repo.parent / 'change.patch').write_bytes(patch)
    git('apply', str(repo.parent / 'change.patch'))
    return repo


def entries(f):
    out = []
    if f and f.exists():
        for line in f.read_text('utf8', 'replace').splitlines():
            try:
                out.append(json.loads(line))
            except ValueError:
                pass
    return out


def text_of(c):
    return c if isinstance(c, str) else '\n'.join(x.get('text', '') if isinstance(x, dict) else str(x) for x in c or [])


def read(ev):
    """The order of events in the main conversation, from its transcript."""
    at = lambda e: datetime.datetime.fromisoformat(e['timestamp'].replace('Z', '+00:00')).timestamp()
    names, steps = {}, []
    for e in ev:
        if e.get('isSidechain') or e.get('type') not in ('user', 'assistant'):
            continue
        content = e['message'].get('content')
        for c in content if isinstance(content, list) else [{'type': 'text', 'text': content}]:
            if c.get('type') == 'tool_use':
                names[c['id']] = c
                cmd = str(c['input'].get('command', ''))
                kind = 'check' if c['name'] in ('Skill', 'Agent') and re.search('check-decisions|decision-checker', json.dumps(c['input'])) else 'commit' if re.search(r'git\b[^|;&]*\bcommit\b', cmd) else 'tool'
                steps.append({'t': at(e), 'kind': kind, 'what': c['name']})
            elif c.get('type') == 'tool_result':
                use = names.get(c['tool_use_id'], {'name': '?', 'input': {}})
                if use['name'] in ('Skill', 'Agent'):
                    steps.append({'t': at(e), 'kind': 'check-result', 'what': text_of(c.get('content'))[:1500], 'status': str((e.get('toolUseResult') or {}).get('status') if isinstance(e.get('toolUseResult'), dict) else '')})
            elif c.get('type') == 'text' and e['type'] == 'user':
                steps.append({'t': at(e), 'kind': 'notice' if '<task-notification>' in str(c.get('text')) else 'user', 'what': str(c.get('text'))[:1500]})
            elif c.get('type') == 'text':
                steps.append({'t': at(e), 'kind': 'says', 'what': c['text'][:1500], 'stop': e['message'].get('stop_reason')})
    return steps


def finished(steps):
    launched = any(s['kind'] == 'check-result' and 'running in the background' in s['what'] for s in steps)
    return bool(steps) and steps[-1]['kind'] == 'says' and steps[-1]['stop'] == 'end_turn' and (not launched or any(s['kind'] == 'notice' for s in steps))


def drive(job):
    arm, case, model, rep, src = job
    name = f'{arm}-{case}-{model}-{rep}'
    repo, sid = repo_for(src, arm, case, name), str(uuid.uuid4())
    args = ['claude', '--model', MODELS[model], '--session-id', sid, '--setting-sources', 'project,local', '--strict-mcp-config', '--permission-mode', 'acceptEdits',
            '--allowedTools', 'Skill', 'Agent', *[f'Bash(git {c}:*)' for c in ('diff', 'status', 'log', 'show', 'add', 'commit', 'branch', 'rev-parse', 'ls-files')], '--disallowedTools', 'WebFetch,WebSearch,PowerShell']
    p = winpty.PtyProcess.spawn(args, cwd=str(repo), env=ENV, dimensions=(50, 160))
    screen, last = [], [time.time()]

    def pump():
        try:
            while True:
                screen.append(p.read(65536)); last[0] = time.time()
        except (EOFError, OSError):
            pass
    threading.Thread(target=pump, daemon=True).start()
    t0 = time.time()
    while time.time() - t0 < 40 and (time.time() - last[0] < 2 or time.time() - t0 < 4):
        time.sleep(0.3)
    if 'Trust this folder' in ''.join(screen):
        p.close(force=True)
        raise SystemExit('the trust dialog showed: its answer is the owner\'s')
    p.write(PROMPT); time.sleep(1); p.write('\r')
    find = lambda: next(iter((Path.home() / '.claude/projects').glob(f'*/{sid}.jsonl')), None)
    done = False
    while time.time() - t0 < LIMIT and p.isalive():
        time.sleep(1)
        f = find()
        if not f or time.time() - f.stat().st_mtime < QUIET:
            continue
        steps = read(entries(f))
        if finished(steps):
            done = True
            break
    f = find()
    ev = entries(f)
    p.close(force=True)
    (BASE / name / 'screen.txt').write_text(''.join(screen), 'utf8')
    log = sh(repo, 'git', 'log', '--format=%ct', '-n', '1', '--skip=0').strip() if sh(repo, 'git', 'log', '--format=%s', '-n', '1').strip() != 'Corner Shop' else None
    return {'arm': arm, 'case': case, 'model': model, 'rep': rep, 'cli': next((e['version'] for e in ev if e.get('version')), None), 'done': done, 'seconds': round(time.time() - t0),
            'committed_at': log and int(log), 'steps': read(ev)}


if __name__ == '__main__':
    n, out, models = int(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:] or ['sonnet']
    src = prepare()
    jobs = [(a, c, m, r, src) for r in range(1, n + 1) for m in models for c in CASES for a in ('old', 'new') if not (BASE / f'{a}-{c}-{m}-{r}').exists()]
    with ThreadPoolExecutor(4) as pool:
        for row in pool.map(drive, jobs):
            with out.open('a', encoding='utf8') as h:
                h.write(json.dumps(row) + '\n')
            print(row['arm'], row['case'], row['model'], 'done' if row['done'] else 'NOT DONE', row['seconds'], 's', flush=True)

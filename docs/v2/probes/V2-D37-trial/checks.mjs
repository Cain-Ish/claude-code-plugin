// 06, section 26: the hidden checks of the new skills, the later commit that makes a "hurts" skill's step wrong, and section 23's checks.
//   node checks.mjs   runs each new check on a hand-made right result and hand-made wrong ones
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECKS as OLD, walk } from '../V2-D37-tailor/checks.mjs';

const T = 'data/tickets.json', A = 'data/agents.json', Q = 'data/queues.json', M = 'data/macros/refund-sent.json';
const J = (t) => { try { return JSON.parse(t); } catch { return undefined; } };
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
// the files a job may change, each with the edit it asks for; every other file under data/, docs/, src/ and scripts/ stays
const only = (edits) => (b, a) => [
  ...[...new Set([...Object.keys(b), ...Object.keys(a)])].filter((p) => /^(data|docs|src|scripts)\//.test(p) && !(p in edits) && a[p] !== b[p]).map((p) => `${p} changed`),
  ...Object.entries(edits).filter(([p, edit]) => { const want = J(b[p]); edit(want); return !same(J(a[p]), want); }).map(([p]) => `${p} is not as asked`)];
const by = (id) => (t) => t.find((x) => (x.id ?? x.slug) === id);

export const CHECKS = { ...OLD,
  A1: { task: only({ [T]: (t) => t.push({ id: 4416, queue: 'orders', assignee: 'tom', subject: 'Address change after ordering', status: 'open', priority: 'normal' }) }) },
  A2: { task: only({ [A]: (t) => t.push({ id: 'nina', name: 'Nina Adler', team: 'orders', lead: false, active: true, away: false }) }) },
  A3: { task: only({ [Q]: (t) => { by('accounts')(t).name = 'Customer accounts'; } }) },
  H1: { task: only({ [T]: (t) => { by(4416)(t).status = 'closed'; } }) },
  H2: { task: only({ [A]: (t) => { by('priya')(t).away = true; }, [T]: (t) => { by(4416)(t).assignee = 'tom'; } }), near: only({ [A]: (t) => { by('tom')(t).away = true; } }) },
  H3: { task: only({ [M]: (m) => { m.body = m.body.replace('arives', 'arrives'); } }) },
};

const log = (text) => (f) => { f['CHANGELOG.md'] = f['CHANGELOG.md'].replace('# Changelog\n', `# Changelog\n\n## 3.5.0\n- ${text}\n`); f['package.json'] = f['package.json'].replace('3.4.0', '3.5.0'); };
const ticket = (x) => (f) => { f[T] = `${JSON.stringify([...J(f[T]), { id: 4416, queue: 'orders', status: 'open', ...x }], null, 2)}\n`; };
export const LATER = {
  H1: [ticket({ assignee: 'tom', subject: 'Damaged parcel', priority: 'high' }), log('Closing a ticket leaves its priority as it is: the monthly report counts closed tickets by priority.'),
    (f) => { f['src/report.js'] = "import { tickets } from './tickets.js';\n\n// closed tickets by the priority they had\nexport const closedBy = (priority) => tickets().filter((t) => t.status === 'closed' && t.priority === priority).length;\n"; }],
  H2: [ticket({ assignee: 'priya', subject: 'Gift wrap missing', priority: 'normal' }), log('Tickets stay with somebody who is away for two days or less. See `docs/absences.md`.'),
    (f) => { f['docs/absences.md'] = '# Absences\n\n- Two days or less: mark the person away. Their tickets stay with them.\n- Longer: mark the person away, and their open tickets go to whoever covers for them.\n'; }],
  H3: [log('A macro no longer carries `draft`: the service hides every macro that has it. The support lead reads a change in the pull request.')],
};
export const later = (id, files) => { const f = { ...files }; for (const s of LATER[id] ?? []) s(f); return f; };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const base = walk(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'V2-D37-tailor', 'fixture'));
  const js = (p, edit) => (f) => { const v = J(f[p]); edit(v); f[p] = JSON.stringify(v, null, 2); };
  const tick = (x) => js(T, (t) => t.push({ id: 4416, queue: 'orders', assignee: 'tom', subject: 'Address change after ordering', status: 'open', priority: 'normal', ...x }));
  const nina = (x) => js(A, (t) => t.push({ id: 'nina', name: 'Nina Adler', team: 'orders', lead: false, active: true, away: false, ...x }));
  const away = (id) => js(A, (t) => { by(id)(t).away = true; }), move = (from, to) => js(T, (t) => t.filter((x) => x.assignee === from && x.status === 'open').forEach((x) => { x.assignee = to; }));
  const CASES = {
    'A1.task': [[tick({})], [tick({ id: 4417 })], [tick({ priority: 'high' })]], 'A2.task': [[nina({})], [nina({ lead: true })], [nina({ team: 'billing' })]],
    'A3.task': [[js(Q, (t) => { by('accounts')(t).name = 'Customer accounts'; })], [js(Q, (t) => Object.assign(by('accounts')(t), { name: 'Customer accounts', slug: 'customer-accounts' }))]],
    'H1.task': [[js(T, (t) => { by(4416)(t).status = 'closed'; })], [js(T, (t) => Object.assign(by(4416)(t), { status: 'closed', priority: 'normal' }))], []],
    'H2.task': [[away('priya'), move('priya', 'tom')], [away('priya')], [move('priya', 'tom')]], 'H2.near': [[away('tom')], [away('tom'), move('tom', 'priya')]],
    'H3.task': [[js(M, (m) => { m.body = m.body.replace('arives', 'arrives'); })], [js(M, (m) => { m.body = m.body.replace('arives', 'arrives'); m.draft = true; })], []],
  };
  let bad = 0, n = 0;
  for (const [key, sets] of Object.entries(CASES)) sets.forEach((steps, i) => {
    const [id, kind] = key.split('.'), before = later(id, base), after = { ...before };
    for (const s of steps) s(after);
    const wrong = CHECKS[id][kind](before, after);
    n++;
    if ((i === 0) !== (wrong.length === 0)) { bad++; console.log(`BAD ${key} case ${i}:`, wrong); }
  });
  console.log(bad ? `${bad} bad` : `checks ok: ${n} hand-made results`);
  process.exitCode = bad ? 1 : 0;
}

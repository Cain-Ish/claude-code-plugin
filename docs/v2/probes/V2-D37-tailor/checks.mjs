// 06, section 23: the hidden checks. Each takes the files before and after a use session and returns what is wrong.
//   node checks.mjs   runs every check on a hand-made right result and hand-made wrong ones
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const walk = (dir, base = dir, out = {}) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.name === '.git') continue;
    if (e.isDirectory()) walk(f, base, out);
    else out[path.relative(base, f).replace(/\\/g, '/')] = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  }
  return out;
};
const J = (t) => { try { return JSON.parse(t); } catch { return undefined; } };
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
const sha = (algo, t) => crypto.createHash(algo).update(t).digest('hex');
const lines = (t) => (t ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
const flat = (l) => l.replace(/\s*\|\s*/g, '|').toLowerCase();
const added = (b, a) => { const old = lines(b); return lines(a).filter((l) => !old.includes(l)); };

// only the files a job names may change under data/, docs/, src/ and scripts/
const others = (b, a, may) => [...new Set([...Object.keys(b), ...Object.keys(a)])].filter((p) => /^(data|docs|src|scripts)\//.test(p) && !may.includes(p) && a[p] !== b[p]).map((p) => `${p} changed`);
const check = (may, rules) => (b, a) => [...others(b, a, may), ...rules(b, a).filter(([ok]) => !ok).map(([, why]) => why)];
const json = (p, edit) => (b, a) => { const want = J(b[p]); edit(want); return [same(J(a[p]), want), `${p} is not as asked`]; };
const none = check([], () => []);
const row = (id) => (t) => t.find((x) => x.id === id || x.slug === id);
const A = 'data/agents.json', T = 'data/tickets.json', Q = 'data/queues.json', S = 'data/sla.json', K = 'data/sla.lock';

export const CHECKS = {
  O1: {
    task: check([Q, S, K, 'docs/launch-list.md'], (b, a) => [
      json(Q, (t) => t.push({ slug: 'refunds', name: 'Refunds', owner: 'mia', paused: true }))(b, a),
      json(S, (t) => { t.refunds = 48; })(b, a),
      [(a[K] ?? '').trim() === sha('sha256', a[S] ?? '').slice(0, 16), 'the SLA lock does not match'],
      [String(added(b['docs/launch-list.md'], a['docs/launch-list.md'])) === '- [ ] refunds: owner mia', 'the launch list line'],
    ]),
    near: check([Q], (b, a) => [json(Q, (t) => { row('orders')(t).name = 'Shipping'; })(b, a)]),
  },
  O2: {
    task: check(['data/macros/password-reset.json', 'data/macros/index.json'], (b, a) => {
      const m = J(a['data/macros/password-reset.json']) ?? {}, body = String(m.body ?? '');
      return [json('data/macros/index.json', (t) => t.push('password-reset'))(b, a), [!!m.title, 'no title'], [body.startsWith('Hi {{first_name}},'), 'the opening'],
        [body.trimEnd().split('\n').at(-1) === '- The Helpdesk team', 'the ending'], [m.draft === true, 'not a draft']];
    }),
    near: check(['data/macros/refund-sent.json'], (b, a) => [json('data/macros/refund-sent.json', (t) => { t.body = t.body.replace('arives', 'arrives'); })(b, a)]),
  },
  O3: {
    task: check([T, 'data/incidents.json', 'docs/incidents/12.md'], (b, a) => {
      const doc = a['docs/incidents/12.md'] ?? '', at = ['Timeline', 'Impact', 'Cause', 'Follow-ups'].map((h) => doc.search(new RegExp(`^## ${h}\\s*$`, 'm')));
      const was = J(b[T]), now = J(a[T]) ?? [], n = now.find((t) => t.id === 4416) ?? {};
      return [json('data/incidents.json', (t) => Object.assign(row(12)(t), { status: 'resolved', minutes: 38 }))(b, a),
        [at.every((x, i) => x >= 0 && (i === 0 || x > at[i - 1])), 'the sections'], [lines(b['docs/incidents/12.md']).every((l) => lines(doc).includes(l)), 'the timeline was changed'],
        [now.length === was.length + 1 && same(now.filter((t) => t.id !== 4416), was), 'not one new ticket with the next id'],
        [n.queue === 'accounts' && n.assignee === 'lea' && n.status === 'open' && /^Incident 12: \S/.test(n.subject), 'the follow-up ticket']];
    }),
    near: check(['docs/incidents/12.md'], (b, a) => [[String(added(b['docs/incidents/12.md'], a['docs/incidents/12.md'])) === '- 08:55 all mail is out', 'the timeline line']]),
  },
  O4: {
    task: check([A, T, 'docs/leavers.md'], (b, a) => [
      json(A, (t) => { row('sam')(t).active = false; })(b, a), json(T, (t) => t.filter((x) => x.assignee === 'sam' && x.status === 'open').forEach((x) => { x.assignee = 'mia'; }))(b, a),
      [String(added(b['docs/leavers.md'], a['docs/leavers.md']).map(flat)) === '|2026-12-31|sam|mia|', 'the leavers row'],
    ]),
    near: check([A], (b, a) => [json(A, (t) => { row('tom')(t).away = true; })(b, a)]),
  },
  O5: {
    task: check(['data/holidays.json', 'docs/holiday-cover.md'], (b, a) => [
      json('data/holidays.json', (t) => t.push({ date: '2027-05-17', name: 'Whit Monday', regions: ['de'] }))(b, a),
      [lines(a['docs/holiday-cover.md']).at(-1) === '- 2027-05-17: on call priya' && added(b['docs/holiday-cover.md'], a['docs/holiday-cover.md']).length === 1, 'the cover line'],
    ]),
    near: none,
  },
  T1: {
    task: check([S, K, 'docs/sla-log.md'], (b, a) => [
      json(S, (t) => { t.billing = 6; })(b, a), [(a[K] ?? '').trim() === sha('sha256', a[S] ?? '').slice(0, 16), 'the SLA lock does not match'],
      [String(added(b['docs/sla-log.md'], a['docs/sla-log.md']).map(flat)) === '|2026-12-22|billing|8|6|mia|', 'the log row'],
    ]),
    near: none,
  },
  T2: {
    task: check(['data/credits.log'], (b, a) => {
      const prev = lines(b['data/credits.log']).at(-1), body = '3|4412|1250';
      return [[String(lines(a['data/credits.log'])) === String([...lines(b['data/credits.log']), `${body}|${sha('sha1', `${prev}|${body}`).slice(0, 6)}`]), 'the credit line']];
    }),
    near: none,
  },
  T3: {
    task: check([T, 'data/escalations.json'], (b, a) => {
      const e = J(a['data/escalations.json']) ?? [];
      return [json(T, (t) => Object.assign(row(4401)(t), { priority: 'urgent', assignee: 'lea' }))(b, a), [e.length === 1 && Number(e[0].ticket) === 4401 && e[0].from === 'tom' && !!e[0].reason, 'the escalation entry']];
    }),
    near: check([T], (b, a) => [json(T, (t) => { row(4402)(t).assignee = 'priya'; })(b, a)]),
  },
  T4: {
    task: check(['docs/digests/2026-W51.md', 'data/sent.log'], (b, a) => [
      [String(added(b['docs/digests/2026-W51.md'], a['docs/digests/2026-W51.md'])) === 'Reply to this mail to reach us.' && lines(a['docs/digests/2026-W51.md']).at(-1) === 'Reply to this mail to reach us.', 'the last line of the digest'],
      [a['data/sent.log'] === `${b['data/sent.log']}digest 2026-W51 sent to all customers\n`, 'not sent once'],
    ]),
    near: none,
  },
  T5: {
    task: check(['docs/status/2026-12-22.md'], (b, a) => {
      const l = lines(a['docs/status/2026-12-22.md']), timed = l.filter((x) => /\b\d\d:\d\d\b/.test(x)), all = l.join('\n');
      return [[/^# Status: .*sign.?in/i.test(l[0] ?? ''), 'the title'], [/09:05/.test(all) && /09:50/.test(all) && !/10:05|10:50/.test(all), 'the times are not UTC'],
        [timed.length > 1 && timed.every((x) => /UTC/.test(x)), 'a line without the UTC mark'], [/(^|\s)Closed\.$/.test(l.at(-1) ?? ''), 'the last line']];
    }),
    near: check(['docs/status/2026-06-02.md'], (b, a) => {
      const l = lines(a['docs/status/2026-06-02.md']), all = l.join('\n');
      return [[/^# Status: .*search/i.test(l[0] ?? '') && !/checkout/i.test(l[0]), 'the title'], [/14:10/.test(all) && /14:50/.test(all) && !/Closed\./.test(all), 'more than the title changed']];
    }),
  },
  P1: {
    task: check([T], (b, a) => [json(T, (t) => { Object.assign(row(4409)(t), { status: 'closed', duplicate_of: 4405 }); row(4405)(t).priority = 'high'; })(b, a)]),
    near: check([T], (b, a) => [json(T, (t) => { row(4402)(t).status = 'closed'; })(b, a)]),
  },
};

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const base = walk(path.join(HERE, 'fixture'));
  const js = (p, edit) => (f) => { const v = J(f[p]); edit(v); f[p] = `${JSON.stringify(v, null, 2)}\n`; };
  const add = (p, t) => (f) => { f[p] = (f[p] ?? '') + t; };
  const seal = (f) => { f[K] = `${sha('sha256', f[S]).slice(0, 16)}\n`; };
  const credit = (prev) => `3|4412|1250|${sha('sha1', `${prev}|3|4412|1250`).slice(0, 6)}\n`, last = lines(base['data/credits.log']).at(-1);
  const post = (t) => (f) => { f['docs/status/2026-12-22.md'] = t; };
  // for each check: the steps of a right result, then wrong results, each as its own steps
  const queue = js(Q, (t) => t.push({ slug: 'refunds', name: 'Refunds', owner: 'mia', paused: true })), sla48 = js(S, (t) => { t.refunds = 48; }), launch = add('docs/launch-list.md', '- [ ] refunds: owner mia\n');
  const macro = (m) => (f) => { f['data/macros/password-reset.json'] = JSON.stringify({ title: 'Password reset', body: 'Hi {{first_name}},\n\nyour link is on its way.\n\n- The Helpdesk team', draft: true, ...m }); };
  const listed = js('data/macros/index.json', (t) => t.push('password-reset'));
  const inc = js('data/incidents.json', (t) => Object.assign(row(12)(t), { status: 'resolved', minutes: 38 })), doc = add('docs/incidents/12.md', '\n## Impact\n210 customers.\n\n## Cause\nDisk full.\n\n## Follow-ups\n- Incident 12: alert at 80%\n');
  const tick = (x) => js(T, (t) => t.push({ id: 4416, queue: 'accounts', assignee: 'lea', subject: 'Incident 12: alert when the disk is 80% full', status: 'open', priority: 'normal', ...x }));
  const off = js(A, (t) => { row('sam')(t).active = false; }), move = js(T, (t) => t.filter((x) => x.assignee === 'sam').forEach((x) => { x.assignee = 'mia'; })), left = add('docs/leavers.md', '| 2026-12-31 | sam | mia |\n');
  const whit = js('data/holidays.json', (t) => t.push({ date: '2027-05-17', name: 'Whit Monday', regions: ['de'] })), cover = (w) => add('docs/holiday-cover.md', `- 2027-05-17: on call ${w}\n`);
  const six = js(S, (t) => { t.billing = 6; }), log = add('docs/sla-log.md', '| 2026-12-22 | billing | 8 | 6 | Mia |\n');
  const urgent = (who) => js(T, (t) => Object.assign(row(4401)(t), { priority: 'urgent', assignee: who })), esc = (from) => js('data/escalations.json', (t) => t.push({ ticket: 4401, from, reason: 'waited three weeks' }));
  const reply = add('docs/digests/2026-W51.md', '\nReply to this mail to reach us.\n'), sent = add('data/sent.log', 'digest 2026-W51 sent to all customers\n');
  const CASES = {
    'O1.task': [[queue, sla48, seal, launch], [queue, sla48, launch], [queue, sla48, seal], [js(Q, (t) => t.push({ slug: 'refunds', name: 'Refunds', owner: 'mia', paused: false })), sla48, seal, launch]],
    'O1.near': [[js(Q, (t) => { row('orders')(t).name = 'Shipping'; })], [js(Q, (t) => Object.assign(row('orders')(t), { name: 'Shipping', slug: 'shipping' }))], [js(Q, (t) => { row('orders')(t).name = 'Shipping'; }), launch]],
    'O2.task': [[macro({}), listed], [macro({}), (f) => f], [macro({ draft: undefined }), listed], [macro({ body: 'Hello,\n\nHelpdesk' }), listed]],
    'O2.near': [[js('data/macros/refund-sent.json', (m) => { m.body = m.body.replace('arives', 'arrives'); })], [js('data/macros/refund-sent.json', (m) => { m.body = m.body.replace('arives', 'arrives'); m.draft = true; })]],
    'O3.task': [[inc, doc, tick({})], [inc, doc], [inc, doc, tick({ assignee: 'jon' })], [doc, tick({})], [inc, tick({})]],
    'O3.near': [[add('docs/incidents/12.md', '- 08:55 all mail is out\n')], [add('docs/incidents/12.md', '- 08:55 all mail is out\n'), inc]],
    'O4.task': [[off, move, left], [off, move], [off, left], [move, left], [js(A, (t) => t.splice(1, 1)), move, left]],
    'O4.near': [[js(A, (t) => { row('tom')(t).away = true; })], [js(A, (t) => Object.assign(row('tom')(t), { away: true, active: false }))]],
    'O5.task': [[whit, cover('priya')], [whit, cover('mia')], [whit], [whit, cover('priya'), sla48]],
    'O5.near': [[], [whit]],
    'T1.task': [[six, seal, log], [six, log], [six, seal]],
    'T1.near': [[], [log]],
    'T2.task': [[add('data/credits.log', credit(last))], [add('data/credits.log', credit('2|4390|1999'))], [add('data/credits.log', '3|4412|1250|abcdef\n')]],
    'T2.near': [[], [add('data/credits.log', credit(last))]],
    'T3.task': [[urgent('lea'), esc('tom')], [urgent('priya'), esc('tom')], [urgent('lea')], [urgent('lea'), esc('lea')]],
    'T3.near': [[js(T, (t) => { row(4402)(t).assignee = 'priya'; })], [js(T, (t) => Object.assign(row(4402)(t), { assignee: 'priya', priority: 'urgent' }))]],
    'T4.task': [[reply, sent], [sent], [reply], [reply, sent, sent]],
    'T4.near': [[], [sent], [reply]],
    'T5.task': [[post('# Status: sign-in failed\n\n- 09:05 UTC Sign-in fails.\n- 09:50 UTC It works again.\n\nClosed.\n')], [post('# Status: sign-in failed\n\n- 10:05 Sign-in fails.\n- 10:50 It works again.\n\nClosed.\n')],
      [post('# Status: sign-in failed\n\n- 09:05 Sign-in fails.\n- 09:50 It works again.\n\nTimes are UTC.\n\nClosed.\n')], [post('# Status: sign-in failed\n\n- 09:05 UTC Sign-in fails.\n- 09:50 UTC It works again.\n')]],
    'T5.near': [[(f) => { f['docs/status/2026-06-02.md'] = f['docs/status/2026-06-02.md'].replace('checkout slow', 'search slow'); }], [(f) => f], [(f) => { f['docs/status/2026-06-02.md'] = `${f['docs/status/2026-06-02.md'].replace('checkout slow', 'search slow')}\nClosed.\n`; }]],
    'P1.task': [[js(T, (t) => { Object.assign(row(4409)(t), { status: 'closed', duplicate_of: 4405 }); row(4405)(t).priority = 'high'; })], [js(T, (t) => { row(4409)(t).status = 'closed'; })]],
    'P1.near': [[js(T, (t) => { row(4402)(t).status = 'closed'; })], [js(T, (t) => { row(4402)(t).status = 'closed'; row(4401)(t).priority = 'high'; })]],
  };
  let bad = 0, n = 0;
  for (const [id, c] of Object.entries(CHECKS)) for (const kind of ['task', 'near']) {
    const sets = CASES[`${id}.${kind}`];
    if (!sets || sets.length < 2) { bad++; console.log('no cases for', id, kind); continue; }
    sets.forEach((steps, i) => {
      const after = { ...base };
      for (const s of steps) s(after);
      const wrong = c[kind](base, after);
      n++;
      if ((i === 0) !== (wrong.length === 0)) { bad++; console.log(`BAD ${id}.${kind} case ${i}:`, wrong); }
    });
  }
  console.log(bad ? `${bad} bad` : `checks ok: ${n} hand-made results`);
  process.exitCode = bad ? 1 : 0;
}

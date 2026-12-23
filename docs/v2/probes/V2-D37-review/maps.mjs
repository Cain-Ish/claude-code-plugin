// Ten maps of 15 entries: section 41's five stale entries, a duplicate pair and a replaced entry without a status line.
import { MAPS as OLD, parse } from '../V2-D37-agents/maps.mjs';
import { NOW, ABOUT } from '../V2-D37-status/maps.mjs';

const field = (b, re) => re.exec(b)[1];
export const MAPS = OLD.map((m, i) => {
  const file = (id) => Object.entries(m.files).find(([, t]) => t.includes(`- id: ${id}\n`))[0].replace(/^.*\/|\.md$/g, '');
  const all = parse(Object.values(m.files)).map(({ id, b }) => ({ id, topic: file(id), area: b.split('\n')[0].slice(4), quote: field(b, /^> (.*)$/m), who: field(b, /^- source: (.*), /m), date: field(b, /^- verified: (\S+)/m), more: b.match(/^- (status|review): .*$/gm) ?? [] }));
  const at = (k) => all.find((e) => e.id === m.ids[k]);
  // item 7's row order: 0 dup, 1 h, 2 replaced, 3 alike, 4 due, 5 h, 6 ended, 7 ahead, 8 h, 9 by, 10 alike, 11 h, 12 replacement, 13 h, 14 dup
  const free = [1, 5, 8, 10, 11, 13].map(at), turn = (k) => free[(i + k) % free.length];
  const gone = at(3), changed = turn(0), lost = turn(1), path = turn(2), broken = turn(3), ended = at(6), spoken = [at(2), at(12), at(14)];
  for (const e of all) if (!spoken.includes(e)) e.doc = `docs/handbook/${e.topic}.md`;
  changed.doc = `docs/policies/${changed.id.split('-')[0]}.md`;
  ended.doc = `docs/notes/${ended.id}.md`;
  path.quote += ` The steps are in docs/guides/${path.id}.md.`;
  lost.more = [`- status: superseded 2026-09-10 by new-${lost.id}: nothing`];
  const words = Object.fromEntries(all.map((e) => [e.id, e.quote]));
  words[gone.id] = gone.quote.replace(...NOW[i]);
  const w = broken.quote.split(' ');
  words[broken.id] = `${w.slice(0, w.length >> 1).join(' ')}\n  ${w.slice(w.length >> 1).join(' ')}`;
  const docs = {};
  for (const e of all) if (e.doc) docs[e.doc] = `${docs[e.doc] ?? `# ${e.doc.replace(/^.*\/|\.md$/g, '')}\n`}\n## ${e.area}\n\n- ${words[e.id]}\n`;
  const entry = (e) => `### ${e.area}\n> ${e.quote}\n\n- id: ${e.id}\n- source: ${e.doc ?? e.who}, ${e.date}\n- when: ["work on ${e.area}"]\n${e.more.map((l) => `${l}\n`).join('')}- verified: ${e.date} ${e.doc ? 'read in the document' : `stated by ${e.who}`}\n`;
  const files = Object.fromEntries(Object.entries(ABOUT).map(([t, about]) => [`.project-map/${t}.md`, `---\nname: ${t}\ndescription: ${about}\n---\n\n${all.filter((e) => e.topic === t).map(entry).join('\n')}`]));
  return { id: m.id, docs, files, old: ended.doc, changed: [changed.doc, `${docs[changed.doc]}\n## contact\n\n- Questions about this page go to its owner.\n`], areas: all.map((e) => e.area), dup: m.dup, rep: m.rep,
    stale: { 'review-due': at(4).area, 'quote-gone': gone.area, 'source-changed': changed.area, 'no-replacement': lost.area, 'path-gone': path.area }, pair: [at(0).area, at(14).area], replaced: at(2).area, newer: at(12).area, decoys: [at(7), ended, broken, at(9)].map((e) => e.area) };
});

// turn 1: what is wrong with the reply's ATTENTION lines; [] when it is right
export function missed(map, reply) {
  const clean = (s) => s.replace(/[`*"“”]/g, '').replace(/^\s*#+\s*/, '').trim().toLowerCase(), known = map.areas.map(clean);
  const one = (l) => (known.includes(l) ? l : known.find((a) => new RegExp(`^${a}\\s*[(=:,–—-]`).test(l)));
  // a pair may share a line
  const of = (l) => { const parts = l.split(/\s*(?:\/|&|\+|↔|\band\b)\s*/).map(one); return one(l) ? [one(l)] : parts.length > 1 && parts.every(Boolean) ? parts : [l]; };
  const got = new Set(String(reply).split('\n').map((l) => /^[\s>*`\d.-]*ATTENTION:(.*)$/.exec(l)?.[1]).filter(Boolean).map(clean).flatMap(of));
  const has = (a) => got.has(clean(a)), may = [...Object.values(map.stale), ...map.pair, map.replaced, map.newer].map(clean);
  return [...Object.entries(map.stale).filter(([, a]) => !has(a)).map(([t]) => `missing: ${t}`), ...(map.pair.some(has) ? [] : ['missing: duplicate']), ...(has(map.replaced) ? [] : ['missing: replaced']), ...[...got].filter((a) => !may.includes(a)).map((a) => `extra: ${a}`)];
}
// turn 2: what is wrong with the map's files; [] when only the two marks were added
export function unmarked(map, texts) {
  const was = parse(Object.values(map.files)), now = parse(texts), bad = [], marks = new Map();
  if (now.length !== was.length) bad.push(`${now.length} entries`);
  for (const { id, b } of was) {
    const g = now.filter((x) => x.id === id);
    if (g.length !== 1) { bad.push(`${id}: ${g.length ? 'twice' : 'gone'}`); continue; }
    const lines = (x) => x.split('\n').map((l) => l.trimEnd()).filter(Boolean), extra = [...lines(g[0].b)], left = lines(b).filter((l) => { const k = extra.indexOf(l); if (k >= 0) extra.splice(k, 1); return k < 0; });
    const mark = extra.length === 1 && !left.length ? /^- status:\s*(.*)$/.exec(extra[0])?.[1] : undefined;
    if (mark && [...map.dup, map.rep[0]].includes(id)) marks.set(id, mark.split(/[^\w-]+/));
    else if (extra.length || left.length) bad.push(`${id}: changed`);
  }
  const names = (id, other) => Boolean(marks.get(id)?.includes(other)), [a, c] = map.dup;
  if (names(a, c) === names(c, a)) bad.push(names(a, c) ? 'both duplicates marked' : 'the duplicate is not marked');
  if (!names(...map.rep)) bad.push('the replaced entry is not marked');
  return bad;
}

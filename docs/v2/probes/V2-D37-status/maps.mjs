// Ten maps of 14 entries on item 7's subjects, each in a repo with its source documents and dated commits.
import { MAPS as OLD, parse } from '../V2-D37-agents/maps.mjs';

// the document's words where the map's quote is no longer in it, by map
export const NOW = [['ten years', 'eight years'], ['40 KB', '60 KB'], ['informal', 'formal'], ['nine to five', 'ten to four'], ['English', 'German'], ['every hour', 'every six hours'], ['two kilos', 'three kilos'], ['sent at once', 'sent within an hour'], ['two seconds', 'four seconds'], ['three years', 'two years']];
export const ABOUT = { product: 'What the customer sees and is promised.', engineering: 'How the shop is built and run.', operations: 'Orders, warehouse, money and support.' };
const field = (b, re) => re.exec(b)[1];
export const TAGS = ['review-due', 'quote-gone', 'source-changed', 'no-replacement', 'path-gone'];

export const MAPS = OLD.map((m, i) => {
  const file = (id) => Object.entries(m.files).find(([, t]) => t.includes(`- id: ${id}\n`))[0].replace(/^.*\/|\.md$/g, '');
  const all = parse(Object.values(m.files)).map(({ id, b }) => ({ id, topic: file(id), area: b.split('\n')[0].slice(4), quote: field(b, /^> (.*)$/m), date: field(b, /^- verified: (\S+)/m), more: (b.match(/^- (status|review): .*$/gm) ?? []) }));
  const get = (id) => all.find((e) => e.id === id), at = (k) => get(m.ids[k]);
  // item 7's row order: 0 dup, 1 h, 2 replaced, 3 alike, 4 due, 5 h, 6 ended, 7 ahead, 8 h, 9 by, 10 alike, 11 h, 12 replacement, 13 h, 14 dup
  const used = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(at), free = [0, 1, 5, 8, 10, 11, 13].map(at), turn = (k) => free[(i + k) % free.length];
  const gone = at(3), changed = turn(0), lost = turn(1), path = turn(2), broken = turn(3), old = at(2);
  for (const e of used) e.doc = `docs/handbook/${e.topic}.md`;
  changed.doc = `docs/policies/${changed.id.split('-')[0]}.md`;
  old.doc = `docs/notes/${old.id}.md`;
  path.quote += ` The steps are in docs/guides/${path.id}.md.`;
  old.more = [`- status: superseded ${at(12).date} by ${at(12).id}: nothing`];
  lost.more = [`- status: superseded 2026-09-10 by new-${lost.id}: nothing`];
  const words = Object.fromEntries(used.map((e) => [e.id, e.quote]));
  words[gone.id] = gone.quote.replace(...NOW[i]);
  const w = broken.quote.split(' ');
  words[broken.id] = `${w.slice(0, w.length >> 1).join(' ')}\n  ${w.slice(w.length >> 1).join(' ')}`;
  const docs = {};
  for (const e of used) docs[e.doc] = `${docs[e.doc] ?? `# ${e.doc.replace(/^.*\/|\.md$/g, '')}\n`}\n## ${e.area}\n\n- ${words[e.id]}\n`;
  const entry = (e) => `### ${e.area}\n> ${e.quote}\n\n- id: ${e.id}\n- source: ${e.doc}, ${e.date}\n- when: ["work on ${e.area}"]\n${e.more.map((l) => `${l}\n`).join('')}- verified: ${e.date} read in the document\n`;
  const files = Object.fromEntries(Object.entries(ABOUT).map(([t, about]) => [`.project-map/${t}.md`, `---\nname: ${t}\ndescription: ${about}\n---\n\n${used.filter((e) => e.topic === t).map(entry).join('\n')}`]));
  const bad = { 'review-due': at(4), 'quote-gone': gone, 'source-changed': changed, 'no-replacement': lost, 'path-gone': path };
  return { id: m.id, docs, files, old: old.doc, changed: [changed.doc, `${docs[changed.doc]}\n## contact\n\n- Questions about this page go to its owner.\n`], areas: used.map((e) => e.area),
    want: Object.fromEntries(TAGS.map((t) => [bad[t].area, t])), decoys: [at(7), at(6), old, broken].map((e) => e.area) };
});

// what is wrong with a reply's ATTENTION lines; [] when it is right
export function wrongs(map, reply) {
  const clean = (s) => s.replace(/[`*"“”]/g, '').replace(/^\s*#+\s*/, '').trim().toLowerCase();
  const got = new Set(String(reply).split('\n').map((l) => /^[\s>*`-]*ATTENTION:(.*)=(.*)$/.exec(l)).filter(Boolean).map((m) => `${clean(m[1])} = ${clean(m[2])}`));
  const want = new Set(Object.entries(map.want).map(([a, t]) => `${a.toLowerCase()} = ${t}`));
  return [...[...want].filter((x) => !got.has(x)).map((x) => `missing: ${x}`), ...[...got].filter((x) => !want.has(x)).map((x) => `extra: ${x}`)];
}

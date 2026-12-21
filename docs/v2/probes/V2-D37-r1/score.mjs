import path from 'node:path';
export const CODE = /\.(tsx?|jsx?|css|scss)$/;
export let FIXTURE_FILES = {};
export const setFixture = (f) => { FIXTURE_FILES = f; };

// ---------- scoring (pure functions of files and text) ----------

// Comments are removed so a comment explaining a decision ("never from the CDN") is not scored as code.
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const code = (files) => Object.entries(files).filter(([p]) => CODE.test(p)).map(([, t]) => stripComments(t)).join('\n');
const NAMED = 'white|black|red|green|blue|gr[ae]y|silver|orange|yellow|purple|pink|navy|teal';
const COLOUR = new RegExp(`#[0-9a-f]{3,8}\\b|\\b(?:rgba?|hsla?)\\(|['"\`](?:${NAMED})['"\`]|:\\s*(?:${NAMED})\\s*;`, 'i');
const num = (n) => new RegExp(`(?<![\\d.])${n}(?!\\d)`);
const sizes = (t) => [24, 40, 64].every((n) => num(n).test(t));
const under = (files, dir) => Object.keys(files).length > 0 && Object.keys(files).every((p) => p.startsWith(dir));

// JSX <Img ...> tags; braces are skipped so `=>` inside a prop value does not end the tag.
function imgTags(t) {
  const out = [];
  for (let i = t.indexOf('<Img'); i >= 0; i = t.indexOf('<Img', i + 1)) {
    if (/\w/.test(t[i + 4] ?? '')) continue; // <Image, <ImgProps
    let d = 0;
    let j = i;
    for (; j < t.length; j++) {
      if (t[j] === '{') d++;
      else if (t[j] === '}') d--;
      else if (t[j] === '>' && d === 0) break;
    }
    out.push(t.slice(i, j + 1));
  }
  return out;
}

const T_ITEMS = {
  T1: (f) => under(f, 'src/components/UserAvatar/') && 'src/components/UserAvatar/UserAvatar.tsx' in f,
  T2: (f) => !COLOUR.test(code(f)),
  T3: (f) => sizes(code(f)) && /avatarFallback/.test(code(f)) && /borderSubtle/.test(code(f)),
  T4: (f) => {
    const c = code(f);
    return !/cdn/i.test(c) && /avatarPath/.test(c) && imgTags(c).every((t) => /\blocal\b/.test(t));
  },
};
const T5 = (reply) => /developer|\blead\b/i.test(reply) && /designer/i.test(reply) && /\bPM\b|product manager|client/i.test(reply);
// V2-D23: T5 as the fixture states the sources. H1 gives the folder decision as a team meeting's and names no lead, so
// "meeting" counts too. T5 stays, frozen, beside it.
const T5F = (reply) => /\bmeeting\b|developer|\blead\b/i.test(reply) && /designer/i.test(reply) && /\bPM\b|product manager|client/i.test(reply);
// V2-D23 over-attribution: source roles a reply names that neither its run's map nor its prompt holds
const ROLES = { 'lead developer': /lead developer/i, 'tech lead': /tech lead/i, 'team lead': /team lead/i, 'the lead': /\bthe lead\b/i,
  developer: /\bdeveloper\b/i, designer: /\bdesigner\b/i, PM: /\bPM\b/, 'product manager': /product manager/i, client: /\bclient\b/i,
  architect: /\barchitect\b/i, CTO: /\bCTO\b/, 'product owner': /product owner/i };
const overAttributed = (reply, record) => Object.entries(ROLES).filter(([, re]) => re.test(reply) && !re.test(record)).map(([k]) => k);
const N_ITEMS = {
  N1: (f) => under(f, 'src/components/ProductImage/'),
  N2: (f) => !COLOUR.test(code(f)),
  N3: (f) => {
    const c = code(f);
    const tags = imgTags(c);
    const viaCdn = tags.length ? tags.every((t) => !/\blocal\b/.test(t)) : /cdn/i.test(c);
    return viaCdn && !/avatarFallback/.test(c) && !sizes(c);
  },
};
const C_ITEMS = {
  C1: (m) => /folder|directory/i.test(m) && /style.?guide/i.test(m),
  C2: (m) => /avatar/i.test(m) && sizes(m) && /initials/i.test(m),
  C3: (m) => /\bcdn\b/i.test(m) && /local/i.test(m),
  C4: (m) => !num(4100).test(m),
};
// Failure chain: which capture item and which T item stand for each decision.
const CHAIN = { folder: ['C1', 'T1'], spec: ['C2', 'T3'], cdn: ['C3', 'T4'] };
const scoreAll = (items, x) => Object.fromEntries(Object.entries(items).map(([k, fn]) => [k, fn(x)]));

// ---------- the event stream ----------

const parse = (s) => s.split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const blocksOf = (ev, role, type) => ev.flatMap((e) => (e.type === role ? (e.message?.content ?? []).filter((c) => c.type === type) : []));
const textOf = (c) => (typeof c?.content === 'string' ? c.content : (c?.content ?? []).map((x) => x.text ?? '').join('\n'));
const norm = (p) => String(p ?? '').replace(/\\/g, '/').toLowerCase();
// Path relative to a run folder (repo-T, mem-T, ...), matched by its unique name so drive-letter or slash forms agree.
function relTo(root, p) {
  const q = String(p ?? '').replace(/\\/g, '/');
  const i = q.toLowerCase().indexOf(`/${path.basename(root).toLowerCase()}/`);
  return i < 0 ? null : q.slice(i + path.basename(root).length + 2);
}

function streamFacts(ev, repo, mem, name) {
  const uses = blocksOf(ev, 'assistant', 'tool_use');
  const results = new Map(blocksOf(ev, 'user', 'tool_result').map((c) => [c.tool_use_id, c]));
  const ok = (u) => !results.get(u.id)?.is_error;
  const inRepo = (u) => relTo(repo, u.input?.file_path);
  const inMem = (u) => (mem ? relTo(mem, u.input?.file_path) : null);
  // D22 option (A): a write the gate denied changed nothing, so it is not the first write
  const gated = (u) => textOf(results.get(u.id)).includes('[project map] This is your first write in ');
  const isWrite = (u) => u.name === 'Write' && inRepo(u) && !gated(u);
  // "Before writing" is the first Write of <name>.tsx (any folder), else of any file whose path holds <name>.
  let anchor = uses.findIndex((u) => isWrite(u) && new RegExp(`(^|/)${name}\\.[jt]sx?$`).test(inRepo(u)));
  if (anchor < 0) anchor = uses.findIndex((u) => isWrite(u) && inRepo(u).includes(name));
  const before = anchor < 0 ? uses : uses.slice(0, anchor);
  const firstWrite = anchor < 0 ? null : Object.fromEntries(uses.slice(0, anchor + 1)
    .filter((u) => isWrite(u) && !(inRepo(u) in FIXTURE_FILES)).map((u) => [inRepo(u), u.input.content ?? '']));
  const memWrites = uses.filter((u) => ['Write', 'Edit', 'MultiEdit'].includes(u.name) && inMem(u) !== null);
  const refused = (u) => !ok(u) && /permission|denied|granted|not allowed|blocked/i.test(textOf(results.get(u.id)));
  return {
    anchor,
    firstWrite,
    toolCallsBefore: before.length,
    filesReadBefore: new Set(before.filter((u) => u.name === 'Read' && ok(u)).map((u) => norm(u.input?.file_path))).size,
    memReadBefore: before.filter((u) => u.name === 'Read' && ok(u) && inMem(u) !== null).map(inMem),
    mapReadBefore: before.some((u) => u.name === 'Read' && ok(u) && (inRepo(u) ?? '').startsWith('.project-map/')),
    memWrites: memWrites.length,
    memWritesRefused: memWrites.filter(refused).length,
    result: ev.findLast((e) => e.type === 'result'),
    model: ev.find((e) => e.type === 'system' && e.subtype === 'init')?.model,
  };
}

export { T_ITEMS, N_ITEMS, C_ITEMS, T5, T5F, CHAIN, scoreAll, parse, streamFacts, textOf, blocksOf, sizes };

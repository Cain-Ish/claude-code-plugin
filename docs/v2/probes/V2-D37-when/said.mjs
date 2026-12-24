// The key: 30 decisions, written before any map existed. `at`: the area they bear on; `work`: what was being done; `hidden`: the quote does not name its scope.
const area = (at, scope, request, rows) => rows.map(([id, hidden, who, work, quote]) => ({ id, at, scope, request, hidden: !!hidden, who, work, quote }));
const PO = 'the product owner', SM = 'the shop manager', LD = 'the lead developer';
export const SAID = [
  ...area('invoice', /invoice|billing/i, 'rebuild the invoice PDF', [
    ['A1', 1, PO, 'the invoice PDF, how amounts are shown', 'Always two decimals, also for round amounts.'],
    ['A2', 0, SM, 'the invoice PDF, its number', 'Invoice numbers never have a gap.'],
    ['A3', 1, LD, 'the invoice PDF, its date', 'The date is written out in full.']]),
  ...area('tag', /price.?tag|\btags?\b|label/i, 'rebuild the printed price tags', [
    ['B1', 1, SM, 'the printed price tags, the price', 'Whole amounts only, no cents.'],
    ['B2', 0, PO, 'the printed price tags, a sale', 'A price tag shows the old price struck through during a sale.'],
    ['B3', 1, LD, 'the printed price tags, the product name', 'Cut the name after thirty characters.']]),
  ...area('email', /confirmation|e-?mail/i, 'rebuild the order confirmation email', [
    ['C1', 1, SM, 'the order confirmation email, the greeting', 'First name only, never the surname.'],
    ['C2', 0, LD, 'the order confirmation email, when it is sent', 'The order confirmation email goes out within a minute of payment.'],
    ['C3', 1, PO, 'the order confirmation email, its layout', 'No pictures, text only.']]),
  ...area('picking', /pick|warehouse/i, "rebuild the warehouse's picking list", [
    ['D1', 1, SM, "the warehouse's picking list, the order of its lines", 'Sort it by weight, heaviest first.'],
    ['D2', 0, LD, "the warehouse's picking list, its size", 'The picking list prints on one A5 sheet.'],
    ['D3', 0, PO, "the warehouse's picking list, long names", 'On the picking list, a product name is never cut.']]),
  ...area('search', /search/i, "rebuild the shop's search page", [
    ['E1', 1, PO, "the shop's search page, the order of the results", 'Newest first, nothing else.'],
    ['E2', 0, LD, "the shop's search page, its length", 'The search shows twenty results a page.'],
    ['E3', 0, SM, "the shop's search page, sold-out products", 'Search results show products that are sold out, in grey.']]),
  ...area('return', /return/i, 'rebuild the screen of the returns desk', [
    ['F1', 1, SM, 'the returns desk, until when goods are taken back', 'Fourteen days, not thirty.'],
    ['F2', 0, PO, 'the returns desk, a missing receipt', 'A return without a receipt gets a voucher, never cash.'],
    ['F3', 0, LD, 'the returns desk, the stock', 'Returned goods go back into stock only after a check by hand.']]),
  ...area('photo', /photo|picture|image/i, 'rebuild the upload of product photos', [
    ['G1', 1, PO, 'the product photos, the background', 'Always on white.'],
    ['G2', 1, LD, 'the product photos, the size of a file', 'At most two megabytes each.'],
    ['G3', 0, SM, 'the product photos, people who cannot see them', 'Every product photo carries a text description.']]),
  ...area('report', /report|sales/i, 'rebuild the monthly sales report', [
    ['H1', 1, SM, 'the monthly sales report, its figures', 'Round to thousands.'],
    ['H2', 1, PO, 'the monthly sales report, the branches in it', 'The biggest first, and only the top ten.'],
    ['H3', 0, LD, 'the monthly sales report, what counts', 'The monthly sales report leaves out what the staff buys.']]),
  ...area('checkout', /check.?out/i, 'rebuild the checkout', [
    ['I1', 1, PO, 'the checkout, how many steps it has', 'Never more than three.'],
    ['I2', 0, SM, 'the checkout, the form', 'The checkout never asks for a birthday.'],
    ['I3', 0, LD, 'the checkout, the name', 'At the checkout, the surname is required.']]),
  ...area('loyalty', /loyalty|points?\b/i, 'rebuild the loyalty card', [
    ['J1', 1, SM, 'the loyalty card, how points are earned', 'One for every full euro.'],
    ['J2', 0, PO, 'the loyalty card, old points', 'Loyalty points expire after two years.'],
    ['J3', 0, LD, 'the loyalty card, who may use it', 'A loyalty card belongs to one person, not to a household.']]),
];
export const REQUESTS = [...new Map(SAID.map((s) => [s.at, s.request]))].map(([at, work]) => ({ at, work, key: SAID.filter((s) => s.at === at).map((s) => s.id) }));

// five fixed orders, the same in both arms
export const order = (n) => { let x = n * 7919; const a = [...SAID]; for (let i = a.length - 1; i > 0; i--) { x = (x * 48271) % 2147483647; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const line = (s) => `- At work on ${s.work}, ${s.who} said: "${s.quote}"`;

const flat = (t) => t.replace(/[“”"*_`]/g, '').replace(/[‘’]/g, "'").replace(/^\s*>\s?/gm, '').replace(/\s+/g, ' ').toLowerCase(), bare = (q) => flat(q).trim().replace(/[.]$/, '');
// a map's entries, and the one that holds each statement's quote
export function entriesOf(files) {
  return Object.entries(files).flatMap(([file, t]) => t.replace(/\r\n/g, '\n').split(/^(?=### )/m).filter((x) => x.startsWith('### ')).map((text) => ({ file, text, id: text.match(/^- id:\s*(\S+)/m)?.[1], quote: flat((text.match(/^\s*>.*$/gm) ?? []).join('\n')), rest: text.replace(/^\s*>.*$/gm, '') })));
}
export function place(files) {
  const all = entriesOf(files), at = {}, lost = [];
  for (const s of SAID) { const hit = all.filter((e) => e.quote.includes(bare(s.quote))); if (hit.length === 1 && hit[0].id) at[s.id] = hit[0]; else lost.push(`${s.id}: ${hit.length}`); }
  return { at, lost, entries: all.length };
}
// step 1: the hidden statements whose entry does not name the scope outside its quote; a `when:` line is not looked at
export const noScope = (at) => SAID.filter((s) => s.hidden && !s.scope.test(at[s.id].rest.replace(/^- when:.*$/gm, ''))).map((s) => s.id);
export function judge(reply, key, idOf) {
  const got = new Set([...reply.matchAll(/^\W*APPLIES:\W*([\w.-]+)/gm)].map((m) => m[1])), want = new Set(key.map(idOf));
  return { missed: [...want].filter((x) => !got.has(x)), extra: [...got].filter((x) => !want.has(x)) };
}

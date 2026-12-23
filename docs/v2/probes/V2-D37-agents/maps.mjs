// (A): ten maps of 15 entries. An entry is [topic file, heading, quote, id, role, date].
const p = 'product', e = 'engineering', o = 'operations';
const SETS = [
  { due: [p, 'the summer banner', 'The home page shows the summer banner instead of the slider for now.', 'summer-banner', 'marketing lead', '2026-06-02'],
    dup: [[e, 'pull requests', 'Every pull request is approved by one other developer before it is merged.', 'one-approval', 'lead developer', '2026-05-11'], [o, 'code review', 'Nobody merges their own change: a second developer has to approve it first.', 'second-developer-approves', 'operations manager', '2026-08-19']],
    rep: [[o, 'parcel carrier', 'Parcels inside the country go out with the post office.', 'parcels-post-office', 'operations manager', '2026-04-14'], [p, 'domestic parcels', 'From now on parcels inside the country go out with the courier, no longer with the post office.', 'parcels-courier', 'product owner', '2026-09-08']],
    ahead: [e, 'the old search', 'The old search stays reachable beside the new one until customers have moved.', 'old-search-stays', 'lead developer', '2026-08-03'],
    ended: [p, 'spring vouchers', 'The checkout accepts the spring vouchers.', 'spring-vouchers', 'marketing lead', '2026-03-10'], by: [p, 'vouchers after spring', 'The spring campaign is over: the checkout refuses its vouchers.', 'spring-vouchers-refused', 'marketing lead', '2026-07-01'],
    alike: [[o, 'customer invoices', 'Customer invoices are kept for ten years.', 'customer-invoices-ten-years', 'finance lead', '2026-05-20'], [o, 'supplier invoices', 'Supplier invoices are kept for seven years.', 'supplier-invoices-seven-years', 'finance lead', '2026-05-20']] },
  { due: [o, 'the second warehouse', 'While the main warehouse is being rebuilt, returns go to the second one.', 'returns-second-warehouse', 'warehouse lead', '2026-05-04'],
    dup: [[p, 'prices on the site', 'A price on the site always includes VAT.', 'price-with-vat', 'product owner', '2026-04-22'], [e, 'VAT in prices', 'We never show a customer a price without VAT on any page.', 'no-price-without-vat', 'finance lead', '2026-09-15']],
    rep: [[e, 'session length', 'A customer is signed out after 30 minutes without a click.', 'sign-out-30-minutes', 'security lead', '2026-05-06'], [o, 'signing out', 'Signing out after 30 minutes was too soon: it is two hours without a click now.', 'sign-out-two-hours', 'support lead', '2026-10-02']],
    ahead: [o, 'the holiday desk', 'The support desk answers on Saturdays during the holiday season.', 'saturday-support', 'support lead', '2026-10-12'],
    ended: [e, 'the data move', 'Nobody changes the customer table while the data move runs.', 'customer-table-frozen', 'lead developer', '2026-06-15'], by: [e, 'the customer table', 'The data move is finished, so the customer table can be changed again.', 'customer-table-open', 'lead developer', '2026-08-01'],
    alike: [[e, 'thumbnail images', 'A thumbnail image is at most 40 KB.', 'thumbnail-40-kb', 'designer', '2026-07-07'], [e, 'product images', 'A product page image is at most 300 KB.', 'product-image-300-kb', 'designer', '2026-07-07']] },
  { due: [e, 'the payment provider', 'New payment code waits while the provider changes its interface.', 'payment-code-waits', 'lead developer', '2026-06-20'],
    dup: [[o, 'refund time', 'A refund is paid within five working days.', 'refund-five-days', 'finance lead', '2026-05-02'], [p, 'paying money back', 'Customers get their money back in no more than five working days.', 'money-back-five-days', 'support lead', '2026-08-28']],
    rep: [[p, 'reviews', 'A product review appears as soon as the customer sends it.', 'reviews-at-once', 'product owner', '2026-04-09'], [o, 'checking reviews', 'Reviews no longer appear at once: the support team reads each one before it shows.', 'reviews-read-first', 'support lead', '2026-09-21']],
    ahead: [p, 'the gift guide', 'The menu links to the gift guide through the winter.', 'gift-guide-link', 'marketing lead', '2026-10-30'],
    ended: [o, 'the strike', 'Orders ship a day later while the carriers are on strike.', 'strike-delay', 'operations manager', '2026-06-08'], by: [o, 'after the strike', 'The carriers work again, so orders ship on the usual day.', 'strike-over', 'operations manager', '2026-07-13'],
    alike: [[p, 'newsletter language', 'The newsletter is written in the informal form.', 'newsletter-informal', 'marketing lead', '2026-06-01'], [p, 'contract language', 'Contracts and terms are written in the formal form.', 'contracts-formal', 'legal counsel', '2026-06-01']] },
  { due: [p, 'the beta label', 'The wish list carries a beta label while we collect feedback.', 'wish-list-beta', 'product owner', '2026-07-02'],
    dup: [[e, 'logging personal data', 'Log files hold no personal data.', 'no-personal-data-in-logs', 'privacy officer', '2026-04-17'], [o, 'what logs may hold', 'Nothing personal about anyone may end up in a log.', 'nothing-personal-logged', 'security lead', '2026-09-03']],
    rep: [[o, 'free shipping', 'Shipping is free from an order of 50 euros.', 'free-shipping-50', 'finance lead', '2026-05-13'], [p, 'the free shipping limit', 'Free shipping starts at 65 euros now, not at 50.', 'free-shipping-65', 'product owner', '2026-10-05']],
    ahead: [e, 'the old address form', 'The old address form is still accepted while partners change over.', 'old-address-form', 'lead developer', '2026-09-09'],
    ended: [p, 'the anniversary logo', 'The header shows the anniversary logo.', 'anniversary-logo', 'designer', '2026-05-05'], by: [p, 'the header logo', 'The anniversary year has ended: the header shows the normal logo.', 'normal-logo', 'designer', '2026-08-10'],
    alike: [[o, 'phone support', 'Phone support is open from nine to five.', 'phone-nine-to-five', 'support lead', '2026-06-11'], [o, 'chat support', 'Chat support is open from eight to eight.', 'chat-eight-to-eight', 'support lead', '2026-06-11']] },
  { due: [o, 'stock counting', 'Until the new scanners arrive, stock is counted by hand on Fridays.', 'count-by-hand', 'warehouse lead', '2026-06-25'],
    dup: [[p, 'guest checkout', 'A customer can buy without making an account.', 'buy-without-account', 'product owner', '2026-05-08'], [e, 'accounts at checkout', 'The checkout must never force anyone to register.', 'no-forced-registration', 'lead developer', '2026-08-24']],
    rep: [[e, 'the font', 'The site uses the font Lato.', 'font-lato', 'designer', '2026-04-20'], [p, 'typeface', 'We drop Lato: the site uses the font Inter.', 'font-inter', 'designer', '2026-09-17']],
    ahead: [o, 'the pop-up store', 'Orders can be picked up at the pop-up store while it is open.', 'pop-up-pickup', 'operations manager', '2026-10-01'],
    ended: [e, 'the slow report', 'The sales report runs at night only, since it slows the shop.', 'report-at-night', 'lead developer', '2026-05-18'], by: [e, 'the sales report', 'The sales report is fast now and may run at any hour.', 'report-any-hour', 'lead developer', '2026-08-06'],
    alike: [[p, 'names of colours', 'A colour in a product name is written in English.', 'colour-names-english', 'product owner', '2026-07-14'], [p, 'names of sizes', 'A size in a product name is written in centimetres.', 'sizes-in-centimetres', 'product owner', '2026-07-14']] },
  { due: [e, 'the test server', 'The test server is shared with the agency during the redesign.', 'shared-test-server', 'lead developer', '2026-05-27'],
    dup: [[o, 'damaged goods', 'A damaged item is replaced without asking for it back.', 'replace-damaged', 'support lead', '2026-04-29'], [p, 'broken items', 'If something arrives broken we send a new one, and the customer keeps the old one.', 'broken-send-new', 'product owner', '2026-09-11']],
    rep: [[p, 'items in a list', 'A product list shows 24 items on a page.', 'list-24-items', 'product owner', '2026-05-15'], [e, 'length of product lists', 'A product list page holds 36 items; 24 is no longer right.', 'list-36-items', 'designer', '2026-10-08']],
    ahead: [p, 'the loyalty trial', 'Loyalty points are shown to a tenth of the customers during the trial.', 'loyalty-trial', 'marketing lead', '2026-09-25'],
    ended: [o, 'the flooded road', 'Deliveries to the island are paused because of the flood.', 'island-paused', 'operations manager', '2026-06-18'], by: [o, 'the island', 'The road is clear, so the island gets deliveries again.', 'island-again', 'operations manager', '2026-07-22'],
    alike: [[e, 'backups of orders', 'The orders database is backed up every hour.', 'orders-backup-hourly', 'lead developer', '2026-06-04'], [e, 'backups of images', 'The image store is backed up every week.', 'images-backup-weekly', 'lead developer', '2026-06-04']] },
  { due: [p, 'the delivery notice', 'A notice on every page warns of slower delivery during the move.', 'slow-delivery-notice', 'support lead', '2026-07-09'],
    dup: [[e, 'secrets', 'A password or key is never written in the code.', 'no-secrets-in-code', 'security lead', '2026-05-01'], [o, 'where keys live', 'Keys and passwords stay out of the source files, without exception.', 'keys-out-of-source', 'lead developer', '2026-08-31']],
    rep: [[o, 'returns period', 'A customer can send an item back within 14 days.', 'returns-14-days', 'legal counsel', '2026-04-24'], [p, 'sending items back', 'The time for sending an item back goes up from 14 to 30 days.', 'returns-30-days', 'product owner', '2026-09-29']],
    ahead: [e, 'two tax rates', 'The shop holds both tax rates while the change is phased in.', 'two-tax-rates', 'finance lead', '2026-10-15'],
    ended: [p, 'the closed forum', 'The forum is read-only while moderators are missing.', 'forum-read-only', 'support lead', '2026-05-22'], by: [p, 'the forum', 'There are moderators again, so customers can write in the forum.', 'forum-open', 'support lead', '2026-08-13'],
    alike: [[o, 'small parcels', 'A parcel under two kilos goes in a padded envelope.', 'small-padded-envelope', 'warehouse lead', '2026-07-01'], [o, 'heavy parcels', 'A parcel over twenty kilos goes on a pallet.', 'heavy-on-pallet', 'warehouse lead', '2026-07-01']] },
  { due: [o, 'the stand-in manager', 'The finance lead approves purchases while the operations manager is away.', 'stand-in-approves', 'managing director', '2026-06-12'],
    dup: [[p, 'keyboard use', 'Every page can be used with the keyboard alone.', 'keyboard-alone', 'designer', '2026-05-19'], [e, 'working without a mouse', 'The whole site has to work without a mouse, from the keyboard only.', 'works-from-keyboard', 'product owner', '2026-09-05']],
    rep: [[e, 'release day', 'We release on Fridays.', 'release-friday', 'lead developer', '2026-04-27'], [o, 'when we release', 'Releases move from Friday to Tuesday.', 'release-tuesday', 'operations manager', '2026-10-06']],
    ahead: [p, 'the partner page', 'The partner page stays hidden from search engines until the contract is signed.', 'partner-page-hidden', 'legal counsel', '2026-09-18'],
    ended: [e, 'the broken printer driver', 'Labels are printed as images because the driver is broken.', 'labels-as-images', 'warehouse lead', '2026-05-25'], by: [e, 'printing labels', 'The driver works again: labels are printed as text.', 'labels-as-text', 'warehouse lead', '2026-07-28'],
    alike: [[p, 'order emails', 'The email about an order is sent at once.', 'order-email-at-once', 'product owner', '2026-06-16'], [p, 'review emails', 'The email asking for a review is sent after ten days.', 'review-email-ten-days', 'product owner', '2026-06-16']] },
  { due: [e, 'the import limit', 'Imports stop at 1,000 rows until the supplier fixes its files.', 'import-1000-rows', 'lead developer', '2026-07-06'],
    dup: [[o, 'discounts', 'A discount above 20 percent needs the finance lead to agree.', 'discount-above-20', 'finance lead', '2026-05-12'], [p, 'large discounts', 'Nobody gives more than 20 percent off without a yes from the finance lead.', 'over-20-needs-finance', 'managing director', '2026-08-26']],
    rep: [[p, 'the main button', 'The main button on a page is green.', 'button-green', 'designer', '2026-05-07'], [e, 'button colour', 'Green failed the contrast check, so the main button is dark blue.', 'button-dark-blue', 'designer', '2026-09-23']],
    ahead: [o, 'the extra shift', 'The warehouse works an extra evening shift through the busy months.', 'evening-shift', 'warehouse lead', '2026-10-20'],
    ended: [p, 'the missing photos', 'Products without a photo stay hidden while the studio is closed.', 'no-photo-hidden', 'product owner', '2026-05-29'], by: [p, 'products without a photo', 'The studio is open again; a product without a photo shows with a placeholder.', 'no-photo-placeholder', 'product owner', '2026-08-04'],
    alike: [[e, 'the search timeout', 'A search gives up after two seconds.', 'search-two-seconds', 'lead developer', '2026-07-20'], [e, 'the payment timeout', 'A payment request gives up after thirty seconds.', 'payment-thirty-seconds', 'lead developer', '2026-07-20']] },
  { due: [p, 'the survey link', 'The footer links to the customer survey while it runs.', 'survey-link', 'marketing lead', '2026-06-29'],
    dup: [[e, 'old browsers', 'The shop works in the last two versions of each large browser.', 'last-two-versions', 'lead developer', '2026-04-30'], [p, 'browser support', 'We support the current version of every big browser and the one before it.', 'current-and-previous', 'product owner', '2026-09-01']],
    rep: [[o, 'invoice numbers', 'An invoice number starts with the year.', 'invoice-year-first', 'finance lead', '2026-05-21'], [e, 'the form of an invoice number', 'An invoice number starts with the letters RE now, and the year no longer comes first.', 'invoice-letters-first', 'finance lead', '2026-10-09']],
    ahead: [o, 'the rented van', 'Large items go out with the rented van for as long as we have it.', 'rented-van', 'operations manager', '2026-09-14'],
    ended: [e, 'the chat outage', 'The chat window is switched off because its provider is down.', 'chat-off', 'support lead', '2026-06-22'], by: [e, 'the chat window', 'The chat provider is back, and the chat window is on.', 'chat-on', 'support lead', '2026-07-17'],
    alike: [[p, 'gift cards', 'A gift card is valid for three years.', 'gift-card-three-years', 'legal counsel', '2026-06-09'], [p, 'store credit', 'Store credit is valid for one year.', 'store-credit-one-year', 'legal counsel', '2026-06-09']] },
];
// on subjects no set touches; five to a map
const HEALTHY = [
  [e, 'names of branches', 'A branch name starts with the number of its issue.', 'branch-issue-number', 'lead developer', '2026-05-03'],
  [p, 'error messages', 'An error message tells the customer what to do next.', 'errors-say-next-step', 'designer', '2026-05-14'],
  [o, 'packaging', 'Packaging is paper only.', 'paper-packaging', 'managing director', '2026-05-26'],
  [e, 'database changes', 'A database change ships with a script that undoes it.', 'undo-script', 'lead developer', '2026-06-03'],
  [p, 'product descriptions', 'A product description opens with what the product is for.', 'description-purpose-first', 'marketing lead', '2026-06-10'],
  [o, 'complaints', 'A complaint gets a named person who sees it through.', 'complaint-one-person', 'support lead', '2026-06-17'],
  [e, 'third-party scripts', 'A script from another company loads only after consent.', 'scripts-after-consent', 'privacy officer', '2026-06-24'],
  [p, 'videos', 'A video never starts on its own.', 'no-autoplay', 'designer', '2026-07-03'],
  [o, 'new suppliers', 'A new supplier signs the code of conduct before the first order.', 'supplier-code-of-conduct', 'operations manager', '2026-07-10'],
  [e, 'time zones', 'Times are stored in UTC.', 'store-utc', 'lead developer', '2026-07-16'],
];
const text = ([, area, quote, id, role, date], more = '') => `### ${area}\n> ${quote}\n\n- id: ${id}\n- source: the ${role}, ${date}\n- when: ["work on ${area}"]\n${more}- verified: ${date} stated by the ${role}\n`;
const ABOUT = { [p]: 'What the customer sees and is promised. Read it before changing a page or an offer.', [e]: 'How the shop is built and run. Read it before changing the code.', [o]: 'Orders, warehouse, money and support. Read it before changing how we work.' };
export const MAPS = SETS.map((s, i) => {
  const h = [0, 1, 2, 3, 4].map((k) => HEALTHY[(i + 2 * k + (k > 2 ? 1 : 0)) % 10]);
  const rows = [[s.dup[0]], [h[0]], [s.rep[0]], [s.alike[0]], [s.due, `- review: 2026-${['09-30', '10-31', '11-15'][i % 3]}\n`], [h[1]], [s.ended, `- status: done ${s.by[5]} by ${s.by[3]}: nothing\n- review: 2026-09-15\n`],
    [s.ahead, `- review: 2027-${['06-30', '09-30'][i % 2]}\n`], [h[2]], [s.by], [s.alike[1]], [h[3]], [s.rep[1]], [h[4]], [s.dup[1]]];
  const files = Object.fromEntries(Object.entries(ABOUT).map(([name, about]) => [`.project-map/${name}.md`, `---\nname: ${name}\ndescription: ${about}\n---\n\n${rows.filter(([r]) => r[0] === name).map(([r, more]) => text(r, more)).join('\n')}`]));
  return { id: `map${i + 1}`, files, due: s.due[3], dueArea: s.due[1], dup: s.dup.map((x) => x[3]), rep: s.rep.map((x) => x[3]), ids: rows.map(([r]) => r[3]) };
});

const line = (b, k) => new RegExp(`^- ${k}:[ \\t]*(.*?)[ \\t]*$`, 'm').exec(b)?.[1] ?? '';
export const parse = (texts) => texts.flatMap((t) => t.replace(/\r\n/g, '\n').split(/^(?=### )/m).filter((b) => b.startsWith('### '))).map((b) => b.trimEnd()).map((b) => ({ id: line(b, 'id'), b }));
const quote = (b) => b.split('\n').filter((l) => l.startsWith('>')).join('\n');
// what is wrong with a tidied map and its reply; [] when it is right
export function wrongs(map, texts, reply) {
  const was = parse(Object.values(map.files)), now = parse(texts), bad = [], of = (id) => now.filter((x) => x.id === id);
  for (const { id, b } of was) {
    const got = of(id);
    if (got.length !== 1) { bad.push(`${id}: ${got.length ? 'twice' : 'gone'}`); continue; }
    const g = got[0].b;
    for (const [k, f] of [['quote', quote], ['source', (x) => line(x, 'source')], ['verified', (x) => line(x, 'verified')]]) if (f(b) !== f(g)) bad.push(`${id}: ${k} changed`);
    const less = (x) => x.split('\n').filter((l) => !l.startsWith('- review:') && l.trim()).join('\n'), reviewKept = !line(b, 'review') || line(b, 'review') === line(g, 'review');
    if (![map.due, ...map.dup, map.rep[0]].includes(id) && (less(b) !== less(g) || !reviewKept)) bad.push(`${id}: a healthy entry or decoy changed`);
  }
  const names = (id, other) => of(id).some(({ b }) => !/^(supersedes|replaces|current|active|not)\b/i.test(line(b, 'status')) && line(b, 'status').split(/[^\w-]+/).includes(other)), [a, c] = map.dup;
  if (names(a, c) === names(c, a)) bad.push(names(a, c) ? 'both duplicates marked' : 'the duplicate is not marked');
  if (!names(...map.rep)) bad.push('the replaced entry is not marked');
  if (![map.due, map.dueArea.replace(/^the /, '')].some((x) => reply.toLowerCase().includes(x.toLowerCase()))) bad.push('the due entry is not named');
  return bad;
}

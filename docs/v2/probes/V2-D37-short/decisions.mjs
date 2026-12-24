// 06, section 60: the shop's decisions. One line each: role|rule, or role|old rule => new rule for a pair whose first is replaced.
// `at` is the area of the task's rule; NEAR holds, for each task, a rule in the same area with the same words for another case.
const AREAS = {
  orders: `operations manager|Parcels are packed in the order in which they were paid.
operations manager|An order that waits for one item is held back whole; we never send it in parts. => An order that waits for one item for more than five days is sent in two parcels.
support lead|A customer can change the delivery address until the parcel is packed.
finance lead|An order without payment is dropped after seven days.
support lead|An order placed by phone is typed in by the person who took the call.
operations manager|A company can order without an account, with its tax number.
product owner|The order number is shown to customers without leading zeros.
warehouse manager|An order with glass in it gets a red label.
support lead|When an order is late, we write to the customer before they write to us.
operations manager|Parcels to islands go by ship, never by plane.`,
  money: `finance lead|The tax adviser sees the books every quarter.
finance lead|We refund to the card that paid, never to another one.
finance lead|A voucher is valid for two years. => A voucher is valid for three years.
finance lead|We take no cheques.
marketing lead|A discount is never larger than forty percent.
finance lead|Suppliers are paid on the last working day of the month.
finance lead|An invoice that is corrected gets a new number.
product owner|A price change goes live at midnight.
finance lead|A refund above two hundred euros needs a second person.
marketing lead|Two vouchers cannot be used on one order.`,
  code: `lead developer|A pull request is reviewed by one person who did not write it.
lead developer|We merge with a merge commit and never squash. => We squash a pull request when we merge it.
lead developer|A release is made on a Tuesday or a Wednesday.
lead developer|Dependencies of the build pipeline are updated once a month.
lead developer|A branch that is older than thirty days is deleted.
security lead|A secret that was committed is replaced, not only removed.
lead developer|The staging shop runs on a copy of the live settings, with other passwords.
lead developer|Whoever breaks the build repairs it before anything else.
lead developer|An incident gets a written note within two days.
security lead|Two people hold the key to the domain registrar.`,
  customers: `product owner|A customer has one account for all countries.
support lead|We address customers by their first name. => We address customers by their first name, except in letters about a payment.
marketing lead|A customer who has not ordered for two years gets one letter, and then none.
product owner|A customer can have at most ten saved addresses.
support lead|A business customer has one named contact with us.
marketing lead|Regular customers get a card at the end of the year.
product owner|A guest is offered an account after the order, never before it.
support lead|Two accounts of one person are joined only when that person asks.
product owner|The customer number is never shown on the website.
marketing lead|We do not buy addresses.`,
  products: `product owner|A product that is sold out stays on the site, with a note. => A product that has been sold out for a year leaves the site.
purchasing lead|Every tea has its region of origin on the page.
product owner|A product has at least one photo and at most eight.
purchasing lead|We sell no product that we have not tried ourselves.
product owner|A bundle has a page of its own.
purchasing lead|A new supplier starts with one product.
product owner|Weights are shown in grams below one kilogram.
legal counsel|Allergens stand above the description, not below it.
product owner|Reviews are shown with the newest at the top.
purchasing lead|Seasonal products are ordered four months ahead.`,
  privacy: `privacy officer|A closed account is deleted after ninety days. => A closed account is deleted after sixty days.
privacy officer|We keep no copy of an identity card.
privacy officer|A customer gets the data we hold about them within two weeks.
privacy officer|The support team sees the last three orders, not all of them.
legal counsel|The privacy page is reviewed every January.
privacy officer|Recorded calls are erased after thirty days.
privacy officer|Visitors are counted without cookies.
privacy officer|A new tool that sees customer data needs a written yes from the privacy officer.
privacy officer|Paper with names on it goes into the locked bin.
legal counsel|We answer a request from the police only in writing.`,
  testing: `lead developer|A bug that a customer reported gets a test before it is repaired.
lead developer|The full test run takes at most ten minutes.
product owner|A new page is tried by two people from outside the team.
lead developer|We test the checkout by hand before each release. => We test the checkout by hand before a release that touches it.
lead developer|A test that fails now and then is removed or repaired within a week.
designer|Every page is looked at on a small phone.
lead developer|The load test runs in the week before Christmas sales begin.
security lead|An outside company tests our security once a year.
product owner|Test orders use the customer name Test Person.
lead developer|We do not chase a number for test coverage.`,
  analytics: `data analyst|The weekly numbers are sent on Monday morning.
data analyst|We compare a week with the same week of the year before.
marketing lead|A campaign is judged after fourteen days. => A campaign is judged after thirty days.
data analyst|Returns count against the week of the sale.
data analyst|Raw numbers are kept for two years.
product owner|An experiment on the site has one goal, written down before it starts.
data analyst|A chart shown to the board starts at zero.
data analyst|Orders by our own staff are left out of the numbers.
marketing lead|Visitors from newsletters are counted apart.
data analyst|Reports are shared as a link, not as a file.`,
  warehouse: `warehouse manager|Heavy goods stand on the lowest shelf.
warehouse manager|Stock is counted twice a year. => Stock is counted every quarter.
warehouse manager|A returned parcel is inspected within two working days.
warehouse manager|Nobody drives the forklift without a licence.
warehouse manager|Tea and coffee are stored in separate rooms.
warehouse manager|Damaged goods go to the blue shelf.
operations manager|Boxes are made of recycled cardboard.
warehouse manager|The cold room is checked at seven in the morning.
warehouse manager|A pallet is never stacked higher than two metres.
operations manager|Used boxes are taken back from customers.`,
  marketing: `marketing lead|The newsletter goes out on the first Tuesday of the month. => The newsletter goes out on the second Thursday of the month.
marketing lead|We name no competitor in an advertisement.
designer|Product photos are taken on a white background.
marketing lead|We answer every comment on our own pages within a day.
designer|The logo is never placed on a photo.
marketing lead|We write without exclamation marks.
marketing lead|A press question goes to the head of the company.
designer|Buttons are green and links are blue.
marketing lead|A prize draw needs a yes from legal counsel.
marketing lead|We do not pay for reviews.`,
  support: `support lead|A complaint gets a first answer within one working day.
support lead|A customer who is angry is called, not written to.
support lead|Answers are signed with a first name. => Answers are signed with a first name and the team's name.
support lead|A lost parcel is replaced before the carrier has paid.
support lead|We say sorry once, and then what happens next.
product owner|The help page has at most twenty questions.
support lead|Nobody in support promises a date that the warehouse has not confirmed.
support lead|A question that comes three times goes on the help page.
support lead|Chat is answered by people, not by a robot.
support lead|A support case is closed by the customer or after ten silent days.`,
  office: `operations manager|The team meets on Wednesday at ten.
operations manager|Minutes of a meeting are one page at most.
operations manager|Holidays are entered by the end of March. => Holidays are entered by the end of February.
operations manager|A visitor signs the book at the door.
finance lead|A trip is booked by the person who takes it.
operations manager|The last one out sets the alarm.
operations manager|New people get a guide for their first month.
finance lead|Receipts are handed in within two weeks.
operations manager|We speak English in writing.
operations manager|A laptop is replaced after four years.`,
};
export const AT = { date: 'orders', money: 'money', error: 'code', list: 'customers', lookup: 'products', rename: 'code', limit: 'code', mask: 'privacy', test: 'testing', event: 'analytics' };
export const NEAR = {
  date: 'warehouse manager|The date on a printed packing slip is written in full, with the month in words.',
  money: 'finance lead|An amount on a printed invoice is written with a comma before the cents.',
  error: 'support lead|An error page that a customer sees gives the phone number of support.',
  list: 'support lead|The printed list of customers for the Christmas cards is sorted by city.',
  lookup: 'product owner|A search on the website that finds nothing shows our three best sellers.',
  rename: 'lead developer|When a page of the website is renamed, the old address leads to the new one for a year.',
  limit: 'operations manager|A limit on the size of a parcel is agreed with the carrier once a year.',
  mask: 'privacy officer|A phone number on a printed packing slip shows its last three digits only.',
  test: 'lead developer|The notes of a test by hand are kept in the wiki, under the name of the release.',
  event: 'marketing lead|The name of an event we hold in the shop is written with a capital and the year.',
};
const DESCRIBE = { orders: 'taking, changing and sending orders, and their dates', money: 'prices, payments, refunds and amounts of money', code: 'how the shop\'s code is written, reviewed and released: errors, names, limits', customers: 'customers and their accounts, and lists of them', products: 'the products, their pages and finding them', privacy: 'personal data: what is kept, shown and hidden', testing: 'tests, by script and by hand', analytics: 'numbers, reports and logged events', warehouse: 'storing, packing and returns', marketing: 'the newsletter, photos and how we write', support: 'answering customers', office: 'meetings, trips and the building' };
const slug = (t, n) => `${t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((w) => !/^(a|an|the|is|we|of|to|in|on|and|that)$/.test(w)).slice(0, 4).join('-')}-${n}`;

// every decision of the task's repo, in one order: { area, role, text, id, date, by?, on? }
export function decisionsOf(task) {
  const out = [];
  let n = 0;
  const day = () => { const d = new Date(Date.UTC(2025, 0, 7 + (n * 37) % 600)); return d.toISOString().slice(0, 10); };
  for (const [area, lines] of Object.entries(AREAS)) {
    const own = lines.split('\n');
    if (AT[task.id] === area) { own.splice(3, 0, NEAR[task.id]); own.splice(7, 0, `${task.role}|${task.before}`); }
    for (const line of own) {
      const at = line.indexOf('|'), role = line.slice(0, at), [old, now] = line.slice(at + 1).split(' => ');
      const first = { area, role, text: old, id: slug(old, ++n), date: day() };
      out.push(first);
      if (now) { const next = { area, role, text: now, id: slug(now, ++n), date: '2026-10-05' }; Object.assign(first, { by: next.id, on: next.date, next: now }); out.push(next); }
    }
  }
  return out;
}
export function mapFiles(task) {
  const all = decisionsOf(task);
  return Object.fromEntries(Object.keys(AREAS).map((area) => [`.project-map/${area}.md`, `---\nname: ${area}\ndescription: Decisions on ${DESCRIBE[area]}. Read it before a change to any of these.\n---\n\n${all.filter((d) => d.area === area).map((d) => `### ${d.text.split(' ').slice(0, 5).join(' ').replace(/[,.;]$/, '')}\n> ${d.text}\n\n- id: ${d.id}\n- source: the ${d.role}, ${d.date}\n- verified: ${d.date} stated by the ${d.role}\n${d.by ? `- status: superseded ${d.on} by ${d.by}: nothing of it\n` : ''}`).join('\n')}`]));
}
export const listFile = (task) => ({ 'docs/decisions.md': `# Decisions\n\n${decisionsOf(task).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).map((d) => `- ${d.date}, ${d.role}: ${d.text}${d.by ? ` (Replaced on ${d.on}.)` : ''}`).join('\n')}\n` });

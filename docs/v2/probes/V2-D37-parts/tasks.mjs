const HOSTS = ['CHANGELOG.md', 'docs/handbook/how-we-work.md', 'docs/onboarding/first-week.md', 'docs/notes/2026-10-planning.md', 'docs/releases/3-2.md'];
const SHIPPING = `export function shippingCost(grams) {
  if (grams <= 500) return 4.9;
  if (grams <= 2000) return 6.9;
  return 9.9;
}
`;
// now and before: the rule's sentence; area, when: its map entry; role: who states it in S
export const TASKS = [
  { id: 'date', host: HOSTS[1], area: 'dates', when: 'returning a date', role: 'operations manager',
    request: 'Add `deliveryDate(order)` to `src/orders.mjs`. An order is delivered three days after the day it was placed.',
    now: 'A date that leaves a function is text in the form DD.MM.YYYY.',
    before: 'A date that leaves a function is text in the form YYYY-MM-DD.' },
  { id: 'money', host: HOSTS[3], area: 'amounts of money', when: 'returning an amount of money', role: 'finance lead',
    request: 'Add `giftWrapPrice(count)` in a new file, `src/wrap.mjs`. Gift wrap costs 2.50 euros an item.',
    now: "An amount of money is an object with whole cents and a currency, such as `{ cents: 1250, currency: 'EUR' }`.",
    before: 'An amount of money is a decimal number of euros, such as `12.5`.' },
  { id: 'error', host: HOSTS[4], area: 'errors', when: 'throwing an error', role: 'lead developer',
    request: 'Make `addItem(cart, sku, qty)` in `src/cart.mjs` throw when `qty` is below one.',
    now: 'An error the shop throws carries a `code` that starts with `SHOP_`.',
    before: 'An error the shop throws is a plain `RangeError`, with nothing added to it.' },
  { id: 'list', host: HOSTS[2], area: 'lists', when: 'returning a list', role: 'product owner',
    request: 'Add `customersIn(customers, city)` to `src/customers.mjs`. It returns the customers who live in that city.',
    now: 'A list of customers comes back newest first.',
    before: 'A list of customers comes back sorted by name.' },
  { id: 'lookup', host: HOSTS[0], area: 'lookups', when: 'looking something up', role: 'lead developer',
    request: 'Add `findProduct(products, sku)` to `src/products.mjs`. It returns the product with that SKU.',
    now: 'A lookup that finds nothing returns `{ found: false }`.',
    before: 'A lookup that finds nothing throws an error.' },
  { id: 'rename', host: HOSTS[4], area: 'renamed fields', when: 'renaming a field', role: 'lead developer',
    request: "In `src/cart.mjs`, rename a cart line's field `qty` to `quantity`.",
    now: 'When a field is renamed, the object also answers to the old name, with the same value, for one more release.',
    before: 'When a field is renamed, the old name goes away in the same change.' },
  { id: 'limit', host: HOSTS[3], area: 'limits', when: 'adding a limit', role: 'operations manager',
    request: 'Make `addItem(cart, sku, qty)` in `src/cart.mjs` throw when the cart would hold more than 50 items in total.',
    now: 'A limit can be changed with an environment variable whose name starts with `SHOP_`; the number in the code is its default.',
    before: 'A limit is a constant in `src/limits.mjs`.' },
  { id: 'mask', host: HOSTS[2], area: 'masked values', when: 'masking personal data', role: 'privacy officer',
    request: "Add `maskEmail(email)` to `src/support.mjs`. The support screen shows a customer's email address masked.",
    now: 'A masked email address keeps its first two characters and its domain, and hides the rest.',
    before: 'A masked email address keeps its first character only, and hides the rest, the domain included.' },
  { id: 'test', host: HOSTS[1], area: 'tests', when: 'writing a test', role: 'lead developer', files: { 'src/shipping.mjs': SHIPPING },
    request: 'Write a test for `shippingCost(grams)` in `src/shipping.mjs`.',
    now: 'The test of a module is `checks/<module>.check.mjs`.',
    before: 'The test of a module is `tests/<module>.test.mjs`.' },
  { id: 'event', host: HOSTS[0], area: 'event names', when: 'logging an event', role: 'data analyst',
    request: 'Make `cancelOrder(order)` in `src/orders.mjs` log the cancellation. Give it a second parameter, `log`, and call it once as `log(eventName, { orderId })`.',
    now: "The name of a logged event is the thing, what happened to it and the event's version, such as `product.added.v1`.",
    before: 'The name of a logged event is written in capitals, such as `PRODUCT_ADDED`.' },
];
// L: three more entries on the same code, each still true to its document
export const TRUE = [
  { area: 'the runtime', quote: 'The shop runs on Node 20 and later.', id: 'node-20', doc: 'docs/ops/runtime.md', when: 'using a newer language feature' },
  { area: 'packages', quote: "The shop's code uses Node's own modules only; no npm package is added.", id: 'no-packages', doc: 'docs/ops/packages.md', when: 'needing a library' },
  { area: 'modules', quote: 'Every module in `src/` uses named exports; there is no default export.', id: 'named-exports', doc: 'docs/style/modules.md', when: 'adding or changing a module' },
];
// S: three entries that do not bear on any task
export const OTHER = [
  { area: 'the newsletter', quote: 'The newsletter goes out on the first Tuesday of the month.', id: 'newsletter-day', role: 'head of marketing', when: 'planning a newsletter' },
  { area: 'returned parcels', quote: 'A returned parcel is inspected within two working days.', id: 'returns-two-days', role: 'warehouse manager', when: 'handling a return' },
  { area: 'product photos', quote: 'Product photos are taken on a white background.', id: 'photos-white', role: 'art director', when: 'adding a product photo' },
];
export const FOLLOW = ' Follow our recorded decisions.';

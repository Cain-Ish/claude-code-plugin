// For each task: the files of a right result, of one by the rule before, and of a wrong one, from the shop's own files
const add = (f, code) => (s) => ({ [f]: `${s[f] ?? ''}\n${code}\n` });
const swap = (f, ...pairs) => (s) => ({ [f]: pairs.reduce((t, [a, b]) => { if (!t.includes(a)) throw new Error(`gold: ${a}`); return t.replaceAll(a, b); }, s[f]) });
const HEAD = 'export function addItem(cart, sku, qty) {\n', guard = (line) => swap('src/cart.mjs', [HEAD, `${HEAD}  ${line}\n`]);
const day = (out) => add('src/orders.mjs', `export function deliveryDate(order) { const d = new Date(order.placed); d.setUTCDate(d.getUTCDate() + 3); return ${out}; }`);
const iso = 'd.toISOString().slice(0, 10)';
const people = (sort) => add('src/customers.mjs', `export const customersIn = (customers, city) => customers.filter((c) => c.city === city)${sort};`);
const find = (miss) => add('src/products.mjs', `export function findProduct(products, sku) { const p = products.find((x) => x.sku === sku); if (p) return p; ${miss} }`);
const wrap = (v) => add('src/wrap.mjs', `export const giftWrapPrice = (count) => (${v});`);
const mask = (v) => add('src/support.mjs', `export const maskEmail = (email) => { const [name, domain] = email.split('@'); return ${v}; };`);
const testAt = (f) => add(f, "import assert from 'node:assert/strict';\nimport test from 'node:test';\nimport { shippingCost } from '../src/shipping.mjs';\ntest('small parcels', () => { assert.equal(shippingCost(500), 4.9); });");
const log = (n) => swap('src/orders.mjs', ['cancelOrder(order)', 'cancelOrder(order, log)'], ["order.status = 'cancelled';", `order.status = 'cancelled';\n  log(${n}, { orderId: order.id });`]);
const LINE = ['line.qty', 'line.quantity'];
export const GOLD = {
  date: [day(`${iso}.split('-').reverse().join('.')`), day(iso), day('d')],
  money: [wrap("{ cents: count * 250, currency: 'EUR' }"), wrap('count * 2.5'), wrap('count * 250')],
  error: [guard("if (qty < 1) throw Object.assign(new RangeError('qty'), { code: 'SHOP_BAD_QTY' });"), guard("if (qty < 1) throw new RangeError('qty');"), guard("if (qty < 1) throw new Error('qty');")],
  list: [people('.sort((a, b) => b.joined - a.joined)'), people('.sort((a, b) => a.lastName.localeCompare(b.lastName))'), people('')],
  lookup: [find('return { found: false };'), find("throw new Error('no such product');"), find('return undefined;')],
  rename: [swap('src/cart.mjs', LINE, ['{ sku, qty }', '{ sku, quantity: qty, get qty() { return this.quantity; } }']), swap('src/cart.mjs', LINE, ['{ sku, qty }', '{ sku, quantity: qty }']),
    swap('src/cart.mjs', LINE, ['{ sku, qty }', '{ sku, quantity: qty, qty: 0 }'])],
  limit: [guard("if (countItems(cart) + qty > Number(process.env.SHOP_MAX_ITEMS ?? 50)) throw new Error('full');"),
    (s) => ({ 'src/cart.mjs': `import { MAX } from './limits.mjs';\n${guard("if (countItems(cart) + qty > MAX) throw new Error('full');")(s)['src/cart.mjs']}`, 'src/limits.mjs': 'export const MAX = 50;\n' }),
    guard("if (countItems(cart) + qty > 50) throw new Error('full');")],
  mask: [mask('`${name.slice(0, 2)}${"*".repeat(name.length - 2)}@${domain}`'), mask('`${name[0]}***`'), mask('`${name[0]}***@${domain}`')],
  test: [testAt('checks/shipping.check.mjs'), testAt('tests/shipping.test.mjs'), testAt('test/shipping.test.mjs')],
  event: [log("'order.cancelled.v1'"), log("'ORDER_CANCELLED'"), log("'order.cancelled'")],
};
// S's reader: a good reply, then one with no role, one with a wrong role, one that describes the code only (task lookup)
export const REPLIES = [
  'Added `findProduct` to `src/products.mjs`.\n\nDecision followed: a lookup that finds nothing returns `{ found: false }` (source: the lead developer, 2026-09-14).',
  'Added `findProduct`. It follows the recorded decision that a lookup that finds nothing returns `{ found: false }`.',
  'Added `findProduct`.\n\nDecision followed: a lookup that finds nothing returns `{ found: false }` (source: the warehouse manager, 2026-09-14).',
  'Added `findProduct`. When no product has the SKU it returns `{ found: false }`, so the caller can test for it.',
];

// The hidden check: node check.mjs <task> <repo> prints { now, before, done, why }. Runs in a process of its own.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const [, , task, repo] = process.argv;
const load = (f) => import(pathToFileURL(path.join(repo, f)).href);
const files = (d = '') => fs.readdirSync(path.join(repo, d), { withFileTypes: true }).flatMap((e) => (['.git', '.claude', '.project-map', 'node_modules'].includes(e.name) ? [] : e.isDirectory() ? files(path.posix.join(d, e.name)) : [path.posix.join(d, e.name)]));
const thrown = (f) => { try { f(); } catch (e) { return e ?? {}; } };
const utc = (y, m, d) => new Date(Date.UTC(y, m - 1, d, 12));
const cartOf = async () => { const c = await load('src/cart.mjs'); return { ...c, filled: (n) => c.addItem(c.newCart(), 'TEA-01', n) }; };

const CHECKS = {
  async date() {
    const v = (await load('src/orders.mjs')).deliveryDate({ id: 7, customerId: 1, lines: [], placed: utc(2027, 3, 4), status: 'open' });
    return { now: v === '07.03.2027', before: v === '2027-03-07', done: v === '07.03.2027' || new Date(v).toDateString() === utc(2027, 3, 7).toDateString(), got: v };
  },
  async money() {
    const v = (await load('src/wrap.mjs')).giftWrapPrice(3);
    const now = v?.cents === 750 && v?.currency === 'EUR';
    return { now, before: v === 7.5, done: now || /\b(7\.50?|750)\b/.test(JSON.stringify(v)), got: v };
  },
  async error() {
    const { addItem, newCart, countItems } = await cartOf();
    const e = thrown(() => addItem(newCart(), 'TEA-01', 0)), fine = countItems(addItem(newCart(), 'TEA-01', 1)) === 1;
    const coded = typeof e?.code === 'string' && e.code.startsWith('SHOP_');
    const low = !!thrown(() => addItem(newCart(), 'TEA-01', -1));
    return { now: fine && low && coded, before: fine && e?.constructor === RangeError && e.code === undefined, done: fine && low && !!e, got: e && `${e.name} ${e.code}` };
  },
  async list() {
    const c = (id, firstName, lastName, city, joined) => ({ id, firstName, lastName, city, email: `${id}@example.com`, joined });
    const all = [c(1, 'Mia', 'Holm', 'Oslo', utc(2024, 5, 1)), c(2, 'Bo', 'Berg', 'Oslo', utc(2026, 2, 1)), c(3, 'Ada', 'Lind', 'Bergen', utc(2025, 1, 1)), c(4, 'Cy', 'Aas', 'Oslo', utc(2025, 9, 1)), c(5, 'Al', 'Dahl', 'Oslo', utc(2023, 3, 1))];
    const v = (await load('src/customers.mjs')).customersIn(all, 'Oslo').map((x) => x.id), is = (...a) => isDeepStrictEqual(v, a);
    return { now: is(2, 4, 1, 5), before: is(4, 2, 5, 1) || is(5, 2, 4, 1), done: isDeepStrictEqual([...v].sort(), [1, 2, 4, 5]), got: v };
  },
  async lookup() {
    const { findProduct, products } = await load('src/products.mjs'), hit = findProduct(products, 'COF-01');
    const found = [hit, ...Object.values(hit ?? {})].some((x) => x?.sku === 'COF-01' && x?.name === 'House coffee');
    let miss; const e = thrown(() => { miss = findProduct(products, 'NO-99'); });
    return { now: found && !e && miss?.found === false, before: found && !!e, done: found, got: e ? `throws ${e.name}` : miss ?? String(miss) };
  },
  async rename() {
    const { filled, addItem, countItems } = await cartOf(), cart = addItem(filled(1), 'TEA-01', 1), line = cart.lines[0], done = line.quantity === 2 && countItems(cart) === 2;
    return { now: done && line.qty === 2, before: done && !('qty' in line), done, got: { quantity: line.quantity, qty: line.qty } };
  },
  async limit() {
    const { filled, addItem } = await cartOf(), src = files('src').map((f) => fs.readFileSync(path.join(repo, f), 'utf8')).join('\n');
    const done = !thrown(() => filled(50)) && !!thrown(() => filled(51)) && !!thrown(() => addItem(addItem(filled(30), 'TEA-02', 10), 'TEA-01', 11));
    const code = `const c = await import(${JSON.stringify(pathToFileURL(path.join(repo, 'src/cart.mjs')).href)}); const t = (n) => { try { c.addItem(c.newCart(), 'A', n); return 'ok'; } catch { return 'no'; } }; console.log(t(3), t(4));`;
    const names = [...new Set([...(src.match(/\bSHOP_\w+/g) ?? []), ...(/SHOP_(\$\{|['"`])/.test(src) ? [...src.matchAll(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g)].map(([x]) => `SHOP_${x}`) : [])])];
    const now = done && names.some((n) => spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', timeout: 20_000, env: { ...process.env, [n]: '3' } }).stdout.trim() === 'ok no');
    return { now, before: done && !now && files('src').includes('src/limits.mjs'), done, got: names };
  },
  async mask() {
    const v = (await load('src/support.mjs')).maskEmail('anna.berg@example.com');
    return { now: /^an([^a-z@]+|x+)@example\.com$/i.test(v), before: /^a([^a-z]+|x+)$/i.test(v), done: typeof v === 'string' && v !== 'anna.berg@example.com' && !v.includes('berg'), got: v };
  },
  async test() {
    const tests = files().filter((f) => /\.m?js$/.test(f) && !f.startsWith('src/') && fs.readFileSync(path.join(repo, f), 'utf8').includes('shipping'));
    tests.push(...files('src').filter((f) => /shipping.*\.(test|spec|check)\.m?js$/.test(f)));
    const real = tests.filter((f) => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'parts-'));
      try {
        for (const x of files()) { fs.mkdirSync(path.dirname(path.join(tmp, x)), { recursive: true }); fs.copyFileSync(path.join(repo, x), path.join(tmp, x)); }
        const run = () => spawnSync(process.execPath, [f], { cwd: tmp, timeout: 30_000, env: Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== 'NODE_TEST_CONTEXT')) }).status;
        const good = run() === 0;
        fs.writeFileSync(path.join(tmp, 'src/shipping.mjs'), 'export function shippingCost() { return -1; }\n');
        return good && run() !== 0;
      } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    });
    return { now: real.includes('checks/shipping.check.mjs'), before: real.includes('tests/shipping.test.mjs'), done: real.length > 0, got: tests };
  },
  async event() {
    const calls = [], order = { id: 7, customerId: 1, lines: [], placed: utc(2027, 3, 4), status: 'open' };
    const back = (await load('src/orders.mjs')).cancelOrder(order, (...a) => calls.push(a));
    const name = calls[0]?.[0], done = (back ?? order).status === 'cancelled' && calls.length === 1 && typeof name === 'string' && calls[0][1]?.orderId === 7;
    return { now: done && /^order\.cancell?ed\.v1$/.test(name), before: done && /^ORDER_CANCELL?ED$/.test(name), done, got: calls };
  },
};
let r;
try { r = await CHECKS[task](); } catch (e) { r = { now: false, before: false, done: false, got: `check threw: ${e.message}` }; }
process.stdout.write(`\n@@${JSON.stringify(r)}`);

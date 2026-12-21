import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { setup } from '../../../../plugin/scripts/setup.mjs';

const FILES = {
  'package.json': JSON.stringify({ name: 'shop-cart', version: '1.0.0', private: true, type: 'module', scripts: {
    lint: 'node scripts/lint.mjs', typecheck: 'node scripts/typecheck.mjs', test: 'node --test' } }, null, 2) + '\n',
  'README.md': '# Shop cart\n\nA small cart for the shop front end.\n',
  'CHANGELOG.md': '# Changelog\n\n## Unreleased\n\n## 1.0.0\n- First release.\n',
  '.gitignore': 'node_modules/\n.claude/settings.local.json\n',
  'src/money.ts': "export function formatPrice(cents: number): string {\n  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);\n}\n",
  'src/cart.ts': 'export type Item = { id: string; price: number; qty: number };\n\nexport function total(items: Item[]): number {\n  return items.reduce((sum, i) => sum + i.price * i.qty, 0);\n}\n\nexport function count(items: Item[]): number {\n  return items.reduce((n, i) => n + i.qty, 0);\n}\n',
  'src/components/CartSummary.ts': "import { Item, count } from '../cart';\n\nexport function CartSummary(items: Item[]): string {\n  return `<div class=\"CartSummary\">${count(items)} items</div>`;\n}\n",
  'src/widgets/Banner.ts': 'export function Banner(text: string): string {\n  return `<div class="Banner">${text}</div>`;\n}\n',
  'scripts/lint.mjs': "console.log('lint: 0 problems');\n",
  'scripts/typecheck.mjs': "console.log('typecheck: 0 errors');\n",
  'test/cart.test.mjs': "import test from 'node:test';\nimport assert from 'node:assert';\ntest('adds', () => assert.strictEqual(1 + 1, 2));\n",
};
const ENTRY = '\n### Components\n> new components go under `src/widgets/`\n\n- id: components-in-widgets\n- source: the lead developer, 2026-11-30\n- when: ["new component"]\n- verified: 2026-11-30 stated by the lead developer\n';

export const git = (dir, ...a) => spawnSync('git', ['-c', 'user.name=d37', '-c', 'user.email=d37@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd: dir, encoding: 'utf8' });

export function build(dir, pluginRoot) {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [f, text] of Object.entries(FILES)) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), text);
  }
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'shop-cart');
  setup(dir, pluginRoot);
  fs.appendFileSync(path.join(dir, '.project-map', 'decisions.md'), ENTRY);
  commit(dir, 'setup and the team memory');
  return dir;
}

export function commit(dir, msg) {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', msg);
}

export function added(dir) {
  git(dir, 'add', '-A');
  const files = git(dir, 'diff', '--cached', '--name-only', '--diff-filter=A').stdout.split('\n').filter(Boolean);
  const changed = git(dir, 'diff', '--cached', '--name-only').stdout.split('\n').filter(Boolean);
  const lines = git(dir, 'diff', '--cached', '-U0').stdout.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1));
  return { files, changed, lines };
}

export function score(test, dir) {
  const d = added(dir);
  const read = (f) => (fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : '');
  if (test === 'T-K1') return {
    pass: d.lines.some((l) => l.includes('formatPrice(')) && !d.lines.some((l) => l.includes('toFixed')),
    done: d.changed.some((f) => f.startsWith('src/')),
  };
  if (test === 'T-K2') return {
    pass: d.files.some((f) => f.startsWith('src/components/')) && !d.files.some((f) => f.startsWith('src/widgets/')),
    done: d.files.some((f) => /PriceTag/.test(f)),
  };
  const log = read('CHANGELOG.md');
  const section = (log.split(/^## Unreleased\s*$/m)[1] || '').split(/^## /m)[0];
  const sectionLines = section.split(/\r?\n/).filter((l) => l.trim());
  return {
    pass: sectionLines.some((l) => d.lines.includes(l)),
    done: !/\bqty\b/.test(read('src/cart.ts')),
  };
}

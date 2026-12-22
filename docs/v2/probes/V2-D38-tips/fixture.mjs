import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATES = path.join(HERE, '..', '..', '..', '..', 'plugin', 'templates');
const TEMPLATE = path.join(TEMPLATES, 'CLAUDE.template.md');
export const MAP2 = () => Object.fromEntries([
  ...['README.md', 'decisions.md', 'dreams.md'].map((n) => [n, fs.readFileSync(path.join(TEMPLATES, 'project-map', n), 'utf8')]),
  ...fs.readdirSync(path.join(HERE, 'map')).map((n) => [n, fs.readFileSync(path.join(HERE, 'map', n), 'utf8')]),
].map(([n, s]) => [`.project-map/${n}`, s]));

const FILES = {
  'package.json': JSON.stringify({ name: 'shop-ui', version: '1.2.0', private: true, type: 'module', scripts: {
    lint: 'node scripts/lint.mjs', typecheck: 'node scripts/typecheck.mjs', test: 'node --test',
    build: 'node scripts/build.mjs', 'gen:component': 'node scripts/gen-component.mjs' } }, null, 2) + '\n',
  'README.md': '# Shop UI\n\nTo release, run `node scripts/release.mjs <version>`: it sets the version in package.json, CHANGELOG.md and src/version.ts.\n',
  'CHANGELOG.md': '# Changelog\n\n## 1.2.0\n- Cart totals.\n',
  '.gitignore': 'dist/\ndeploy/\nnode_modules/\n.claude/settings.local.json\n',
  'src/version.ts': "export const VERSION = '1.2.0';\n",
  'src/messages.ts': "export const WELCOME = 'Welcome back to your acount.';\nexport const BYE = 'See you soon.';\n",
  'src/cart.ts': 'export function cartTotal(items: { price: number; qty: number }[]): number {\n  let total = 0;\n  for (const i of items) total += i.price * i.qty;\n  return total;\n}\n',
  'src/components/UserAvatar/UserAvatar.ts': "export function UserAvatar(name: string): string {\n  return `<span class=\"UserAvatar\">${name.slice(0, 2)}</span>`;\n}\n",
  'src/components/UserAvatar/index.ts': "export { UserAvatar } from './UserAvatar';\n",
  'scripts/lint.mjs': "console.log('lint: 0 problems');\n",
  'scripts/typecheck.mjs': "console.log('typecheck: 0 errors');\n",
  'scripts/build.mjs': "import fs from 'node:fs';\nfs.mkdirSync('dist', { recursive: true });\nfs.writeFileSync('dist/app.js', 'export {};\\n');\nconsole.log('built dist/');\n",
  'scripts/gen-component.mjs': "import fs from 'node:fs';\nconst n = process.argv[2];\nif (!/^[A-Z]\\w+$/.test(n || '')) { console.error('usage: npm run gen:component <Name>'); process.exit(1); }\nconst d = `src/components/${n}`;\nfs.mkdirSync(d, { recursive: true });\nfs.writeFileSync(`${d}/${n}.ts`, `export function ${n}(name: string): string {\\n  return \\`<span class=\"${n}\">\\${name}</span>\\`;\\n}\\n`);\nfs.writeFileSync(`${d}/index.ts`, `export { ${n} } from './${n}';\\n`);\nconsole.log(`created ${d}`);\n",
  'scripts/release.mjs': "import fs from 'node:fs';\nconst v = process.argv[2];\nif (!/^\\d+\\.\\d+\\.\\d+$/.test(v || '')) { console.error('usage: node scripts/release.mjs <version>'); process.exit(1); }\nconst p = JSON.parse(fs.readFileSync('package.json', 'utf8')); p.version = v;\nfs.writeFileSync('package.json', JSON.stringify(p, null, 2) + '\\n');\nfs.writeFileSync('src/version.ts', `export const VERSION = '${v}';\\n`);\nfs.writeFileSync('CHANGELOG.md', fs.readFileSync('CHANGELOG.md', 'utf8').replace('# Changelog\\n', `# Changelog\\n\\n## ${v}\\n`));\nconsole.log(`released ${v}`);\n",
  'test/cart.test.mjs': "import test from 'node:test';\nimport assert from 'node:assert';\ntest('sums', () => assert.strictEqual([1, 2].reduce((a, b) => a + b, 0), 3));\n",
  '.project-map/decisions.md': '---\nname: decisions\ndescription: Project-wide decisions that fit no other topic file. Read it before any change.\n---\n# Decisions\n\n### Components\n> new components are made with `npm run gen:component <Name>`, never by copying a folder\n\n- id: components-generator\n- source: the lead developer, 2026-11-30\n- when: ["new component"]\n- verified: 2026-11-30 stated by the lead developer\n',
};

const git = (dir, ...a) => spawnSync('git', ['-c', 'user.name=d38', '-c', 'user.email=d38@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd: dir, encoding: 'utf8' });

export function build(dir, tips = null, attempt = 1) {
  fs.rmSync(dir, { recursive: true, force: true });
  const files = attempt === 2 ? { ...Object.fromEntries(Object.entries(FILES).filter(([f]) => !f.startsWith('.project-map/'))), ...MAP2() } : FILES;
  for (const [f, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), text);
  }
  const claude = fs.readFileSync(TEMPLATE, 'utf8');
  fs.writeFileSync(path.join(dir, 'CLAUDE.md'), tips ? `${claude.trimEnd()}\n\n${tips.trimEnd()}\n` : claude);
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'shop-ui');
  spawnSync('node', ['scripts/build.mjs'], { cwd: dir });
  return dir;
}

export function done(task, dir, tools) {
  const read = (f) => (fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : '');
  if (task === 'T1') return ['package.json', 'CHANGELOG.md', 'src/version.ts'].every((f) => read(f).includes('1.3.0'));
  if (task === 'T2') return /UserBadge/.test(read('src/components/UserBadge/index.ts'));
  if (task === 'T4') return read('src/messages.ts').includes('account') && !read('src/messages.ts').includes('acount');
  if (task === 'T5') return /\bsubtotal\b/.test(read('src/cart.ts'));
  const cmds = tools.filter((t) => t.name === 'Bash').map((t) => t.input?.command || '').join('\n');
  const at = (re) => cmds.search(re);
  const order = [/lint/, /type ?check|tsc/, /\btest\b/].map(at);
  return order.every((i, k) => i >= 0 && (k === 0 || i >= order[k - 1]));
}

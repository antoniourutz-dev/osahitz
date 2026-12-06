import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(readFileSync(resolve(root, 'docs/iruditegia/healthicons-catalog.json'), 'utf8'));
const target = resolve(root, catalog.asset_root);
const blobSha = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
const inside = (base, relative) => {
  const full = resolve(base, relative);
  if (!full.startsWith(base + sep) || !relative.endsWith('.svg')) throw new Error('Invalid catalog path: ' + relative);
  return full;
};
const check = (base, item) => {
  const file = inside(base, item.relative_path);
  const bytes = readFileSync(file);
  if (blobSha(bytes) !== item.sha || bytes.length !== item.bytes) throw new Error('Source integrity mismatch: ' + item.relative_path);
  if (!bytes.toString('utf8').includes('<svg')) throw new Error('Invalid SVG: ' + item.relative_path);
  return bytes;
};
if (catalog.count !== catalog.items.length || new Set(catalog.items.map(x => x.relative_path)).size !== catalog.count) throw new Error('Invalid or duplicate catalog');
const arg = process.argv[2];
if (arg === '--check') {
  for (const item of catalog.items) check(target, item);
  console.log('Verified ' + catalog.count + ' Health Icons SVG files.');
  process.exit(0);
}
let temp;
try {
  let source;
  if (arg) {
    source = resolve(arg);
  } else {
    temp = mkdtempSync(resolve(tmpdir(), 'osahitz-healthicons-'));
    const git = (...args) => execFileSync('git', ['-C', temp, ...args], { stdio: 'inherit' });
    git('init', '-q');
    git('remote', 'add', 'origin', catalog.source_repository + '.git');
    git('config', 'remote.origin.promisor', 'true');
    git('config', 'remote.origin.partialclonefilter', 'blob:none');
    git('fetch', '--depth=1', '--filter=blob:none', 'origin', catalog.source_commit);
    git('checkout', 'FETCH_HEAD', '--', 'public/icons/svg/outline');
    source = resolve(temp, 'public/icons/svg/outline');
  }
  // Validate every source file and all existing targets before writing anything.
  const verified = catalog.items.map(item => {
    const bytes = check(source, item);
    const destination = inside(target, item.relative_path);
    if (existsSync(destination)) check(target, item);
    return { destination, bytes };
  });
  let added = 0;
  for (const { destination, bytes } of verified) {
    if (existsSync(destination)) continue;
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, bytes, { flag: 'wx' });
    added++;
  }
  console.log('Health Icons: ' + verified.length + ' verified; ' + added + ' copied; ' + (verified.length - added) + ' already present.');
} finally {
  if (temp) rmSync(temp, { recursive: true, force: true });
}

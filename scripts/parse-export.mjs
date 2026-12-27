// CLI wrapper around the shared isomorphic parser.
// Usage: node scripts/parse-export.mjs [path-to-extracted-folder]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createVfs } from '../src/parser/vfs.js';
import { parseArchive } from '../src/parser/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function findDefaultExportDir() {
  const dirs = fs.readdirSync(ROOT_DIR).filter(
    (f) => f.startsWith('instagram-') && fs.statSync(path.join(ROOT_DIR, f)).isDirectory()
  );
  return dirs.length ? path.join(ROOT_DIR, dirs[0]) : null;
}

function walkDir(dir, base = dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkDir(full, base));
    else {
      const stat = fs.statSync(full);
      out.push({ path: path.relative(base, full), size: stat.size, fullPath: full, isDirectory: false });
    }
  }
  return out;
}

const target = process.argv[2] ? path.resolve(process.argv[2]) : findDefaultExportDir();
if (!target || !fs.existsSync(target)) {
  console.error('Usage: node scripts/parse-export.mjs <extracted-export-folder>');
  process.exit(1);
}

const t0 = Date.now();
const entries = walkDir(target);
const vfs = createVfs({
  entries,
  sourceLabel: path.basename(target),
  readText: (e) => Promise.resolve(fs.readFileSync(e.fullPath, 'utf8')),
});

const dataset = await parseArchive(vfs, {
  onProgress: ({ detail }) => console.log(`  ${detail}`),
});

const outFile = path.join(ROOT_DIR, 'web/data/wrapped.json');
fs.mkdirSync(path.dirname(outFile), { recursive: true });
const serialized = JSON.stringify(dataset);
fs.writeFileSync(outFile, serialized, 'utf8');
console.log(`Done in ${((Date.now() - t0) / 1000).toFixed(2)}s -> ${outFile} (${(Buffer.byteLength(serialized) / 1024).toFixed(1)} KB)`);

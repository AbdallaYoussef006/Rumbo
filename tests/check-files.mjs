/**
 * tests/check-files.mjs — every page must only link to files that exist.
 * Looks at each .html page (src="…" and href="…") and at each CSS file (@import and url(…)).
 * Web links (https://…), page anchors (#…) and mailto: are skipped.
 * Run: node tests/check-files.mjs   (exits with an error if a file is missing)
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skip = (u) => !u || /^(https?:|data:|mailto:|tel:|#|javascript:)/.test(u) || u.includes('${');
const clean = (u) => decodeURI(u.split(/[?#]/)[0]);
const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  if (f.startsWith('.') || f === 'node_modules') return [];
  return statSync(p).isDirectory() ? walk(p) : [p];
});

const missing = [];
let checked = 0;
function check(from, url) {
  if (skip(url)) return;
  checked++;
  const target = join(dirname(from), clean(url));
  if (!existsSync(target)) missing.push(`${relative(root, from)} → ${url}`);
}

for (const file of walk(root)) {
  if (file.endsWith('.html')) {
    const html = readFileSync(file, 'utf8');
    for (const m of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) check(file, m[1]);
  } else if (file.endsWith('.css')) {
    const css = readFileSync(file, 'utf8');
    for (const m of css.matchAll(/@import\s+(?:url\()?["']?([^"')\s;]+)/g)) check(file, m[1]);
    for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) check(file, m[1]);
  }
}

if (missing.length) {
  console.error(`Missing files (${missing.length}):\n  ` + missing.join('\n  '));
  process.exit(1);
}
console.log(`All ${checked} linked files exist.`);

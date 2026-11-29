import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
const root = resolve('dist');
const base = process.env.VITE_BASE_PATH || './';
const siteUrl = process.env.VITE_SITE_URL?.replace(/\/+$/, '');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
function checkAsset(url, context = root) {
  if (/^(https?:|data:|#)/.test(url)) return;
  const path = url.startsWith(base)
    ? resolve(root, url.slice(base.length))
    : resolve(context, url);
  assert.ok(path.startsWith(root + '/'), `Asset escapes output: ${url}`);
  assert.ok(existsSync(path), `Missing built asset: ${url}`);
}
for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) checkAsset(match[1]);
for (const file of readdirSync(resolve(root, 'assets')).filter(file => file.endsWith('.css'))) {
  const css = readFileSync(resolve(root, 'assets', file), 'utf8');
  for (const match of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) checkAsset(match[1], resolve(root, 'assets'));
}
if (siteUrl) {
  assert.ok(html.includes(`content="${siteUrl}/social-preview.png"`), 'Social image URL must be absolute');
  assert.ok(html.includes(`rel="canonical" href="${siteUrl}/"`), 'Canonical URL must use deployed origin');
  assert.ok(readFileSync(resolve(root, 'sitemap.xml'), 'utf8').includes(`${siteUrl}/`));
} else {
  assert.ok(!html.includes('rel="canonical"'), 'Do not invent a live URL before deployment');
}
const image = readFileSync(resolve(root, 'social-preview.png'));
assert.equal(image.readUInt32BE(16), 1200);
assert.equal(image.readUInt32BE(20), 630);
assert.ok(!html.includes('%BASE_URL%'), 'Build placeholder was not replaced');
console.log('Built HTML, CSS asset references, social preview, and deployment metadata validated.');

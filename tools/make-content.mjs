// Rebuild wordpress/hail-site/content/*.html from src/copy.json.
// Only needed after changing copy.json: WordPress's own editor writes the blocks, so they are always valid.
// Needs the local site running (local/start-hail.cmd), Google Chrome and playwright-core (npm install in tools/).
// Pages that already exist are not changed; edit those in WordPress.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const SITE = 'http://127.0.0.1:8080';
const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
await page.goto(`${SITE}/wp-admin/post-new.php?post_type=page`);
await page.waitForFunction(
  () => window.wp?.blocks?.getBlockType('hail/taste') && wp.blocks.getBlockType('core/cover'),
  { timeout: 40000 },
);
const tree = read('tools/content-tree.js').replace(/^\/\/.*\n/, '').trim().replace(/;$/, '');
const pages = await page.evaluate(`(${tree})(${read('src/copy.json')})`);
for (const [lang, content] of Object.entries(pages)) {
  writeFileSync(new URL(`wordpress/hail-site/content/${lang}.html`, root), content);
  console.log(`${lang}.html`, content.length);
}
await browser.close();

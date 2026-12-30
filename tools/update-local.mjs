// Copy the built plugin into the running local site. Pages, menus and images there are not touched.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const target = path('../local/site/wp-content/plugins/hail-site');
if (!existsSync(target)) throw new Error('Start the local site once first (local/start-hail.cmd).');
rmSync(target, { recursive: true });
cpSync(path('../wordpress/hail-site'), target, { recursive: true });
console.log('Local site updated: http://127.0.0.1:8080/wp-admin/');

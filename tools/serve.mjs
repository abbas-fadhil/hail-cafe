// Show the finished site (dist/) on this computer only: http://localhost:5500
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const PORT = 5500;
const PAGES = { '/': 'index.html', '/index.html': 'index.html', '/en.html': 'en.html' };
const ASSET = /^\/(assets\/[\w-]+\.(webp|woff2))$/;
const TYPES = { html: 'text/html; charset=utf-8', webp: 'image/webp', woff2: 'font/woff2' };

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const file = PAGES[path] ?? ASSET.exec(path)?.[1];
  if (!file) return response.writeHead(404).end();
  try {
    const body = await readFile(new URL(`../dist/${file}`, import.meta.url));
    response.writeHead(200, { 'Content-Type': TYPES[file.split('.').pop()], 'Cache-Control': 'no-store' }).end(body);
  } catch {
    response.writeHead(500).end('Run: python tools/build.py');
  }
}).listen(PORT, 'localhost', () => console.log(`Hail: http://localhost:${PORT}`));

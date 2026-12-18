// Serve la pagina di test su http://localhost:5174 (activeTab funziona su localhost; file:// richiede un permesso aggiuntivo).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'demo');
const port = Number(process.env.PORT ?? 5174);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8' };

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const name = url.pathname === '/' ? 'test-page.html' : url.pathname.slice(1);
  if (name.includes('..')) {
    res.writeHead(400).end();
    return;
  }
  try {
    const body = await readFile(resolve(root, name));
    const ext = name.slice(name.lastIndexOf('.'));
    res.writeHead(200, { 'content-type': types[ext] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Demo: http://localhost:${port}/`));

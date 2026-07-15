import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { searchGoogle } from './search/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Only files required by the frontend can be served from the public directory.
const STATIC_FILES = new Set(['index.html', 'app.js', 'styles.css']);
const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8']
]);

export function createAppServer(options = {}) {
  // Injectable dependencies keep API tests independent from external search services.
  const publicDir = options.publicDir ?? DEFAULT_PUBLIC_DIR;
  const searchFn = options.searchFn ?? searchGoogle;

  return createServer((request, response) => {
    handleRequest(request, response, { publicDir, searchFn }).catch((error) => {
      console.error(error);
      sendJson(response, error.statusCode ?? 500, {
        error: error.expose ? error.message : 'Vyhľadávanie sa nepodarilo.',
        detail: process.env.NODE_ENV === 'production' ? undefined : error.message
      });
    });
  });
}

async function handleRequest(request, response, context) {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);

  if (url.pathname === '/health') {
    sendJson(response, 200, { ok: true });
    return;
  }

  if (url.pathname === '/api/search') {
    await handleSearch(request, response, url, context.searchFn);
    return;
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { allow: 'GET, HEAD' });
    response.end();
    return;
  }

  await serveStatic(url, response, context.publicDir, request.method === 'HEAD');
}

async function handleSearch(request, response, url, searchFn) {
  if (request.method !== 'GET') {
    response.writeHead(405, { allow: 'GET' });
    response.end();
    return;
  }

  const query = (url.searchParams.get('q') ?? '').trim();
  if (!query) {
    sendJson(response, 400, { error: 'Zadajte kľúčové slovné spojenie.' });
    return;
  }

  const startedAt = Date.now();
  const searchPayload = await searchFn(query);
  const results = Array.isArray(searchPayload) ? searchPayload : searchPayload.results;

  // Return one stable machine-readable schema for the frontend and JSON export.
  sendJson(response, 200, {
    query,
    provider: searchPayload.provider ?? 'custom',
    fetchedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    count: results.length,
    results
  });
}

async function serveStatic(url, response, publicDir, headOnly) {
  const fileName = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);

  if (!STATIC_FILES.has(fileName)) {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }

  const filePath = path.join(publicDir, fileName);
  const content = await readFile(filePath);
  const extension = path.extname(filePath);

  response.writeHead(200, {
    'cache-control': 'no-store',
    'content-type': MIME_TYPES.get(extension) ?? 'application/octet-stream'
  });

  response.end(headOnly ? undefined : content);
}

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    'cache-control': 'no-store',
    'content-type': 'application/json; charset=utf-8'
  });
  response.end(JSON.stringify(body));
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  const port = Number.parseInt(process.env.PORT ?? '3000', 10);
  const host = process.env.HOST ?? '0.0.0.0';

  createAppServer().listen(port, host, () => {
    console.log(`Server beží na http://localhost:${port}`);
  });
}

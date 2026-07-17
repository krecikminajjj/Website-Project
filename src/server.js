import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { searchGoogle } from './search/index.js';

// ES modules do not provide __filename and __dirname, so derive them from import.meta.url.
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

/**
 * Creates the application HTTP server without opening a network port.
 *
 * @param {object} [options] Optional dependencies used mainly by tests.
 * @param {string} [options.publicDir] Directory containing public frontend files.
 * @param {Function} [options.searchFn] Function used to perform a search.
 * @returns {import('node:http').Server} Configured Node.js HTTP server.
 */
export function createAppServer(options = {}) {
  // Injectable dependencies keep API tests independent from external search services.
  const publicDir = options.publicDir ?? DEFAULT_PUBLIC_DIR;
  const searchFn = options.searchFn ?? searchGoogle;

  // Node calls this callback once for every incoming HTTP request.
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

/**
 * Routes one incoming request to the health endpoint, search API, or static files.
 *
 * @param {import('node:http').IncomingMessage} request Incoming HTTP request.
 * @param {import('node:http').ServerResponse} response Outgoing HTTP response.
 * @param {{publicDir: string, searchFn: Function}} context Server dependencies.
 * @returns {Promise<void>} Resolves after the response has been handled.
 */
async function handleRequest(request, response, context) {
  // Convert the relative request target into a URL so its path and query are easy to inspect.
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);

  // Monitoring systems can use this lightweight endpoint to verify that the process is alive.
  if (url.pathname === '/health') {
    sendJson(response, 200, { ok: true });
    return;
  }

  if (url.pathname === '/api/search') {
    await handleSearch(request, response, url, context.searchFn);
    return;
  }

  // Static assets may be read with GET; HEAD returns the same headers without a response body.
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { allow: 'GET, HEAD' });
    response.end();
    return;
  }

  await serveStatic(url, response, context.publicDir, request.method === 'HEAD');
}

/**
 * Validates and handles a request to the search API endpoint.
 *
 * @param {import('node:http').IncomingMessage} request Incoming HTTP request.
 * @param {import('node:http').ServerResponse} response Outgoing HTTP response.
 * @param {URL} url Parsed request URL containing the search query.
 * @param {Function} searchFn Search implementation to call with the query.
 * @returns {Promise<void>} Resolves after a JSON response has been sent.
 */
async function handleSearch(request, response, url, searchFn) {
  // Searching is read-only, therefore this endpoint accepts GET requests only.
  if (request.method !== 'GET') {
    response.writeHead(405, { allow: 'GET' });
    response.end();
    return;
  }

  // Reject an absent or whitespace-only query before calling the external provider.
  const query = (url.searchParams.get('q') ?? '').trim();
  if (!query) {
    sendJson(response, 400, { error: 'Zadajte kľúčové slovné spojenie.' });
    return;
  }

  const startedAt = Date.now();
  const searchPayload = await searchFn(query);
  // Supporting a plain array makes custom injected search functions easier to use.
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

/**
 * Serves one allow-listed frontend file from the public directory.
 *
 * @param {URL} url Parsed request URL.
 * @param {import('node:http').ServerResponse} response Outgoing HTTP response.
 * @param {string} publicDir Directory containing the frontend files.
 * @param {boolean} headOnly Whether to omit the response body for a HEAD request.
 * @returns {Promise<void>} Resolves after the file response has been sent.
 */
async function serveStatic(url, response, publicDir, headOnly) {
  // The site root maps to the HTML document; other paths lose their leading slash.
  const fileName = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);

  // A strict allow-list prevents clients from reading arbitrary files from the project.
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

/**
 * Serializes a value as JSON and sends it with the provided HTTP status.
 *
 * @param {import('node:http').ServerResponse} response Outgoing HTTP response.
 * @param {number} statusCode HTTP status code.
 * @param {object} body Value to serialize as the response body.
 * @returns {void}
 */
function sendJson(response, statusCode, body) {
  // All API responses use the same headers and are serialized in one place.
  response.writeHead(statusCode, {
    'cache-control': 'no-store',
    'content-type': 'application/json; charset=utf-8'
  });
  response.end(JSON.stringify(body));
}

// Importing this module in a test must not automatically open a network port.
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  // Environment variables allow the same image/process to run in different environments.
  const port = Number.parseInt(process.env.PORT ?? '3000', 10);
  const host = process.env.HOST ?? '0.0.0.0';

  createAppServer().listen(port, host, () => {
    console.log(`Server beží na http://localhost:${port}`);
  });
}

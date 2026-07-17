import assert from 'node:assert/strict';
import test from 'node:test';

import { createAppServer } from '../src/server.js';

test('GET /api/search returns structured machine readable output', async () => {
  // Inject a deterministic search function so the test never calls SerpApi or needs an API key.
  const server = createAppServer({
    searchFn: async (query) => ({
      provider: 'test',
      results: [
        {
          position: 1,
          title: `Title for ${query}`,
          url: 'https://example.com/',
          displayedUrl: 'example.com',
          snippet: 'Test snippet.'
        }
      ]
    })
  });

  await listen(server);

  // Always close the temporary server, even when an assertion fails.
  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/search?q=seo`);
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.query, 'seo');
    assert.equal(payload.provider, 'test');
    assert.equal(payload.count, 1);
    assert.deepEqual(payload.results, [
      {
        position: 1,
        title: 'Title for seo',
        url: 'https://example.com/',
        displayedUrl: 'example.com',
        snippet: 'Test snippet.'
      }
    ]);
  } finally {
    await close(server);
  }
});

test('GET /api/search validates empty query', async () => {
  // The request is rejected before the default real search function can be reached.
  const server = createAppServer();
  await listen(server);

  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/search?q=`);
    const payload = await response.json();

    assert.equal(response.status, 400);
    assert.equal(payload.error, 'Zadajte kľúčové slovné spojenie.');
  } finally {
    await close(server);
  }
});

/**
 * Starts a test server on an available local port.
 *
 * @param {import('node:http').Server} server Server to start.
 * @returns {Promise<void>} Resolves when the server begins listening.
 */
function listen(server) {
  // Port zero asks the operating system to choose an available ephemeral port.
  return new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
}

/**
 * Closes a test server and any remaining connections.
 *
 * @param {import('node:http').Server} server Server to close.
 * @returns {Promise<void>} Resolves after the server has closed.
 */
function close(server) {
  // Convert Node's callback API to a Promise so tests can await complete cleanup.
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    // Optional chaining keeps cleanup compatible with Node versions lacking these helpers.
    server.closeIdleConnections?.();
    server.closeAllConnections?.();
  });
}

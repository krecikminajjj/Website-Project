import assert from 'node:assert/strict';
import test from 'node:test';

import { createAppServer } from '../src/server.js';

test('GET /api/search returns structured machine readable output', async () => {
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

function listen(server) {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeIdleConnections?.();
    server.closeAllConnections?.();
  });
}

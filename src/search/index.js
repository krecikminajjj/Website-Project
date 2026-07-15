import { SearchProviderError } from './errors.js';
import { fetchSerpApiResults } from './serpapi.js';

export async function searchGoogle(query, options = {}) {
  const cleanQuery = String(query ?? '').trim();
  if (!cleanQuery) {
    throw new SearchProviderError('Zadajte kľúčové slovné spojenie.', { statusCode: 400 });
  }

  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    throw new SearchProviderError('Táto verzia Node.js nemá funkciu fetch. Použite Node.js 18.18 alebo novší.', {
      statusCode: 500
    });
  }

  return {
    provider: 'serpapi',
    results: await fetchSerpApiResults(cleanQuery, { env, fetchImpl })
  };
}

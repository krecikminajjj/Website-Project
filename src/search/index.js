import { SearchProviderError } from './errors.js';
import { fetchSerpApiResults } from './serpapi.js';

export async function searchGoogle(query, options = {}) {
  const cleanQuery = String(query ?? '').trim();
  if (!cleanQuery) {
    throw new SearchProviderError('Zadejte klicove slovni spojeni.', { statusCode: 400 });
  }

  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    throw new SearchProviderError('Tato verze Node.js nema fetch. Pouzijte Node 18.18 nebo novejsi.', {
      statusCode: 500
    });
  }

  return {
    provider: 'serpapi',
    results: await fetchSerpApiResults(cleanQuery, { env, fetchImpl })
  };
}

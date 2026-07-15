import { SearchProviderError } from './errors.js';
import { fetchGoogleHtmlResults } from './googleHtml.js';
import { fetchSerpApiResults } from './serpapi.js';

const PROVIDERS = new Map([
  ['serpapi', fetchSerpApiResults],
  ['google-html', fetchGoogleHtmlResults],
  ['google', fetchGoogleHtmlResults]
]);

export async function searchGoogle(query, options = {}) {
  const cleanQuery = String(query ?? '').trim();
  if (!cleanQuery) {
    throw new SearchProviderError('Zadejte klicove slovni spojeni.', { statusCode: 400 });
  }

  const env = options.env ?? process.env;
  const providerName = String(env.SEARCH_PROVIDER ?? (env.SERPAPI_KEY ? 'serpapi' : 'google-html')).toLowerCase();
  const provider = PROVIDERS.get(providerName);

  if (!provider) {
    throw new SearchProviderError(`Neznamy SEARCH_PROVIDER: ${providerName}`, { statusCode: 500 });
  }

  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    throw new SearchProviderError('Tato verze Node.js nema fetch. Pouzijte Node 18.18 nebo novejsi.', {
      statusCode: 500
    });
  }

  return {
    provider: providerName === 'google' ? 'google-html' : providerName,
    results: await provider(cleanQuery, { env, fetchImpl })
  };
}

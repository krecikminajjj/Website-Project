import { SearchProviderError } from './errors.js';
import { fetchSerpApiResults } from './serpapi.js';

/**
 * Validates a query and obtains normalized Google results through SerpApi.
 *
 * @param {unknown} query Search query supplied by the caller.
 * @param {object} [options] Optional dependencies used mainly by tests.
 * @param {NodeJS.ProcessEnv} [options.env] Environment configuration.
 * @param {typeof fetch} [options.fetchImpl] Fetch implementation for HTTP requests.
 * @returns {Promise<{provider: string, results: Array<object>}>} Search provider and normalized results.
 * @throws {SearchProviderError} When the query or runtime configuration is invalid.
 */
export async function searchGoogle(query, options = {}) {
  // Normalize unknown input types and remove insignificant surrounding whitespace.
  const cleanQuery = String(query ?? '').trim();
  if (!cleanQuery) {
    throw new SearchProviderError('Zadajte kľúčové slovné spojenie.', { statusCode: 400 });
  }

  // Dependency injection lets tests supply isolated environment values and a fake fetch.
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    throw new SearchProviderError('Táto verzia Node.js nemá funkciu fetch. Použite Node.js 18.18 alebo novší.', {
      statusCode: 500
    });
  }

  // Keep the provider-specific response behind one stable application-level interface.
  return {
    provider: 'serpapi',
    results: await fetchSerpApiResults(cleanQuery, { env, fetchImpl })
  };
}

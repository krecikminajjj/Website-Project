import { SearchProviderError } from './errors.js';
import { cleanText, hostnameFromUrl, isHttpUrl } from './utils.js';

const DEFAULT_SERPAPI_URL = 'https://serpapi.com/search.json';

/**
 * Requests Google results from SerpApi and converts them to the export schema.
 *
 * @param {string} query Clean search query.
 * @param {object} [options] Optional dependencies used mainly by tests.
 * @param {NodeJS.ProcessEnv} [options.env] Environment configuration and API key.
 * @param {typeof fetch} [options.fetchImpl] Fetch implementation for the SerpApi request.
 * @returns {Promise<Array<object>>} Normalized organic search results.
 * @throws {SearchProviderError} When configuration, networking, or SerpApi fails.
 */
export async function fetchSerpApiResults(query, options = {}) {
  // These dependencies can be replaced by tests without changing global process state.
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const apiKey = env.SERPAPI_KEY;

  if (!apiKey) {
    throw new SearchProviderError('Chýba SERPAPI_KEY potrebný na získanie výsledkov Google.', { statusCode: 500 });
  }

  // URLSearchParams handles percent-encoding of the query and all configuration values.
  const url = new URL(env.SERPAPI_URL ?? DEFAULT_SERPAPI_URL);
  url.searchParams.set('engine', 'google');
  url.searchParams.set('q', query);
  url.searchParams.set('google_domain', env.GOOGLE_DOMAIN ?? 'google.cz');
  url.searchParams.set('hl', env.GOOGLE_HL ?? 'cs');
  url.searchParams.set('gl', env.GOOGLE_GL ?? 'cz');
  url.searchParams.set('num', env.GOOGLE_NUM ?? '10');
  url.searchParams.set('api_key', apiKey);

  let response;
  try {
    // Ask explicitly for JSON so the provider knows which representation the client expects.
    response = await fetchImpl(url, { headers: { accept: 'application/json' } });
  } catch (error) {
    throw new SearchProviderError('Služba SerpApi nie je dostupná.', { cause: error });
  }

  // fetch resolves for HTTP errors, so status codes must be checked separately.
  if (!response.ok) {
    throw new SearchProviderError(`SerpApi vrátilo stav HTTP ${response.status}.`, { statusCode: 502 });
  }

  const payload = await response.json();
  // SerpApi may report an application error inside an otherwise successful HTTP response.
  if (payload.error) {
    throw new SearchProviderError(`Chyba SerpApi: ${payload.error}`, { statusCode: 502 });
  }

  return mapSerpApiOrganicResults(payload, Number.parseInt(env.GOOGLE_NUM ?? '10', 10));
}

/**
 * Filters and normalizes organic results returned by SerpApi.
 *
 * Invalid URLs, missing titles, and duplicate URLs are excluded.
 *
 * @param {object} payload Parsed SerpApi response.
 * @param {number} [limit=10] Maximum number of results to return.
 * @returns {Array<{position: number, title: string, url: string, displayedUrl: string, snippet: string}>}
 * Normalized and deduplicated organic results.
 */
export function mapSerpApiOrganicResults(payload, limit = 10) {
  // Reading only organic_results prevents ads and other SERP widgets from entering the export.
  const organicResults = Array.isArray(payload?.organic_results) ? payload.organic_results : [];
  const mappedResults = [];
  const seenUrls = new Set();

  for (const item of organicResults) {
    const url = cleanText(item.link ?? item.url);
    const title = cleanText(item.title);

    // Skip incomplete, unsafe, or duplicate entries returned by the provider.
    if (!title || !isHttpUrl(url) || seenUrls.has(url)) {
      continue;
    }

    seenUrls.add(url);
    // Recalculate positions after filtering so the exported numbering has no gaps.
    mappedResults.push({
      position: mappedResults.length + 1,
      title,
      url,
      displayedUrl: cleanText(item.displayed_link) || hostnameFromUrl(url),
      snippet: cleanText(item.snippet)
    });

    if (mappedResults.length === limit) {
      break;
    }
  }

  return mappedResults;
}

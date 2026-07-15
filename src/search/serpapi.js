import { SearchProviderError } from './errors.js';
import { cleanText, hostnameFromUrl, isHttpUrl } from './utils.js';

const DEFAULT_SERPAPI_URL = 'https://serpapi.com/search.json';

export async function fetchSerpApiResults(query, options = {}) {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const apiKey = env.SERPAPI_KEY;

  if (!apiKey) {
    throw new SearchProviderError('Chýba SERPAPI_KEY potrebný na získanie výsledkov Google.', { statusCode: 500 });
  }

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
    response = await fetchImpl(url, { headers: { accept: 'application/json' } });
  } catch (error) {
    throw new SearchProviderError('Služba SerpApi nie je dostupná.', { cause: error });
  }

  if (!response.ok) {
    throw new SearchProviderError(`SerpApi vrátilo stav HTTP ${response.status}.`, { statusCode: 502 });
  }

  const payload = await response.json();
  if (payload.error) {
    throw new SearchProviderError(`Chyba SerpApi: ${payload.error}`, { statusCode: 502 });
  }

  return mapSerpApiOrganicResults(payload, Number.parseInt(env.GOOGLE_NUM ?? '10', 10));
}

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

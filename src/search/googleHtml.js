import { SearchProviderError } from './errors.js';
import { parseGoogleOrganicResults } from './parser.js';

const DEFAULT_GOOGLE_SEARCH_URL = 'https://www.google.com/search';
const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export async function fetchGoogleHtmlResults(query, options = {}) {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const url = new URL(env.GOOGLE_SEARCH_URL ?? DEFAULT_GOOGLE_SEARCH_URL);

  url.searchParams.set('q', query);
  url.searchParams.set('num', env.GOOGLE_NUM ?? '10');
  url.searchParams.set('hl', env.GOOGLE_HL ?? 'cs');
  url.searchParams.set('gl', env.GOOGLE_GL ?? 'cz');
  url.searchParams.set('pws', '0');

  let response;
  try {
    response = await fetchImpl(url, {
      headers: {
        accept: 'text/html,application/xhtml+xml',
        'accept-language': 'cs-CZ,cs;q=0.9,en;q=0.7',
        'user-agent': env.GOOGLE_USER_AGENT ?? DEFAULT_USER_AGENT
      }
    });
  } catch (error) {
    throw new SearchProviderError('Google vyhledavani neni dostupne.', { cause: error });
  }

  if (!response.ok) {
    throw new SearchProviderError(`Google vratil HTTP ${response.status}.`, { statusCode: 502 });
  }

  const html = await response.text();
  const results = parseGoogleOrganicResults(html, Number.parseInt(env.GOOGLE_NUM ?? '10', 10));

  if (results.length === 0) {
    throw new SearchProviderError(
      'Google nevratil citelne organicke vysledky. Pro stabilni provoz nastavte SERPAPI_KEY.'
    );
  }

  return results;
}

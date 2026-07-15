import { cleanText, decodeHtmlEntities, hostnameFromUrl, isHttpUrl, stripHtml } from './utils.js';

const ANCHOR_PATTERN = /<a\b[^>]*href\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi;
const H3_PATTERN = /<h3\b[^>]*>([\s\S]*?)<\/h3>/i;

export function parseGoogleOrganicResults(html, limit = 10) {
  const documentHtml = String(html ?? '').replace(/\r?\n/g, ' ');
  const results = [];
  const seenUrls = new Set();

  let match;
  while ((match = ANCHOR_PATTERN.exec(documentHtml)) && results.length < limit) {
    const [, , rawHref, anchorHtml] = match;
    const titleMatch = anchorHtml.match(H3_PATTERN);

    if (!titleMatch) {
      continue;
    }

    const url = normalizeGoogleHref(rawHref);
    const title = stripHtml(titleMatch[1]);

    if (!title || !url || !isLikelyOrganicUrl(url)) {
      continue;
    }

    const dedupeKey = url.replace(/#.*$/, '');
    if (seenUrls.has(dedupeKey)) {
      continue;
    }

    seenUrls.add(dedupeKey);
    results.push({
      position: results.length + 1,
      title,
      url,
      displayedUrl: hostnameFromUrl(url),
      snippet: extractSnippet(documentHtml.slice(match.index, match.index + 3500))
    });
  }

  return results;
}

export function normalizeGoogleHref(rawHref, baseUrl = 'https://www.google.com') {
  const decodedHref = decodeHtmlEntities(rawHref);

  let parsedUrl;
  try {
    parsedUrl = new URL(decodedHref, baseUrl);
  } catch {
    return '';
  }

  const isGoogleRedirect =
    parsedUrl.pathname === '/url' ||
    parsedUrl.pathname === '/imgres' ||
    (parsedUrl.hostname.includes('google.') && parsedUrl.searchParams.has('q'));

  if (isGoogleRedirect) {
    const target = parsedUrl.searchParams.get('q') ?? parsedUrl.searchParams.get('url');
    if (!target) {
      return '';
    }

    try {
      return new URL(target).href;
    } catch {
      return '';
    }
  }

  return parsedUrl.href;
}

export function isLikelyOrganicUrl(url) {
  if (!isHttpUrl(url)) {
    return false;
  }

  const parsedUrl = new URL(url);
  const host = parsedUrl.hostname.toLowerCase();
  const path = parsedUrl.pathname.toLowerCase();

  if (/(^|\.)google\./.test(host)) {
    return false;
  }

  if (host === 'webcache.googleusercontent.com' || path.includes('/aclk')) {
    return false;
  }

  if (parsedUrl.searchParams.has('adurl')) {
    return false;
  }

  return true;
}

function extractSnippet(htmlSlice) {
  const patterns = [
    /<(?:div|span)\b[^>]*class\s*=\s*(["'])[^"']*(?:VwiC3b|IsZvec|aCOpRe|s3v9rd|hgKElc)[^"']*\1[^>]*>([\s\S]*?)<\/(?:div|span)>/gi,
    /<div\b[^>]*data-sncf\s*=\s*(["']).*?\1[^>]*>([\s\S]*?)<\/div>/gi
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(htmlSlice))) {
      const text = cleanText(stripHtml(match[2]));
      if (text && text.length > 15) {
        return text;
      }
    }
  }

  return '';
}

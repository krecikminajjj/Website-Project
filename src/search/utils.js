export function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

export function decodeHtmlEntities(value) {
  return String(value ?? '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (_, entity) => {
      const namedEntities = {
        amp: '&',
        apos: "'",
        gt: '>',
        hellip: '...',
        lt: '<',
        nbsp: ' ',
        quot: '"'
      };

      return namedEntities[entity.toLowerCase()] ?? `&${entity};`;
    });
}

export function stripHtml(value) {
  return cleanText(
    decodeHtmlEntities(
      String(value ?? '')
        .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
    )
  );
}

export function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function hostnameFromUrl(value) {
  try {
    return new URL(value).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

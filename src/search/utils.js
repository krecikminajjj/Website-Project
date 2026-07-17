/**
 * Converts a value to trimmed text and collapses repeated whitespace.
 *
 * @param {unknown} value Value to normalize.
 * @returns {string} Clean text, or an empty string for a nullish value.
 */
export function cleanText(value) {
  // Convert nullish values to empty text and collapse all whitespace to single spaces.
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * Checks whether a value is a valid HTTP or HTTPS URL.
 *
 * @param {string} value Value to validate.
 * @returns {boolean} True only for valid HTTP(S) URLs.
 */
export function isHttpUrl(value) {
  try {
    // URL parsing is stricter and safer than checking the string with a simple prefix.
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Extracts a hostname from a URL and removes a leading "www.".
 *
 * @param {string} value URL to parse.
 * @returns {string} Hostname, or an empty string when the URL is invalid.
 */
export function hostnameFromUrl(value) {
  try {
    // A hostname is more readable than a full URL when the provider omits displayed_link.
    return new URL(value).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

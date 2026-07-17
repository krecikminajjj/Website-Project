/**
 * Represents a controlled failure while validating or calling a search provider.
 */
export class SearchProviderError extends Error {
  /**
   * @param {string} message Human-readable error message.
   * @param {object} [options] Additional error metadata.
   * @param {unknown} [options.cause] Original low-level error.
   * @param {number} [options.statusCode=502] HTTP status returned by the server.
   * @param {boolean} [options.expose=true] Whether the message may be shown to clients.
   */
  constructor(message, options = {}) {
    // Preserve the original low-level error through the standard Error.cause property.
    super(message, { cause: options.cause });
    this.name = 'SearchProviderError';
    // Provider failures behave like a bad gateway unless a more specific status is supplied.
    this.statusCode = options.statusCode ?? 502;
    // The server checks this flag before exposing a detailed message to the browser.
    this.expose = options.expose ?? true;
  }
}

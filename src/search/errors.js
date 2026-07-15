export class SearchProviderError extends Error {
  constructor(message, options = {}) {
    super(message, { cause: options.cause });
    this.name = 'SearchProviderError';
    this.statusCode = options.statusCode ?? 502;
    this.expose = options.expose ?? true;
  }
}

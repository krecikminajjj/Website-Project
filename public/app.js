// Cache references to the page elements that are used by multiple interactions.
const form = document.querySelector('#searchForm');
const queryInput = document.querySelector('#query');
const statusElement = document.querySelector('#status');
const resultMeta = document.querySelector('#resultMeta');
const resultList = document.querySelector('#results');
const downloadButton = document.querySelector('#downloadButton');

// The latest successful response is retained so it can be downloaded later.
let currentPayload = null;

form.addEventListener('submit', async (event) => {
  // Handle the form with JavaScript instead of allowing a full-page navigation.
  event.preventDefault();

  const query = queryInput.value.trim();
  if (!query) {
    setStatus('Zadajte kľúčové slovné spojenie.', true);
    return;
  }

  // Clear stale output before starting a new request.
  setLoading(true);
  setStatus('Vyhľadávam organické výsledky...');
  resultMeta.textContent = '';
  resultList.replaceChildren();
  currentPayload = null;
  downloadButton.disabled = true;

  try {
    // encodeURIComponent prevents query characters such as '&' from changing the URL structure.
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
      headers: { accept: 'application/json' }
    });
    const payload = await response.json();

    if (!response.ok) {
      // Turn an HTTP failure into an exception handled by the shared catch block below.
      throw new Error(payload.error ?? 'Vyhľadávanie sa nepodarilo.');
    }

    currentPayload = payload;
    renderResults(payload);
    setStatus('Hotovo.');
    downloadButton.disabled = payload.results.length === 0;
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    // Re-enable the controls after both successful and failed requests.
    setLoading(false);
  }
});

downloadButton.addEventListener('click', () => {
  if (!currentPayload) {
    return;
  }

  // Create the export in the browser so no temporary file is needed on the server.
  const json = JSON.stringify(currentPayload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `google-serp-${slugify(currentPayload.query)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
});

/**
 * Renders normalized search results as safe DOM elements.
 *
 * @param {object} payload Search API response.
 * @returns {void}
 */
function renderResults(payload) {
  resultMeta.textContent = `Počet výsledkov: ${payload.count}, zdroj: ${payload.provider}`;
  resultList.replaceChildren();

  for (const result of payload.results) {
    // Build DOM nodes instead of injecting HTML, which prevents provider text from becoming markup.
    const item = document.createElement('li');
    const article = document.createElement('article');
    const title = document.createElement('a');
    const url = document.createElement('p');
    const snippet = document.createElement('p');

    item.className = 'result-item';
    article.className = 'result-card';
    title.className = 'result-title';
    title.href = result.url;
    title.target = '_blank';
    // Prevent the newly opened page from controlling this page through window.opener.
    title.rel = 'noopener noreferrer';
    title.textContent = `${result.position}. ${result.title}`;
    url.className = 'result-url';
    url.textContent = result.displayedUrl || result.url;
    snippet.className = 'result-snippet';
    snippet.textContent = result.snippet || 'Bez dostupného popisu.';

    article.append(title, url, snippet);
    item.append(article);
    resultList.append(item);
  }
}

/**
 * Enables or disables the search controls while a request is running.
 *
 * @param {boolean} isLoading Whether a search request is in progress.
 * @returns {void}
 */
function setLoading(isLoading) {
  // Disabling both controls prevents duplicate submissions while a request is in flight.
  form.querySelector('button[type="submit"]').disabled = isLoading;
  queryInput.disabled = isLoading;
}

/**
 * Displays a normal or error status message to the user.
 *
 * @param {string} message Message to display.
 * @param {boolean} [isError=false] Whether to apply the error state.
 * @returns {void}
 */
function setStatus(message, isError = false) {
  statusElement.textContent = message;
  // CSS uses this data attribute to apply the error color without changing classes.
  statusElement.dataset.state = isError ? 'error' : 'normal';
}

/**
 * Converts a search query into a safe, readable filename segment.
 *
 * @param {unknown} value Original search query.
 * @returns {string} Lowercase ASCII slug limited to 60 characters.
 */
function slugify(value) {
  // Produce a safe, readable filename from the original search query.
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'dopyt';
}

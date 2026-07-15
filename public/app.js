const form = document.querySelector('#searchForm');
const queryInput = document.querySelector('#query');
const statusElement = document.querySelector('#status');
const resultMeta = document.querySelector('#resultMeta');
const resultList = document.querySelector('#results');
const downloadButton = document.querySelector('#downloadButton');

let currentPayload = null;

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const query = queryInput.value.trim();
  if (!query) {
    setStatus('Zadajte kľúčové slovné spojenie.', true);
    return;
  }

  setLoading(true);
  setStatus('Vyhľadávam organické výsledky...');
  resultMeta.textContent = '';
  resultList.replaceChildren();
  currentPayload = null;
  downloadButton.disabled = true;

  try {
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
      headers: { accept: 'application/json' }
    });
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error ?? 'Vyhľadávanie sa nepodarilo.');
    }

    currentPayload = payload;
    renderResults(payload);
    setStatus('Hotovo.');
    downloadButton.disabled = payload.results.length === 0;
  } catch (error) {
    setStatus(error.message, true);
  } finally {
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

function renderResults(payload) {
  resultMeta.textContent = `Počet výsledkov: ${payload.count}, zdroj: ${payload.provider}`;
  resultList.replaceChildren();

  for (const result of payload.results) {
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

function setLoading(isLoading) {
  form.querySelector('button[type="submit"]').disabled = isLoading;
  queryInput.disabled = isLoading;
}

function setStatus(message, isError = false) {
  statusElement.textContent = message;
  statusElement.dataset.state = isError ? 'error' : 'normal';
}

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

import assert from 'node:assert/strict';
import test from 'node:test';

import { mapSerpApiOrganicResults } from '../src/search/serpapi.js';

test('mapSerpApiOrganicResults maps organic_results to the export schema', () => {
  // The middle item is intentionally incomplete and must be removed by the mapper.
  const payload = {
    organic_results: [
      {
        position: 1,
        title: 'Prvý výsledok',
        link: 'https://example.com/a',
        displayed_link: 'example.com',
        snippet: 'Popis prvého výsledku.'
      },
      {
        title: 'Výsledok bez URL'
      },
      {
        position: 3,
        title: 'Druhý výsledok',
        link: 'https://inizio.cz/',
        snippet: 'Popis druhého výsledku.'
      }
    ]
  };

  // The surviving entries are renumbered and a missing displayed URL is derived from the link.
  assert.deepEqual(mapSerpApiOrganicResults(payload), [
    {
      position: 1,
      title: 'Prvý výsledok',
      url: 'https://example.com/a',
      displayedUrl: 'example.com',
      snippet: 'Popis prvého výsledku.'
    },
    {
      position: 2,
      title: 'Druhý výsledok',
      url: 'https://inizio.cz/',
      displayedUrl: 'inizio.cz',
      snippet: 'Popis druhého výsledku.'
    }
  ]);
});

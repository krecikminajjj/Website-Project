import assert from 'node:assert/strict';
import test from 'node:test';

import { mapSerpApiOrganicResults } from '../src/search/serpapi.js';

test('mapSerpApiOrganicResults maps organic_results to the export schema', () => {
  const payload = {
    organic_results: [
      {
        position: 1,
        title: 'Prvni vysledek',
        link: 'https://example.com/a',
        displayed_link: 'example.com',
        snippet: 'Popis prvniho vysledku.'
      },
      {
        title: 'Vysledek bez URL'
      },
      {
        position: 3,
        title: 'Druhy vysledek',
        link: 'https://inizio.cz/',
        snippet: 'Popis druheho vysledku.'
      }
    ]
  };

  assert.deepEqual(mapSerpApiOrganicResults(payload), [
    {
      position: 1,
      title: 'Prvni vysledek',
      url: 'https://example.com/a',
      displayedUrl: 'example.com',
      snippet: 'Popis prvniho vysledku.'
    },
    {
      position: 2,
      title: 'Druhy vysledek',
      url: 'https://inizio.cz/',
      displayedUrl: 'inizio.cz',
      snippet: 'Popis druheho vysledku.'
    }
  ]);
});

import assert from 'node:assert/strict';
import test from 'node:test';

import { normalizeGoogleHref, parseGoogleOrganicResults } from '../src/search/parser.js';

test('parseGoogleOrganicResults returns only natural result links with structured fields', () => {
  const html = `
    <html>
      <body>
        <a href="/url?q=https%3A%2F%2Fexample.com%2Fguide%3Fx%3D1%26y%3D2&amp;sa=U">
          <h3>Example Result &amp; Guide</h3>
        </a>
        <div class="VwiC3b">Ukazka popisu prvniho organickeho vysledku.</div>

        <a href="https://www.google.com/aclk?adurl=https%3A%2F%2Fads.example.com">
          <h3>Placeny vysledek</h3>
        </a>

        <a href="/search?q=seo">
          <h3>Google interni odkaz</h3>
        </a>

        <a href="/url?q=https%3A%2F%2Fwww.inizio.cz%2Fsluzby&amp;sa=U">
          <h3>INIZIO Internet Media</h3>
        </a>
        <div class="IsZvec">Popis druheho organickeho vysledku s dostatecnou delkou.</div>
      </body>
    </html>
  `;

  assert.deepEqual(parseGoogleOrganicResults(html), [
    {
      position: 1,
      title: 'Example Result & Guide',
      url: 'https://example.com/guide?x=1&y=2',
      displayedUrl: 'example.com',
      snippet: 'Ukazka popisu prvniho organickeho vysledku.'
    },
    {
      position: 2,
      title: 'INIZIO Internet Media',
      url: 'https://www.inizio.cz/sluzby',
      displayedUrl: 'inizio.cz',
      snippet: 'Popis druheho organickeho vysledku s dostatecnou delkou.'
    }
  ]);
});

test('normalizeGoogleHref unwraps Google redirect URLs', () => {
  assert.equal(
    normalizeGoogleHref('/url?q=https%3A%2F%2Fexample.org%2Fpage&amp;sa=U'),
    'https://example.org/page'
  );
});

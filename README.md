# Google SERP export pro mozna.inizio.cz

Jednoducha Node aplikace se stranou s jednim inputem. Po zadani klicoveho slovniho spojeni vrati organicke vysledky z prvni strany Google a umozni je ulozit jako JSON.

## Spusteni lokalne

```bash
npm start
```

Aplikace pobezi na `http://localhost:3000`.

Pro stabilni produkcni provoz doporucuji pouzit SerpApi, protoze prime stahovani HTML z Google muze narazit na CAPTCHA nebo zmenu markup struktury:

```bash
SERPAPI_KEY=xxx SEARCH_PROVIDER=serpapi npm start
```

Bez `SERPAPI_KEY` se pouzije fallback `SEARCH_PROVIDER=google-html`, ktery parsuje primo HTML odpoved Google.

## Testy

```bash
npm test
```

Testy overuji:

- prevod SerpApi `organic_results` do vystupniho JSON schematu,
- parser Google HTML, vcetne odfiltrovani reklam/internich Google odkazu,
- API endpoint `/api/search` a validaci prazdneho dotazu.

## Docker Compose

```bash
docker compose up --build
```

Volitelne lze pridat promenne prostredi do `.env` podle `.env.example`.

## Vystupni format

Endpoint `GET /api/search?q=dotaz` vraci strukturovany JSON:

```json
{
  "query": "seo audit",
  "provider": "serpapi",
  "fetchedAt": "2026-07-08T12:00:00.000Z",
  "durationMs": 250,
  "count": 1,
  "results": [
    {
      "position": 1,
      "title": "Nazev vysledku",
      "url": "https://example.com/",
      "displayedUrl": "example.com",
      "snippet": "Popis vysledku"
    }
  ]
}
```

## Deploy

Na Render/Railway/Fly.io staci nastavit start command:

```bash
npm start
```

A promenne prostredi:

```bash
SEARCH_PROVIDER=serpapi
SERPAPI_KEY=xxx
NODE_ENV=production
```

## Poznamka k zadani

Vystup obsahuje pouze organicke vysledky. Produkcni cesta pres SerpApi pouziva pole `organic_results`; fallback parser z Google HTML odfiltruje Google interni odkazy a reklamni odkazy typu `/aclk`.

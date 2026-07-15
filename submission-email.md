Predmet: Prakticky test mozna.inizio.cz - Google SERP export

Dobry den, pane Jarosi,

v priloze posilam zdrojovy kod k praktickemu testu.

Odkazy:

- funkcni reseni: DOPLNIT_DEPLOY_URL
- video s popisem kodu a ukazkou zelenych testu: DOPLNIT_VIDEO_URL

Soucasti reseni:

- HTML stranka s jednim inputem pro zadani klicoveho slovniho spojeni,
- backend endpoint `/api/search`, ktery vraci organicke vysledky Google v JSON formatu,
- moznost ulozit vysledky na PC jako strukturovany JSON,
- unit testy pro vystupni schema, parser a API endpoint,
- Docker Compose pro lokalni vyvoj.

Priklad lokalniho spusteni:

```bash
npm test
npm start
```

Pro stabilni produkcni provoz je pripravena promenna `SERPAPI_KEY`, aby se pouzival SERP provider s polem `organic_results`.

S pozdravem
DOPLNIT_JMENO

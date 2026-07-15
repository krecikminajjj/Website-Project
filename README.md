# Export výsledkov Google pre mozna.inizio.cz

Jednoduchá Node.js aplikácia s HTML stránkou a jedným vstupným poľom. Po zadaní kľúčového slovného spojenia zobrazí organické výsledky z prvej strany Googlu a umožní ich uložiť do počítača ako štruktúrovaný JSON súbor.

## Požiadavky

- Node.js 18.18 alebo novší
- voliteľne Docker a Docker Compose
- pre spoľahlivú verejnú ukážku API kľúč zo služby SerpApi

## Lokálne spustenie

V PowerShelli spustite:

```powershell
$env:SERPAPI_KEY="vas_api_kluc"
npm start
```

Aplikácia bude dostupná na adrese `http://localhost:3000`.

API kľúč neukladajte do zdrojového kódu ani do Git repozitára.

## Testy

```powershell
npm test
```

Testy overujú:

- prevod `organic_results` zo SerpApi do výstupnej JSON schémy,
- API endpoint `/api/search` a validáciu prázdneho dopytu.

## Docker Compose

Najprv vytvorte lokálny súbor `.env` podľa vzoru `.env.example` a doplňte API kľúč. Potom spustite:

```powershell
docker compose up --build
```

Aplikácia bude dostupná na adrese `http://localhost:3000`.

## Výstupný formát

Endpoint `GET /api/search?q=dopyt` vracia štruktúrovaný JSON:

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
      "title": "Názov výsledku",
      "url": "https://example.com/",
      "displayedUrl": "example.com",
      "snippet": "Popis výsledku"
    }
  ]
}
```

Výstup obsahuje iba organické výsledky, pretože aplikácia spracúva výhradne pole `organic_results` zo SerpApi.

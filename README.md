# ⚡ Energetická mapa Slovenska

Statická webová mapa elektrizačnej sústavy SR (inšpirácia: OpenGridWorks, Open Infrastructure Map, MapYourGrid, The New Grid Atlas, Gridomics, Circara, Electricity Maps, ENTSO-E map).

- **Vedenia** podľa napätia (400 / 220 / 110 kV / nižšie), **rozvodne**, **elektrárne** podľa zdroja a výkonu, **dátové centrá** – z OpenStreetMap.
- **Day-ahead cena** elektriny pre SK (Energy-Charts API) s grafom.
- Kliknutie na objekt → atribúty + odkaz do OSM. Poloha mapy je v URL (`#zoom/lat/lng`), dá sa zdieľať.

Bez servera a bez API kľúčov: GitHub Action raz denne stiahne dáta do `data/` a GitHub Pages stránku servíruje.

## Spustenie

1. **Settings → Pages → Deploy from branch → `main` / root.**
2. **Actions → update-data → Run workflow** (prvé naplnenie `data/`).
3. Stránka: `https://<user>.github.io/<repo>/`

Lokálne:

```bash
node scripts/fetch-data.mjs && python3 -m http.server 8000
```

## Štruktúra

| Súbor | Účel |
|---|---|
| `index.html`, `app.js` | mapa (MapLibre GL, podklad OpenFreeMap), panel, graf cien |
| `scripts/fetch-data.mjs` | Overpass API → `data/lines.json`, `data/points.json`; Energy-Charts → `data/prices.json` |
| `scripts/osm2geojson.mjs` | prevod Overpass → GeoJSON (+ test `osm2geojson.test.mjs`) |
| `.github/workflows/data.yml` | denná aktualizácia dát |

Premenné: `OVERPASS_URL` (iný Overpass server), `BZN` (cenová zóna, predvolene `SK`).

## Čo tu (zatiaľ) nie je

- CO₂ intenzita a mix výroby (Electricity Maps chce API kľúč; ENTSO-E Transparency chce token – dá sa doplniť ako secret do Action).
- Voľná pripojiteľná kapacita distribúcie (mapa ZSDIS nemá otvorené dáta).
- Cezhraničné toky.

Licencia dát: © OpenStreetMap prispievatelia, ODbL.

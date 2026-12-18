# ⚡ Energetická mapa Slovenska

Statická webová mapa elektrizačnej sústavy SR (inšpirácia: OpenGridWorks, Open Infrastructure Map, MapYourGrid, The New Grid Atlas, Gridomics, Circara, Electricity Maps, ENTSO-E map).

- **Vedenia** podľa napätia (400 / 220 / 110 kV / nižšie), **rozvodne**, **elektrárne** podľa zdroja a výkonu, **dátové centrá** – z OpenStreetMap.
- **Cezhraničné toky** CZ / PL / HU / UA (šípky na hraniciach, export/import v GW, saldo) a **aktuálny mix výroby** + spotreba – Energy-Charts (zdroj ENTSO-E), aktualizácia každú hodinu.
- **Day-ahead cena** elektriny pre SK (Energy-Charts API) s grafom.
- Kliknutie na objekt → atribúty + odkaz do OSM. Poloha mapy je v URL (`#zoom/lat/lng`), dá sa zdieľať.

Bez servera a bez API kľúčov: GitHub Actions sťahujú dáta do `data/` (sieť z OSM denne, toky/mix/ceny každú hodinu) a GitHub Pages stránku servíruje.

## Spustenie

1. **Settings → Pages → Deploy from branch → `main` / root.**
2. **Actions → update-data → Run workflow** (prvé naplnenie `data/`).
3. Stránka: `https://<user>.github.io/<repo>/`

Lokálne:

```bash
node scripts/fetch-data.mjs && node scripts/fetch-live.mjs && python3 -m http.server 8000
```

## Štruktúra

| Súbor | Účel |
|---|---|
| `index.html`, `app.js` | mapa (MapLibre GL, podklad OpenFreeMap), panel, graf cien |
| `scripts/fetch-data.mjs` | Overpass API → `data/lines.json`, `data/points.json` (denne) |
| `scripts/fetch-live.mjs`, `energy-charts.mjs` | Energy-Charts → `data/prices.json`, `flows.json`, `mix.json` (každú hodinu) |
| `scripts/osm2geojson.mjs` | prevod Overpass → GeoJSON (+ test `osm2geojson.test.mjs`) |
| `.github/workflows/data.yml`, `live.yml` | denná / hodinová aktualizácia dát |

Premenné: `OVERPASS_URL` (iný Overpass server), `BZN` (cenová zóna, predvolene `SK`).

## Čo tu (zatiaľ) nie je

- CO₂ intenzita (Electricity Maps chce API kľúč).
- Voľná pripojiteľná kapacita distribúcie (mapa ZSDIS nemá otvorené dáta).
- Toky po jednotlivých vedeniach (verejne sú len súčty za hranicu).

Licencia dát: © OpenStreetMap prispievatelia, ODbL. Toky a výroba: Energy-Charts (Fraunhofer ISE), zdroj ENTSO-E.

⚠️ **Ceny:** Energy-Charts uvádza pri cenových dátach licenciu *„len na súkromné a interné použitie“* (dáta EPEX SPOT). Na verejnej stránke ich zobrazuj len so súhlasom poskytovateľa, inak ich vypni (vymaž `prices` z `scripts/fetch-live.mjs` a `data/prices.json`).

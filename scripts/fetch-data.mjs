// Runs daily in GitHub Actions: downloads OSM grid data into data/.
import { writeFile, mkdir } from 'node:fs/promises';
import { lines, points } from './osm2geojson.mjs';

const SERVERS = process.env.OVERPASS_URL ? [process.env.OVERPASS_URL]
  : ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const UA = { 'User-Agent': 'sk-energy-map (GitHub Actions)' };
const AREA = 'area["ISO3166-1"="SK"][admin_level=2]->.a;';

// Public Overpass servers are often busy (429/502/504): try each server, 3 rounds with backoff.
async function overpass(q) {
  const body = new URLSearchParams({ data: `[out:json][timeout:300];${AREA}${q}` });
  for (let round = 0; ; round++) {
    for (const url of SERVERS) {
      try {
        const r = await fetch(url, { method: 'POST', headers: UA, body });
        if (r.ok) return await r.json();
        console.warn(`${url}: ${r.status} ${(await r.text()).slice(0, 100)}`);
      } catch (err) { console.warn(`${url}: ${err.message}`); }
    }
    if (round === 2) throw new Error('all Overpass servers failed');
    await new Promise((res) => setTimeout(res, 60_000 * (round + 1)));
  }
}

const save = (name, obj) => writeFile(`data/${name}.json`, JSON.stringify(obj));
await mkdir('data', { recursive: true });

// Overpass failure fails the job, so the last good data stays committed.
const l = lines(await overpass('(way["power"~"^(line|minor_line|cable)$"](area.a););out tags geom;'));
const p = points(await overpass('(nwr["power"~"^(plant|substation)$"](area.a);nwr["telecom"="data_center"](area.a););out tags center;'));
await save('lines', l);
await save('points', p);
console.log(`lines: ${l.features.length}, points: ${p.features.length}`);

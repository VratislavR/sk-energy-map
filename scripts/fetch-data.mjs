// Runs in GitHub Actions: downloads OSM grid data + day-ahead prices into data/.
import { writeFile, mkdir } from 'node:fs/promises';
import { lines, points } from './osm2geojson.mjs';

const OVERPASS = process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter';
const UA = { 'User-Agent': 'sk-energy-map (GitHub Actions)' };
const AREA = 'area["ISO3166-1"="SK"][admin_level=2]->.a;';

async function overpass(q) {
  const r = await fetch(OVERPASS, { method: 'POST', headers: UA, body: new URLSearchParams({ data: `[out:json][timeout:300];${AREA}${q}` }) });
  if (!r.ok) throw new Error(`Overpass ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

const save = (name, obj) => writeFile(`data/${name}.json`, JSON.stringify(obj));
await mkdir('data', { recursive: true });

// Overpass failure fails the job, so the last good data stays committed.
const l = lines(await overpass('(way["power"~"^(line|minor_line|cable)$"](area.a););out tags geom;'));
const p = points(await overpass('(nwr["power"~"^(plant|substation)$"](area.a);nwr["telecom"="data_center"](area.a););out tags center;'));
await save('lines', l);
await save('points', p);
console.log(`lines: ${l.features.length}, points: ${p.features.length}`);

// Prices are optional: on failure keep the previous file.
try {
  const bzn = process.env.BZN || 'SK';
  const r = await fetch(`https://api.energy-charts.info/price?bzn=${bzn}`, { headers: UA });
  if (!r.ok) throw new Error(`energy-charts ${r.status}`);
  const { unix_seconds: t, price, unit } = await r.json();
  if (!Array.isArray(t) || t.length !== price?.length) throw new Error('unexpected price payload');
  await save('prices', { bzn, unit, updated: new Date().toISOString(), points: t.map((s, i) => [s, price[i]]) });
  console.log(`prices: ${t.length}`);
} catch (err) {
  console.warn(`prices skipped: ${err.message}`);
}

// Runs hourly in GitHub Actions: Energy-Charts cross-border flows, generation mix -> data/.
// Each file is optional: on failure the previous version stays committed.
import { writeFile, mkdir } from 'node:fs/promises';
import { latestFlows, latestMix } from './energy-charts.mjs';

const UA = { 'User-Agent': 'sk-energy-map (GitHub Actions)' };
await mkdir('data', { recursive: true });

async function job(name, path, build) {
  try {
    const r = await fetch(`https://api.energy-charts.info/${path}`, { headers: UA });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const out = build(await r.json());
    if (!out) throw new Error('no usable data');
    await writeFile(`data/${name}.json`, JSON.stringify({ updated: new Date().toISOString(), ...out }));
    console.log(`${name}: ok`);
  } catch (err) {
    console.warn(`${name} skipped: ${err.message}`);
  }
}

await job('flows', 'cbpf?country=sk', latestFlows);
await job('mix', 'public_power?country=sk', latestMix);

// Runs hourly in GitHub Actions: Energy-Charts prices, cross-border flows, generation mix -> data/.
import { writeFile, mkdir } from 'node:fs/promises';

const UA = { 'User-Agent': 'sk-energy-map (GitHub Actions)' };
await mkdir('data', { recursive: true });

// PROBE: save raw responses to learn their shape.
for (const [name, path] of [['raw-cbpf', 'cbpf?country=sk'], ['raw-power', 'public_power?country=sk'], ['raw-price', 'price?bzn=SK']]) {
  const r = await fetch(`https://api.energy-charts.info/${path}`, { headers: UA });
  const text = await r.text();
  console.log(name, r.status, text.slice(0, 300));
  await writeFile(`data/${name}.json`, text);
}

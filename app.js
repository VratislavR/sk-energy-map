const SOURCES = { nuclear: ['#af7aa1', 'jadro'], hydro: ['#4e79a7', 'voda'], solar: ['#edc948', 'slnko'], wind: ['#76b7b2', 'vietor'],
  gas: ['#f28e2b', 'plyn'], coal: ['#6b7280', 'uhlie'], biomass: ['#59a14f', 'biomasa'], biogas: ['#8cd17d', 'bioplyn'], '': ['#bab0ac', 'iné'] };

const kvColor = ['step', ['get', 'kv'], '#9ca3af', 110, '#4e79a7', 220, '#59a14f', 400, '#e15759'];
const srcColor = ['match', ['coalesce', ['get', 'source'], ''],
  ...Object.entries(SOURCES).filter(([k]) => k).flatMap(([k, [c]]) => [k, c]), SOURCES[''][0]];
const kind = (k) => ['==', ['get', 'kind'], k];

const LAYERS = {
  lines: [{ source: 'lines', type: 'line', paint: { 'line-color': kvColor,
    'line-width': ['interpolate', ['linear'], ['zoom'], 6, ['step', ['get', 'kv'], 0.4, 110, 0.8, 220, 1.2, 400, 2], 13, ['step', ['get', 'kv'], 1, 110, 2, 220, 3, 400, 5]] } }],
  substations: [{ source: 'points', type: 'circle', filter: kind('substation'), minzoom: 7,
    paint: { 'circle-radius': ['step', ['get', 'kv'], 2, 110, 3, 220, 4.5, 400, 6], 'circle-color': '#fff', 'circle-stroke-color': kvColor, 'circle-stroke-width': 2 } }],
  plants: [{ source: 'points', type: 'circle', filter: kind('plant'),
    paint: { 'circle-radius': ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'mw'], 1]], 0, 3, 45, 18], 'circle-color': srcColor,
      'circle-opacity': 0.85, 'circle-stroke-color': '#111', 'circle-stroke-width': 0.5 } }],
  datacenters: [{ source: 'points', type: 'circle', filter: kind('datacenter'),
    paint: { 'circle-radius': 6, 'circle-color': '#38bdf8', 'circle-stroke-color': '#0c4a6e', 'circle-stroke-width': 2 } }],
};

document.getElementById('srcLegend').innerHTML = Object.values(SOURCES)
  .map(([c, n]) => `<span class="dot" style="background:${c}"></span>${n}`).join('');

const map = new maplibregl.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/positron',
  bounds: [[16.8, 47.7], [22.6, 49.65]], hash: true, // URL hash, if present, wins over bounds
  fitBoundsOptions: { padding: innerWidth > 600 ? { left: 330, right: 20, top: 20, bottom: 20 } : 10 } });
map.addControl(new maplibregl.NavigationControl(), 'top-right');
map.addControl(new maplibregl.ScaleControl(), 'bottom-right');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

map.on('load', async () => {
  for (const name of ['lines', 'points']) {
    map.addSource(name, { type: 'geojson', data: `data/${name}.json` });
  }
  for (const [group, defs] of Object.entries(LAYERS)) {
    defs.forEach((d, i) => map.addLayer({ id: `${group}-${i}`, ...d }));
  }
  const ids = Object.entries(LAYERS).flatMap(([g, d]) => d.map((_, i) => `${g}-${i}`));
  map.on('click', (e) => {
    const f = map.queryRenderedFeatures([[e.point.x - 4, e.point.y - 4], [e.point.x + 4, e.point.y + 4]], { layers: ids })[0];
    if (!f) return;
    const rows = Object.entries(f.properties).filter(([, v]) => v !== null && v !== '' && v !== 'null')
      .map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');
    const [type, id] = String(f.properties.id).includes('/') ? String(f.properties.id).split('/') : ['way', f.properties.id];
    new maplibregl.Popup().setLngLat(e.lngLat)
      .setHTML(`<table>${rows}</table><a href="https://www.openstreetmap.org/${esc(type)}/${esc(id)}" target="_blank" rel="noopener">OSM ↗</a>`).addTo(map);
  });
  ids.forEach((id) => {
    map.on('mouseenter', id, () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', id, () => { map.getCanvas().style.cursor = ''; });
  });
  document.querySelectorAll('[data-layer]').forEach((cb) => cb.addEventListener('change', () =>
    LAYERS[cb.dataset.layer].forEach((_, i) => map.setLayoutProperty(`${cb.dataset.layer}-${i}`, 'visibility', cb.checked ? 'visible' : 'none'))));
});

const getJSON = (f) => fetch(`data/${f}.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
const time = (t) => new Date(t * 1000).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' });
const num = (v, d = 0) => v.toLocaleString('sk-SK', { maximumFractionDigits: d, minimumFractionDigits: d });

// Label positions near the main interconnectors on each border.
const BORDERS = { 'Czech Republic': ['CZ', [17.35, 48.95]], Poland: ['PL', [20.2, 49.45]],
  Hungary: ['HU', [19.3, 47.98]], Ukraine: ['UA', [22.35, 48.62]] };

getJSON('flows').then(({ t, flows }) => {
  let net = 0;
  for (const [name, gw] of Object.entries(flows)) {
    net += gw;
    const [code, at] = BORDERS[name] ?? [];
    if (!at) continue;
    const el = document.createElement('div');
    el.className = `flow ${gw < 0 ? 'ex' : 'im'}`;
    el.textContent = gw < 0 ? `SK → ${code} ${num(-gw, 2)}` : `${code} → SK ${num(gw, 2)}`;
    el.title = `${name}: ${gw < 0 ? 'export' : 'import'} ${num(Math.abs(gw), 3)} GW (${time(t)})`;
    new maplibregl.Marker({ element: el }).setLngLat(at).addTo(map);
  }
  document.getElementById('fNet').textContent = `${num(Math.abs(net), 2)} GW`;
  document.getElementById('fNetL').textContent = net < 0 ? 'čistý export' : 'čistý import';
  document.getElementById('flowT').textContent = `(${time(t)})`;
}).catch(() => { document.getElementById('flowT').textContent = '– nedostupné'; });

const MIX_SK = { Nuclear: 'jadro', 'Hydro Run-of-River': 'voda prietoková', 'Hydro water reservoir': 'voda nádrž',
  'Hydro pumped storage': 'prečerpávacia', 'Fossil gas': 'plyn', 'Fossil brown coal / lignite': 'hnedé uhlie',
  'Fossil hard coal': 'čierne uhlie', 'Fossil oil': 'ropa', Biomass: 'biomasa', 'Wind onshore': 'vietor', Solar: 'slnko',
  Others: 'iné', 'Other renewables': 'iné OZE', Waste: 'odpad', Geothermal: 'geotermálna' };
getJSON('mix').then(({ t, load, mix }) => {
  const rows = Object.entries(mix).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((s, [, v]) => s + v, 0);
  document.getElementById('mix').innerHTML = rows.map(([k, v]) => `<span>${esc(MIX_SK[k] ?? k)}</span>`
    + `<i style="width:${((v / total) * 100).toFixed(1)}%"></i><span>${num(v)} MW</span>`).join('')
    + `<b>spolu</b><span></span><b>${num(total)} MW</b>`;
  document.getElementById('fLoad').textContent = `${num(load / 1000, 2)} GW`;
  document.getElementById('mixT').textContent = `(${time(t)})`;
}).catch(() => { document.getElementById('mixT').textContent = '– nedostupné'; });

document.getElementById('toggle').onclick = () => document.getElementById('panel').classList.toggle('closed');

getJSON('prices').then(({ bzn, unit, updated, points }) => {
  const vals = points.map(([, p]) => p).filter((p) => p != null);
  const now = Date.now() / 1000;
  const cur = [...points].reverse().find(([t]) => t <= now)?.[1];
  const fmt = (v) => (v == null ? '–' : v.toFixed(0));
  Object.entries({ pNow: cur, pMin: Math.min(...vals), pMax: Math.max(...vals) }).forEach(([id, v]) => { document.getElementById(id).textContent = fmt(v); });
  document.getElementById('bzn').textContent = `(${bzn})`;
  document.getElementById('pUnit').textContent = unit;
  document.getElementById('updated').textContent = new Date(updated).toLocaleString('sk-SK');
  const svg = document.getElementById('chart');
  const W = 300, H = 90, t0 = points[0][0], t1 = points.at(-1)[0];
  const lo = Math.min(0, ...vals), hi = Math.max(...vals) || 1;
  const x = (t) => ((t - t0) / (t1 - t0 || 1)) * W, y = (p) => H - ((p - lo) / (hi - lo || 1)) * H;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  const d = points.filter(([, p]) => p != null).map(([t, p], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(p).toFixed(1)}`).join('');
  svg.innerHTML = `<line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="#475569" stroke-dasharray="3"/>`
    + `<line x1="${x(now)}" x2="${x(now)}" y1="0" y2="${H}" stroke="#64748b"/>`
    + `<path d="${d}" fill="none" stroke="#38bdf8" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
}).catch(() => { document.getElementById('pUnit').textContent = 'Ceny zatiaľ nie sú k dispozícii.'; });

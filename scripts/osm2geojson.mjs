// Overpass JSON (out geom / out center) -> GeoJSON for the map layers.

export const maxKv = (v) => {
  const n = Math.max(0, ...String(v ?? '').split(/[;,]/).map(Number).filter(Number.isFinite));
  return Math.round(n / 1000);
};

// "880 MW" -> 880, "500 kW" -> 0.5, "yes"/missing -> null
export const parseMW = (v) => {
  const m = /^\s*([\d.]+)\s*(GW|MW|kW|W)\s*$/i.exec(v ?? '');
  if (!m) return null;
  return Number(m[1]) * { gw: 1000, mw: 1, kw: 1e-3, w: 1e-6 }[m[2].toLowerCase()];
};

const fc = (features) => ({ type: 'FeatureCollection', features });
const r5 = (x) => Math.round(x * 1e5) / 1e5; // ~1 m, keeps lines.json small
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== ''));

export function lines(osm) {
  return fc(osm.elements
    .filter((e) => e.type === 'way' && e.geometry?.length > 1)
    .map(({ id, tags = {}, geometry }) => ({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: geometry.map((p) => [r5(p.lon), r5(p.lat)]) },
      properties: clean({ id, kv: maxKv(tags.voltage), name: tags.name, operator: tags.operator, voltage: tags.voltage, cables: tags.cables, line: tags.power }),
    })));
}

export function points(osm) {
  return fc(osm.elements
    .map((e) => ({ e, c: e.center ?? (e.lat != null ? { lat: e.lat, lon: e.lon } : null) }))
    .filter(({ c }) => c)
    .map(({ e: { id, type, tags = {} }, c }) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [r5(c.lon), r5(c.lat)] },
      properties: clean({
        id: `${type}/${id}`,
        kind: tags.power === 'plant' ? 'plant' : tags.power === 'substation' ? 'substation' : 'datacenter',
        name: tags.name, operator: tags.operator, kv: maxKv(tags.voltage),
        source: tags['plant:source'], mw: parseMW(tags['plant:output:electricity']),
      }),
    })));
}

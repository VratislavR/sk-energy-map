// Energy-Charts API payloads -> small snapshots for the map.

const DERIVED = new Set(['Load', 'Residual load', 'Renewable share of load', 'Renewable share of generation',
  'Cross border electricity trading', 'Hydro pumped storage consumption']);

// cbpf: GW per neighbour, + = import to SK, - = export (checked against load - production).
// The newest rows arrive partially filled (zeros for countries not yet reported), so take the
// last row where at most one country is null/0.
// shortcut: assumes at most one interconnector is genuinely at 0; revisit if snapshots jump back in time.
export function latestFlows({ unix_seconds: t, countries }) {
  const each = countries.filter((c) => c.name !== 'sum');
  for (let i = t.length - 1; i >= 0; i--) {
    if (each.filter((c) => !c.data[i]).length <= 1) {
      return { t: t[i], flows: Object.fromEntries(each.map((c) => [c.name, c.data[i] ?? 0])) };
    }
  }
  return null;
}

// public_power: MW per source at the last hour that has a load value.
export function latestMix({ unix_seconds: t, production_types: types }) {
  const load = types.find((p) => p.name === 'Load')?.data ?? [];
  const i = load.findLastIndex((v) => v != null);
  if (i < 0) return null;
  const mix = Object.fromEntries(types.filter((p) => !DERIVED.has(p.name) && p.data[i] > 0).map((p) => [p.name, p.data[i]]));
  return { t: t[i], load: load[i], mix };
}

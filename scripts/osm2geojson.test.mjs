import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maxKv, parseMW, lines, points } from './osm2geojson.mjs';

test('maxKv', () => {
  assert.equal(maxKv('400000;220000'), 400);
  assert.equal(maxKv('22000'), 22);
  assert.equal(maxKv(undefined), 0);
  assert.equal(maxKv('medium'), 0);
});

test('parseMW', () => {
  assert.equal(parseMW('880 MW'), 880);
  assert.equal(parseMW('500 kW'), 0.5);
  assert.equal(parseMW('yes'), null);
});

test('lines + points', () => {
  const osm = { elements: [
    { type: 'way', id: 1, tags: { power: 'line', voltage: '400000' }, geometry: [{ lat: 48, lon: 17 }, { lat: 48.1234567, lon: 17.1 }] },
    { type: 'way', id: 2, tags: { power: 'line' }, geometry: [{ lat: 48, lon: 17 }] }, // too short
    { type: 'node', id: 3, lat: 48.5, lon: 18, tags: { power: 'substation', voltage: '110000' } },
    { type: 'way', id: 4, center: { lat: 48.2, lon: 17.6 }, tags: { power: 'plant', 'plant:source': 'nuclear', 'plant:output:electricity': '2 GW' } },
    { type: 'way', id: 5, tags: { telecom: 'data_center' } }, // no center
  ] };
  const l = lines(osm).features;
  assert.equal(l.length, 1);
  assert.deepEqual(l[0].geometry.coordinates, [[17, 48], [17.1, 48.12346]]);
  assert.equal(l[0].properties.kv, 400);
  assert.equal('name' in l[0].properties, false);
  const p = points(osm).features;
  assert.deepEqual(p.map((f) => f.properties.kind), ['substation', 'plant']);
  assert.equal(p[1].properties.mw, 2000);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latestFlows, latestMix } from './energy-charts.mjs';

test('latestFlows skips the partially filled newest row', () => {
  const r = latestFlows({ unix_seconds: [1, 2, 3], countries: [
    { name: 'Czech Republic', data: [2.0, 2.2, 2.1] },
    { name: 'Hungary', data: [-2.5, -2.7, 0] },
    { name: 'Poland', data: [0.9, 0, 0] }, // genuinely 0 at t=2 is allowed
    { name: 'Ukraine', data: [-0.7, -0.8, null] },
    { name: 'sum', data: [-0.3, -1.3, 2.1] },
  ] });
  assert.deepEqual(r, { t: 2, flows: { 'Czech Republic': 2.2, Hungary: -2.7, Poland: 0, Ukraine: -0.8 } });
});

test('latestMix uses last hour with load and drops derived series', () => {
  const r = latestMix({ unix_seconds: [1, 2], production_types: [
    { name: 'Nuclear', data: [2400, 2450] },
    { name: 'Solar', data: [5, 0] },
    { name: 'Load', data: [3800, null] },
    { name: 'Cross border electricity trading', data: [-200, -250] },
  ] });
  assert.deepEqual(r, { t: 1, load: 3800, mix: { Nuclear: 2400, Solar: 5 } });
});

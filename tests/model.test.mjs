import test from 'node:test';
import assert from 'node:assert/strict';
import { rotation, matches, decade } from '../web/model.mjs';
test('camera freezes, reverses, advances and admits ties', () => {
  assert.equal(rotation(240, 24, 6).speed, 0);
  assert.equal(rotation(210, 24, 6).speed, -30);
  assert.equal(rotation(270, 24, 6).speed, 30);
  assert.equal(rotation(120, 24, 6).tie, true);
  assert.equal(rotation(0, 24, 6).angle, 0);
});
test('camera steps differ only by full spacings', () => {
  for (let n = 2; n <= 16; n++)
    for (let f = 8; f <= 60; f++)
      for (let rpm = 0; rpm <= 600; rpm += 17) {
        const r = rotation(rpm, f, n);
        assert(Math.abs(r.angle - r.apparent - r.skip * r.pitch) < 1e-8);
        assert(Math.abs(r.apparent) <= r.pitch / 2 + 1e-9);
      }
});
test('new towns, accents and decades are searchable', () => {
  const c = {
    year: 2031,
    make: 'Test',
    model: 'Coupe',
    town: 'Québec',
    province: 'Quebec',
  };
  assert.equal(decade(c), '2030s');
  assert(matches(c, { q: 'quebec test', era: '2030s' }));
  assert(!matches(c, { town: 'Another' }));
});

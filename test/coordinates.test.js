'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { parseCoordinates } = require('../coordinates');

test('accepts zero and geographic boundaries', () => {
  for (const [latitude, longitude] of [[0, 0], [-90, 180], [90, -180]]) {
    assert.deepEqual(parseCoordinates(latitude, longitude), { latitude, longitude });
  }
});

test('retains compatibility with numeric strings', () => {
  assert.deepEqual(parseCoordinates(' 12.75 ', '-42.125'), { latitude: 12.75, longitude: -42.125 });
});

test('rejects missing, non-numeric and JSON values that Number() coerces', () => {
  for (const value of [undefined, null, '', '  ', true, false, [], [0], {}, 'NaN', NaN, Infinity]) {
    assert.equal(parseCoordinates(value, 0), null);
    assert.equal(parseCoordinates(0, value), null);
  }
});

test('rejects out-of-range coordinates without rounding them', () => {
  for (const latitude of [-90.0001, 90.0001]) assert.equal(parseCoordinates(latitude, 0), null);
  for (const longitude of [-180.0001, 180.0001]) assert.equal(parseCoordinates(0, longitude), null);
});

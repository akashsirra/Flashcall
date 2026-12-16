'use strict';

function parseCoordinate(value, limit) {
  if (typeof value !== 'number' && (typeof value !== 'string' || value.trim() === '')) {
    return null;
  }

  const coordinate = Number(value);
  return Number.isFinite(coordinate) && Math.abs(coordinate) <= limit ? coordinate : null;
}

function parseCoordinates(lat, lng) {
  const latitude = parseCoordinate(lat, 90);
  const longitude = parseCoordinate(lng, 180);
  return latitude === null || longitude === null ? null : { latitude, longitude };
}

module.exports = { parseCoordinates };

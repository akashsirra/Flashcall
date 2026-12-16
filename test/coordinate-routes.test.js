'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const coordinates = require('../coordinates');

function loadRoutes() {
  const handlers = {};
  const calls = [];
  const noop = () => {};
  const app = { use: noop, get: noop, listen: noop, post: (route, handler) => { handlers[route] = handler; } };
  const express = Object.assign(() => app, { static: noop, json: noop });
  const deps = {
    express,
    cors: noop,
    dotenv: { config: noop },
    pg: { Pool: class { async query(sql, params) { calls.push(params); return { rows: sql.includes('RETURNING id') ? [{ id: 1 }] : [] }; } } },
    'web-push': { setVapidDetails: noop },
    './coordinates': coordinates,
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../index.js'), 'utf8'), {
    require: (name) => { assert.ok(Object.hasOwn(deps, name)); return deps[name]; },
    console: { log: noop, error: noop },
    process: { env: {} },
  });

  async function request(route, body) {
    const response = { status: 200 };
    const res = { status: (status) => { response.status = status; return res; }, json: (data) => { response.body = data; } };
    await handlers[route]({ body }, res);
    return response;
  }

  return { request, calls };
}

test('location routes reject invalid coordinates before any database call', async () => {
  const { request, calls } = loadRoutes();
  for (const body of [undefined, { lat: null }, { lat: '', lng: 0 }, { lat: 0, lng: true }]) {
    const fields = body && { ...body, message: 'Test', minutes: 5, subscription: { endpoint: 'https://example.invalid' } };
    const register = await request('/register', fields);
    const flash = await request('/flash', fields);
    assert.equal(register.status, 400);
    assert.equal(register.body.error, 'INVALID_REGISTRATION');
    assert.equal(flash.status, 400);
    assert.equal(flash.body.error, 'INVALID_LOCATION');
  }
  assert.equal(calls.length, 0);
});

test('location routes pass validated numbers, including zero, to PostgreSQL', async () => {
  const { request, calls } = loadRoutes();
  assert.equal((await request('/register', { lat: 0, lng: '-42.125', subscription: { endpoint: 'https://example.invalid' } })).status, 200);
  assert.equal((await request('/flash', { lat: '0', lng: -42.125, message: 'Test', minutes: 5 })).status, 200);
  assert.deepEqual(Array.from(calls[0]).slice(2), [0, -42.125]);
  assert.deepEqual(Array.from(calls[1]), [0, -42.125, 5]);
});

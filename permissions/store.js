const { app } = require('electron');
const path = require('path');
const fs = require('fs');

const STORE_PATH = path.join(app.getPath('userData'), 'permissions.json');

function load() {
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function save(data) {
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2));
}

function get(origin, permission) {
  const store = load();
  return store?.[origin]?.[permission] ?? 'undecided';
}

function set(origin, permission, state) {
  const store = load();
  if (!store[origin]) store[origin] = {};
  store[origin][permission] = state;
  save(store);
}

function getAll(origin) {
  const store = load();
  return store[origin] ?? {};
}

function reset(origin) {
  const store = load();
  delete store[origin];
  save(store);
}

function resetAll() {
  save({});
}

module.exports = { get, set, getAll, reset, resetAll };

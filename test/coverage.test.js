const test = require('node:test');
const assert = require('node:assert/strict');
const { validateCoverageZone, validateZoneId } = require('../src/utils/coverage-input');

test('normalise le nom et accepte les deux statuts de couverture', () => {
  assert.deepEqual(validateCoverageZone({ name: '  Katindo  Nord ', status: 'covered' }), ['Katindo Nord', 'covered']);
  assert.deepEqual(validateCoverageZone({ name: 'Katindo', status: 'coming_soon' }), ['Katindo', 'coming_soon']);
});
test('refuse les noms vides, trop longs et les statuts inconnus', () => {
  for (const body of [{}, { name: '  ', status: 'covered' }, { name: 42, status: 'covered' }, { name: 'a'.repeat(121), status: 'covered' }, { name: 'Goma', status: 'other' }]) {
    assert.throws(() => validateCoverageZone(body), { statusCode: 400 });
  }
});
test('refuse les identifiants invalides avant toute écriture', () => {
  assert.equal(validateZoneId('12'), 12);
  for (const id of ['0', '-1', '1.5', '1 OR 1=1', '99999999999999999999']) assert.throws(() => validateZoneId(id), { statusCode: 400 });
});

test('réserve les écritures aux administrateurs et managers', () => {
  const { allowRoles } = require('../src/middleware/auth');
  const authorize = allowRoles('admin', 'manager');
  for (const role of ['admin', 'manager']) {
    let allowed = false;
    authorize({ user: { role } }, {}, () => { allowed = true; });
    assert.equal(allowed, true);
  }
  for (const role of ['client', 'technician', undefined]) {
    assert.throws(() => authorize({ user: { role } }, {}, () => {}), { statusCode: 403 });
  }
});

test('publie les zones enregistrées et traite les doublons et suppressions absentes', async () => {
  const dbPath = require.resolve('../src/config/database');
  const original = require.cache[dbPath];
  const zones = [];
  require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: { query: async (sql, params) => {
    if (sql.startsWith('INSERT')) {
      if (zones.some(zone => zone.name === params[0])) throw Object.assign(new Error('Duplicate'), { code: 'ER_DUP_ENTRY' });
      zones.push({ id: 1, name: params[0], status: params[1] });
      return { insertId: 1 };
    }
    if (sql.startsWith('SELECT')) return zones;
    if (sql.startsWith('UPDATE')) {
      const zone = zones.find(zone => zone.id === params[2]);
      if (zone) { zone.name = params[0]; zone.status = params[1]; }
      return { affectedRows: zone ? 1 : 0 };
    }
    const index = zones.findIndex(zone => zone.id === params[0]);
    if (index >= 0) zones.splice(index, 1);
    return { affectedRows: index >= 0 ? 1 : 0 };
  } } };
  try {
    const controller = require('../src/controllers/coverage.controller');
    const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    await controller.save({ params: {}, body: { name: 'Katindo', status: 'coming_soon' } }, res);
    assert.equal(res.code, 201);
    await controller.save({ params: { id: '1' }, body: { name: 'Katindo', status: 'covered' } }, res);
    await controller.list({}, res);
    assert.deepEqual(res.body.data, [{ id: 1, name: 'Katindo', status: 'covered' }]);
    await assert.rejects(controller.save({ params: {}, body: { name: 'Katindo', status: 'covered' } }, res), { statusCode: 409 });
    await controller.remove({ params: { id: '1' } }, res);
    await controller.list({}, res);
    assert.deepEqual(res.body.data, []);
    await assert.rejects(controller.remove({ params: { id: '1' } }, res), { statusCode: 404 });
  } finally {
    delete require.cache[require.resolve('../src/controllers/coverage.controller')];
    if (original) require.cache[dbPath] = original;
    else delete require.cache[dbPath];
  }
});

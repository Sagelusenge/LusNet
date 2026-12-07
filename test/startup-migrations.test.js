const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { runStartupMigrations } = require('../src/services/startup-migrations.service');

test('applique uniquement la migration additive de couverture à chaque démarrage', async () => {
  const statements = [];
  const database = { query: async sql => { statements.push(sql); } };
  await runStartupMigrations(database);
  await runStartupMigrations(database);
  const migration = await fs.readFile(path.join(__dirname, '../database/020_coverage_zones.sql'), 'utf8');
  assert.deepEqual(statements, [migration, migration]);
  assert.match(migration, /^CREATE TABLE IF NOT EXISTS coverage_zones/);
  assert.doesNotMatch(migration, /\b(DROP|TRUNCATE|DELETE|INSERT|USE)\b/i);
});

test('propage un refus Aiven afin de ne pas démarrer avec une migration manquante', async () => {
  const error = Object.assign(new Error('Migration denied'), { code: 'ER_TABLEACCESS_DENIED_ERROR' });
  await assert.rejects(runStartupMigrations({ query: async () => { throw error; } }), error);
});

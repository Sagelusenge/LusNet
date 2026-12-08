const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { runStartupMigrations } = require('../src/services/startup-migrations.service');

test('applique uniquement les migrations additives des modules publics à chaque démarrage', async () => {
  const statements = [];
  const database = { query: async sql => { statements.push(sql); } };
  await runStartupMigrations(database);
  await runStartupMigrations(database);
  const migration = await fs.readFile(path.join(__dirname, '../database/020_coverage_zones.sql'), 'utf8');
  const partners = await fs.readFile(path.join(__dirname, '../database/021_partners.sql'), 'utf8');
  const publications = await fs.readFile(path.join(__dirname, '../database/022_publications.sql'), 'utf8');
  const analytics = await fs.readFile(path.join(__dirname, '../database/023_site_analytics.sql'), 'utf8');
  assert.deepEqual(statements, [migration, partners, publications, analytics, migration, partners, publications, analytics]);
  assert.match(analytics, /^CREATE TABLE IF NOT EXISTS site_analytics_events/);
  assert.doesNotMatch(analytics, /\b(DROP|TRUNCATE|DELETE|INSERT|USE)\b/i);
  assert.match(publications, /^CREATE TABLE IF NOT EXISTS publications/);
  assert.doesNotMatch(publications, /\b(DROP|TRUNCATE|DELETE|INSERT|USE)\b/i);
  assert.match(partners, /^CREATE TABLE IF NOT EXISTS partners/);
  assert.doesNotMatch(partners, /\b(DROP|TRUNCATE|DELETE|INSERT|USE)\b/i);
  assert.match(migration, /^CREATE TABLE IF NOT EXISTS coverage_zones/);
  assert.doesNotMatch(migration, /\b(DROP|TRUNCATE|DELETE|INSERT|USE)\b/i);
});

test('propage un refus Aiven afin de ne pas démarrer avec une migration manquante', async () => {
  const error = Object.assign(new Error('Migration denied'), { code: 'ER_TABLEACCESS_DENIED_ERROR' });
  await assert.rejects(runStartupMigrations({ query: async () => { throw error; } }), error);
});

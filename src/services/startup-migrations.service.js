const fs = require('node:fs/promises');
const path = require('node:path');

// Only additive, repeatable migrations belong here. Never replay the initial schema
// or seed data against an existing production database.
const migrations = ['020_coverage_zones.sql', '021_partners.sql', '022_publications.sql', '023_site_analytics.sql', '024_client_contract_signatures.sql', '025_correspondences.sql', '026_budget_material_category.sql'];

async function runStartupMigrations(database) {
  for (const filename of migrations) {
    const sql = await fs.readFile(path.join(__dirname, '../../database', filename), 'utf8');
    await database.query(sql);
    console.log(`Migration vérifiée : ${filename}`);
  }
}

module.exports = { runStartupMigrations };

const { pool } = require('../src/config/database');
const { runStartupMigrations } = require('../src/services/startup-migrations.service');

async function main() {
  try {
    await runStartupMigrations(pool);
    console.log('Migration des zones de couverture terminée.');
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Migration échouée :', error.message || error.code);
  process.exitCode = 1;
});

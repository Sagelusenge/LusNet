const app = require('./app');
const env = require('./config/env');
const { pool } = require('./config/database');
const { startReminderScheduler } = require('./services/scheduler.service');
const { runStartupMigrations } = require('./services/startup-migrations.service');

async function start() {
  await pool.query('SELECT 1');
  console.log('Connexion BD OK');
  await runStartupMigrations(pool);

  app.listen(env.port, () => {
    console.log(`LWASIVA_NET API demarree sur http://localhost:${env.port}`);
    startReminderScheduler();
  });
}

start().catch(async (error) => {
  console.error('Démarrage interrompu : connexion ou migration BD échouée.', error.message || error.code);
  await pool.end();
  process.exitCode = 1;
});

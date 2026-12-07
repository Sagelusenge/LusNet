const HttpError = require('./http-error');

function validateCoverageZone(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  if (!name || name.length > 120) throw new HttpError(400, 'Le nom de la zone doit contenir entre 1 et 120 caractères.');
  if (!['covered', 'coming_soon'].includes(body.status)) throw new HttpError(400, 'Choisissez Couverte ou Bientôt disponible.');
  return [name, body.status];
}

function validateZoneId(value) {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) throw new HttpError(400, 'Identifiant de zone invalide.');
  return Number(value);
}
module.exports = { validateCoverageZone, validateZoneId };

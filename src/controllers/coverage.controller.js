const { query } = require('../config/database');
const HttpError = require('../utils/http-error');
const { validateCoverageZone, validateZoneId } = require('../utils/coverage-input');

async function list(req, res) {
  res.json({ success: true, data: await query('SELECT id, name, status FROM coverage_zones ORDER BY name ASC') });
}
async function save(req, res) {
  const values = validateCoverageZone(req.body);
  const id = req.params.id === undefined ? null : validateZoneId(req.params.id);
  try {
    if (id !== null) {
      const result = await query('UPDATE coverage_zones SET name = ?, status = ? WHERE id = ?', [...values, id]);
      if (!result.affectedRows) throw new HttpError(404, 'Zone introuvable.');
      res.json({ success: true, data: { id } });
    } else {
      const result = await query('INSERT INTO coverage_zones (name, status) VALUES (?, ?)', values);
      res.status(201).json({ success: true, data: { id: result.insertId } });
    }
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Cette zone existe déjà.');
    throw error;
  }
}
async function remove(req, res) {
  const result = await query('DELETE FROM coverage_zones WHERE id = ?', [validateZoneId(req.params.id)]);
  if (!result.affectedRows) throw new HttpError(404, 'Zone introuvable.');
  res.json({ success: true, message: 'Zone supprimée.' });
}
module.exports = { list, save, remove };

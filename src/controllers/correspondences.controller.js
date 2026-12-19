const { query } = require('../config/database');
const HttpError = require('../utils/http-error');

async function list(req, res) {
  const rows = await query(`SELECT co.*, c.client_code, c.full_name AS client_name
    FROM correspondences co LEFT JOIN clients c ON c.id = co.client_id
    ORDER BY co.created_at DESC LIMIT 200`);
  res.json({ success: true, data: rows });
}

async function create(req, res) {
  const { clientId = null, recipientName, title, body } = req.body;
  if (!String(recipientName || '').trim() || !String(title || '').trim() || !String(body || '').trim()) {
    throw new HttpError(400, 'Le destinataire, l’objet et le contenu sont obligatoires.');
  }
  if (String(title).length > 180 || String(body).length > 12000) throw new HttpError(400, 'La lettre dépasse la longueur autorisée.');
  const result = await query(`INSERT INTO correspondences (client_id, recipient_name, title, body, created_by)
    VALUES (?, ?, ?, ?, ?)`, [clientId || null, String(recipientName).trim().slice(0, 180), String(title).trim(), String(body).trim(), req.user.id]);
  res.status(201).json({ success: true, data: { id: result.insertId } });
}

async function remove(req, res) {
  await query('DELETE FROM correspondences WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Correspondance supprimée.' });
}

module.exports = { list, create, remove };

const { query } = require('../config/database');
const HttpError = require('../utils/http-error');
const { validatePartner } = require('../utils/partner-input');
const { validateZoneId } = require('../utils/coverage-input');
async function list(req,res) {
  res.json({ success:true, data:await query('SELECT id, name, website_url, updated_at FROM partners ORDER BY name, id') });
}
async function logo(req,res) {
  const rows = await query('SELECT logo FROM partners WHERE id = ?', [validateZoneId(req.params.id)]);
  if (!rows.length) throw new HttpError(404,'Partenaire introuvable.');
  const [header, data] = rows[0].logo.split(',');
  res.set('Cache-Control','no-cache');
  res.set('Cross-Origin-Resource-Policy','cross-origin');
  res.type(header.slice(5, header.indexOf(';'))).send(Buffer.from(data,'base64'));
}
async function save(req,res) {
  const updating = req.params.id !== undefined;
  const values = validatePartner(req.body, updating);
  if (updating) {
    const result = await query('UPDATE partners SET name = ?, website_url = ?, logo = COALESCE(?, logo) WHERE id = ?', [...values,validateZoneId(req.params.id)]);
    if (!result.affectedRows) throw new HttpError(404,'Partenaire introuvable.');
    res.json({success:true});
  } else {
    const result = await query('INSERT INTO partners (name, website_url, logo) VALUES (?, ?, ?)',values);
    res.status(201).json({success:true,data:{id:result.insertId}});
  }
}
async function remove(req,res) {
  const result = await query('DELETE FROM partners WHERE id = ?', [validateZoneId(req.params.id)]);
  if (!result.affectedRows) throw new HttpError(404,'Partenaire introuvable.');
  res.json({success:true});
}
module.exports = {list,logo,save,remove};

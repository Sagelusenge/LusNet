const {query} = require('../config/database');
const HttpError = require('../utils/http-error');
const {validatePublication} = require('../utils/publication-input');
const {validateZoneId} = require('../utils/coverage-input');
const fields = 'id, title, category, body, published, photo IS NOT NULL AS has_photo, created_at, updated_at';
async function list(req,res) {
  res.json({success:true,data:await query(`SELECT ${fields} FROM publications WHERE published = TRUE ORDER BY updated_at DESC, id DESC LIMIT 50`)});
}
async function listAdmin(req,res) {
  res.json({success:true,data:await query(`SELECT ${fields} FROM publications ORDER BY updated_at DESC, id DESC`)});
}
async function photo(req,res) {
  const rows = await query(`SELECT photo FROM publications WHERE id = ?${req.user ? '' : ' AND published = TRUE'}`, [validateZoneId(req.params.id)]);
  if (!rows.length || !rows[0].photo) throw new HttpError(404,'Photo introuvable.');
  const [header,data] = rows[0].photo.split(',');
  res.set('Cache-Control','no-store');
  res.set('Cross-Origin-Resource-Policy','cross-origin');
  res.type(header.slice(5,header.indexOf(';'))).send(Buffer.from(data,'base64'));
}
async function save(req,res) {
  const values = validatePublication(req.body);
  if (req.params.id !== undefined) {
    const id = validateZoneId(req.params.id);
    const keepPhoto = req.body.photo === undefined;
    const result = await query(`UPDATE publications SET title = ?, category = ?, body = ?, published = ?${keepPhoto ? '' : ', photo = ?'} WHERE id = ?`, [...(keepPhoto ? values.slice(0,4) : values),id]);
    if (!result.affectedRows) throw new HttpError(404,'Publication introuvable.');
    res.json({success:true});
  } else {
    const result = await query('INSERT INTO publications (title, category, body, published, photo) VALUES (?, ?, ?, ?, ?)',values);
    res.status(201).json({success:true,data:{id:result.insertId}});
  }
}
async function remove(req,res) {
  const result = await query('DELETE FROM publications WHERE id = ?', [validateZoneId(req.params.id)]);
  if (!result.affectedRows) throw new HttpError(404,'Publication introuvable.');
  res.json({success:true});
}
module.exports = {list,listAdmin,photo,save,remove};

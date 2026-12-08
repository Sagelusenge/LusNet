const HttpError = require('./http-error');
const { validatePartner } = require('./partner-input');
function validatePublication(body = {}) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const content = typeof body.body === 'string' ? body.body.trim() : '';
  if (!title || title.length > 160 || !content || content.length > 12000) throw new HttpError(400,'Titre (160 caractères maximum) et texte (12 000 caractères maximum) requis.');
  if (!['news','advice'].includes(body.category) || typeof body.published !== 'boolean') throw new HttpError(400,'Catégorie ou statut invalide.');
  if (body.photo !== undefined && body.photo !== null) validatePartner({name:'Photo',logo:body.photo});
  return [title,body.category,content,body.published,body.photo ?? null];
}
module.exports = {validatePublication};

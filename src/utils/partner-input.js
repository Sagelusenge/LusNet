const HttpError = require('./http-error');
function validatePartner(body = {}, updating = false) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 120) throw new HttpError(400, 'Nom requis (120 caractères maximum).');
  const website = typeof body.websiteUrl === 'string' ? body.websiteUrl.trim() : '';
  if (website) {
    let url;
    try { url = new URL(website); } catch { throw new HttpError(400, 'Lien invalide : utilisez https:// suivi du site.'); }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || website.length > 2048) throw new HttpError(400, 'Lien HTTP ou HTTPS valide requis.');
  }
  const logo = body.logo;
  if (updating && logo === undefined) return [name, website || null, null];
  const match = typeof logo === 'string' && logo.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) throw new HttpError(400, 'Logo PNG, JPEG ou WebP requis.');
  const bytes = Buffer.from(match[2], 'base64');
  const valid = match[1] === 'png' ? bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')) : match[1] === 'jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 : bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP';
  if (!valid || bytes.length > 300 * 1024) throw new HttpError(400, 'Logo invalide ou supérieur à 300 Ko.');
  return [name, website || null, logo];
}
module.exports = { validatePartner };

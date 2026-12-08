const HttpError = require('./http-error');
const targets = ['whatsapp','phone','email','quote','offers','coverage','partner','article','login','register'];
function validateEvent(body = {}) {
  if (typeof body.eventId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.eventId) || !['home','login','register'].includes(body.page)) throw new HttpError(400,'Événement invalide');
  if (body.type !== 'page_view' && body.type !== 'click') throw new HttpError(400,'Type invalide');
  const target = body.type === 'page_view' ? '' : body.target;
  if (body.type === 'click' && !targets.includes(target)) throw new HttpError(400,'Action invalide');
  return [body.eventId,body.type,body.page,target];
}
module.exports = {validateEvent};

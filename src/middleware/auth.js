const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/database');
const HttpError = require('../utils/http-error');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new HttpError(401, 'Authentification requise'));
  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret, { algorithms: ['HS256'] });
    if (!payload || !Number.isSafeInteger(Number(payload.id)) || Number(payload.id) <= 0) throw new Error('Invalid subject');
  } catch {
    return next(new HttpError(401, 'Token invalide ou expire'));
  }
  // Read the current account on every request: deactivation, deletion, role or
  // client reassignment take effect without changing any existing records.
  query('SELECT id, full_name, role, client_id, is_active FROM users WHERE id = ? LIMIT 1', [payload.id])
    .then(rows => {
      const user = rows[0];
      if (!user || !Number(user.is_active)) return next(new HttpError(401, 'Session invalide. Reconnectez-vous.'));
      req.user = { id:user.id, fullName:user.full_name, role:user.role, clientId:user.client_id || null };
      next();
    }).catch(next);
}

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) throw new HttpError(403, 'Acces refuse');
    next();
  };
}

module.exports = { authenticate, allowRoles };

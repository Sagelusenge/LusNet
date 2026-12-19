const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const HttpError = require('../utils/http-error');

const allowedOrigins = new Set([
  'https://lwasivanet.com', 'https://www.lwasivanet.com',
  'https://lwasivanet.onrender.com', 'https://lwasiva-net-web.onrender.com',
  'https://lwasiva-net.onrender.com', 'https://lwasiva-net-api.onrender.com',
  ...(env.nodeEnv !== 'production' ? ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'] : []),
  ...(process.env.CORS_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean)
]);
const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    callback(new HttpError(403, 'Origine non autorisée'));
  },
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600
};
function makeLimiter(limit, message, skipSuccessfulRequests = false) {
  return rateLimit({ windowMs: 15 * 60 * 1000, limit, standardHeaders: 'draft-8', legacyHeaders:false,
    skipSuccessfulRequests, message:{success:false,message} });
}
const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { success: false, message: 'Trop de tentatives de connexion. Réessayez dans une minute.' }
});
const publicWriteLimiter = makeLimiter(30, 'Trop de demandes. Réessayez dans 15 minutes.');
function noStore(req,res,next) {
  res.set('Cache-Control','no-store');
  res.set('Pragma','no-cache');
  next();
}
module.exports = { corsOptions, loginLimiter, publicWriteLimiter, noStore };

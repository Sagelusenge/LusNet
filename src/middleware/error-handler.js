function notFound(req, res, next) {
  const error = new Error(`Route introuvable: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

function errorHandler(error, req, res, next) {
  const statusCode = Number(error.statusCode || error.status) >= 400 && Number(error.statusCode || error.status) < 600 ? Number(error.statusCode || error.status) : 500;
  if (statusCode >= 500) console.error('Erreur API:', error.code || error.name || 'InternalError');

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Erreur interne du serveur' : statusCode === 413 ? 'Fichier ou requête trop volumineux' : error.message || 'Requête invalide'
  });
}

module.exports = {
  notFound,
  errorHandler
};

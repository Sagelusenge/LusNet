const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');

const routes = require('./routes');
const { corsOptions, loginLimiter, publicWriteLimiter, noStore } = require('./middleware/security');
const { notFound, errorHandler } = require('./middleware/error-handler');

const app = express();

const proxyHops = Number(process.env.TRUST_PROXY_HOPS || (process.env.RENDER === 'true' ? 1 : 0));
if (!Number.isInteger(proxyHops) || proxyHops < 0 || proxyHops > 5) throw new Error('TRUST_PROXY_HOPS invalide');
app.set('trust proxy', proxyHops);
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.use('/api', noStore);
app.use('/api/auth/login', loginLimiter);
app.use(['/api/auth/register', '/api/account-requests', '/api/public/contact', '/api/public/feedback', '/api/quotes/public'], (req,res,next) => req.method === 'POST' ? publicWriteLimiter(req,res,next) : next());
app.use('/api', routes);
app.use('/api', notFound);

const frontendDist = path.join(__dirname, '..', 'dist', 'frontend');
const frontendIndex = path.join(frontendDist, 'index.html');

if (fs.existsSync(frontendIndex)) {
  app.use(express.static(frontendDist));
  app.get('*', (_req, res) => {
    res.sendFile(frontendIndex);
  });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;

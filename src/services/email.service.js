const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter;

function getTransporter() {
  if (!env.email.enabled) return null;
  if (!env.email.host) throw new Error('SMTP_HOST doit correspondre au serveur fourni par votre hébergeur mail.');
  if (!env.email.user || !env.email.password) throw new Error('SMTP_USER et SMTP_PASS sont requis pour envoyer les e-mails.');
  if (env.email.port === 587 && env.email.secure) throw new Error('Pour SMTP_PORT=587, utilisez SMTP_SECURE=false (STARTTLS).');
  if (env.email.port === 465 && !env.email.secure) throw new Error('Pour SMTP_PORT=465, utilisez SMTP_SECURE=true.');
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.secure,
      requireTLS: !env.email.secure,
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 30000,
      disableFileAccess: true,
      disableUrlAccess: true,
      auth: { user: env.email.user, pass: env.email.password }
    });
  }
  return transporter;
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

async function sendEmail({ to, subject, text, html }) {
  const client = getTransporter();
  if (!client || !to) return { sent: false, reason: 'not_configured' };

  let info;
  try {
    info = await client.sendMail({
    from: env.email.from,
    to,
    replyTo: env.email.replyTo,
    subject,
    text,
    html
  });
  } catch (error) {
    const code = String(error.code || 'SMTP_ERROR').replace(/[^A-Z0-9_]/g, '').slice(0,40);
    // Do not log provider responses: they may contain addresses or credentials.
    console.error(`[EMAIL] Envoi refusé (${code}${Number.isInteger(error.responseCode) ? ` / ${error.responseCode}` : ''}). Vérifier les paramètres SMTP et les restrictions réseau de l’hébergeur.`);
    throw new Error(`Échec d’envoi e-mail (${code}). Consultez les logs du backend.`);
  }
  return { sent: true, messageId: info.messageId };
}

module.exports = { sendEmail, escapeHtml };

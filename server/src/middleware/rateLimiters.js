const rateLimit = require('express-rate-limit');
const { verifyToken, ACCESS_COOKIE } = require('../utils/tokens');

// When the frontend is hosted elsewhere and proxies to this API, many people
// share the proxy's IP. Limits are therefore keyed per user / per account, so
// one person can't use up everyone else's allowance.
function userOrIpKey(req) {
  const token = req.cookies?.[ACCESS_COOKIE];
  if (token) {
    try {
      return `user:${verifyToken(token).userId}`;
    } catch (error) {
      // invalid or expired - fall back to the IP
    }
  }
  return `ip:${req.ip}`;
}

function accountKey(req) {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : '';
  return `${req.ip}|${email}`;
}

const limited = (message) => ({ success: false, error: { code: 'RATE_LIMITED', message } });

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  message: limited('Too many requests. Try again later.')
});

const createLoginLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: accountKey,
    message: limited('Too many login attempts. Try again later.')
  });

module.exports = { apiLimiter, createLoginLimiter };

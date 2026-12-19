const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { createLoginLimiter } = require('../middleware/rateLimiters');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

const router = express.Router();

const loginLimiter = createLoginLimiter();

const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many signup attempts. Try again later.' } }
});

router.post('/register', requireAuth, requireRole(ROLES.SUPER_ADMIN), authController.register);
router.post('/signup', signupLimiter, authController.signup);
router.post('/login', loginLimiter, authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);
router.put('/change-password', requireAuth, authController.changePassword);
router.post('/reset-password', requireAuth, requireRole(ROLES.SUPER_ADMIN), authController.resetPassword);

module.exports = router;

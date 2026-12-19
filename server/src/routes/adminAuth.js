const express = require('express');
const adminAuthController = require('../controllers/adminAuthController');
const { createLoginLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

const loginLimiter = createLoginLimiter();

// Admin session uses the shared /auth/refresh, /auth/logout, /auth/me endpoints
// once logged in (they're role-agnostic) - only login is a separate route.
router.post('/login', loginLimiter, adminAuthController.adminLogin);

module.exports = router;

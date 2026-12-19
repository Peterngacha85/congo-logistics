const ApiError = require('./ApiError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function validateEmail(email) {
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email)) {
    throw ApiError.badRequest('INVALID_EMAIL', 'Invalid email format');
  }
}

function validatePassword(password, email) {
  if (typeof password !== 'string' || !PASSWORD_REGEX.test(password)) {
    throw ApiError.badRequest(
      'WEAK_PASSWORD',
      'Password must be at least 8 characters and include uppercase, lowercase, and a number'
    );
  }
  if (email && password.toLowerCase().includes(email.toLowerCase().split('@')[0])) {
    throw ApiError.badRequest('WEAK_PASSWORD', 'Password cannot contain your email address');
  }
}

// For optional contact emails: blank is allowed and clears the value.
function validateOptionalEmail(email) {
  if (email) validateEmail(typeof email === 'string' ? email.trim() : email);
}

module.exports = { validateEmail, validateOptionalEmail, validatePassword };

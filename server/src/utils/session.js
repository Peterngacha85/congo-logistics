const User = require('../models/User');
const ApiError = require('./ApiError');
const { verifyToken } = require('./tokens');
const { USER_STATUS } = require('../config/constants');

// Resolves an access token to the user as they are now, not as they were when
// the token was issued: a password change, branch change or deactivation must
// apply at once rather than when the token expires.
async function getSessionUser(token) {
  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (error) {
    throw error.name === 'TokenExpiredError'
      ? ApiError.unauthorized('TOKEN_EXPIRED', 'Session expired. Please log in again')
      : ApiError.unauthorized('INVALID_TOKEN', 'Invalid session token');
  }
  if (decoded.type === 'refresh') throw ApiError.unauthorized('INVALID_TOKEN', 'Invalid session token');

  const user = await User.findById(decoded.userId)
    .select('email firstName lastName role branchId status isDeleted tokenVersion')
    .lean();
  if (
    !user ||
    user.isDeleted ||
    user.status !== USER_STATUS.ACTIVE ||
    (decoded.tokenVersion || 0) !== (user.tokenVersion || 0)
  ) {
    throw ApiError.unauthorized('SESSION_REVOKED', 'Session expired. Please log in again');
  }

  return {
    userId: user._id.toString(),
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    branchId: user.branchId ? user.branchId.toString() : null
  };
}

module.exports = { getSessionUser };

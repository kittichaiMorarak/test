const jwt = require('jsonwebtoken');

// Use shared JWT_SECRET from environment
const secret = process.env.JWT_SECRET || 'dev-shared-secret';

/**
 * Verify JWT token
 * Returns decoded payload { sub, email, username, role }
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, secret);
  } catch (err) {
    throw new Error('Invalid token: ' + err.message);
  }
}

module.exports = { verifyToken, secret };

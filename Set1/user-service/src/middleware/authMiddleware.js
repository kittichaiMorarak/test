const { verifyToken } = require('./jwtUtils');

/**
 * Middleware to verify JWT token from Authorization header
 * Attaches decoded payload to req.user
 */
module.exports = function authMiddleware(req, res, next) {
  // Get Authorization header
  const authHeader = req.headers['authorization'];

  // Extract token from "Bearer <token>"
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  try {
    // Verify and decode token
    const user = verifyToken(token);

    // Attach decoded payload to request
    // JWT payload: { sub, email, username, role }
    req.user = user;

    next();
  } catch (err) {
    return res.status(401).json({
      error: 'Unauthorized: ' + err.message
    });
  }
};

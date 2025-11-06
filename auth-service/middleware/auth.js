const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

/**
 * Authentication middleware to verify JWT tokens
 * Adds user information to req.user if token is valid
 */
const authMiddleware = (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.header('Authorization');
    
    if (!authHeader) {
      return res.status(401).json({ 
        error: 'Access denied. No token provided.',
        code: 'NO_TOKEN'
      });
    }

    // Check if token starts with 'Bearer '
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        error: 'Access denied. Invalid token format. Use "Bearer <token>"',
        code: 'INVALID_TOKEN_FORMAT'
      });
    }

    // Extract token (remove 'Bearer ' prefix)
    const token = authHeader.substring(7);

    if (!token) {
      return res.status(401).json({ 
        error: 'Access denied. No token provided.',
        code: 'NO_TOKEN'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Add user info to request object
    req.user = {
      userId: decoded.userId,
      email: decoded.email
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        error: 'Access denied. Invalid token.',
        code: 'INVALID_TOKEN'
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Access denied. Token expired.',
        code: 'TOKEN_EXPIRED'
      });
    }

    // Generic error for other JWT-related issues
    res.status(401).json({ 
      error: 'Access denied. Token verification failed.',
      code: 'TOKEN_VERIFICATION_FAILED'
    });
  }
};

/**
 * Optional authentication middleware
 * Adds user information to req.user if token is valid, but doesn't block the request if no token
 */
const optionalAuthMiddleware = (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No token provided, continue without user info
      req.user = null;
      return next();
    }

    const token = authHeader.substring(7);
    
    if (!token) {
      req.user = null;
      return next();
    }

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Add user info to request object
    req.user = {
      userId: decoded.userId,
      email: decoded.email
    };

    next();
  } catch (error) {
    // If token is invalid, continue without user info
    req.user = null;
    next();
  }
};

/**
 * Admin authentication middleware
 * Requires valid token and admin role (if you implement roles)
 */
const adminAuthMiddleware = (req, res, next) => {
  // First check if user is authenticated
  authMiddleware(req, res, (err) => {
    if (err) return;

    // In a real application, you would check user roles from database
    // For now, we'll just ensure the user is authenticated
    // You can extend this to check for admin role in the database
    
    // Example: Check if user has admin role (implement this based on your user schema)
    // const isAdmin = await checkUserRole(req.user.userId, 'admin');
    // if (!isAdmin) {
    //   return res.status(403).json({ 
    //     error: 'Access denied. Admin privileges required.',
    //     code: 'INSUFFICIENT_PRIVILEGES'
    //   });
    // }

    next();
  });
};

module.exports = {
  authMiddleware,
  optionalAuthMiddleware,
  adminAuthMiddleware
};
const jwt = require('jsonwebtoken');
const { asyncHandler } = require('./errorHandler');
const Merchant = require('../models/Merchant');
const config = require('../config/environment');

// Protect routes - require authentication
const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Check for token in headers
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Check for token in cookies (if using cookies)
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route'
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, config.JWT_SECRET);

    // Get merchant from token
    const merchant = await Merchant.findById(decoded.id).select('-password');

    if (!merchant) {
      return res.status(401).json({
        success: false,
        message: 'No merchant found with this token'
      });
    }

    if (!merchant.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Merchant account is deactivated'
      });
    }

    req.merchant = merchant;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route'
    });
  }
});

// Grant access to specific roles (for future role-based access)
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.merchant.role)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.merchant.role} is not authorized to access this route`
      });
    }
    next();
  };
};

// Check if merchant owns the resource or is admin
const merchantAccess = asyncHandler(async (req, res, next) => {
  const resourceMerchantId = req.params.merchantId || req.body.merchantId;

  if (!resourceMerchantId) {
    return next();
  }

  // Check if the authenticated merchant owns the resource
  if (req.merchant._id.toString() !== resourceMerchantId.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this resource'
    });
  }

  next();
});

// Optional authentication - for routes that work with or without auth
const optionalAuth = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, config.JWT_SECRET);
      const merchant = await Merchant.findById(decoded.id).select('-password');

      if (merchant && merchant.isActive) {
        req.merchant = merchant;
      }
    } catch (err) {
      // Silently fail for optional auth
    }
  }

  next();
});

module.exports = {
  protect,
  authorize,
  merchantAccess,
  optionalAuth,
};

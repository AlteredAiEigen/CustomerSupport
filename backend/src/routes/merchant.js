const express = require('express');
const { body, validationResult } = require('express-validator');

const Merchant = require('../models/Merchant');
const Transaction = require('../models/Transaction');
const POSDevice = require('../models/POSDevice');
const { asyncHandler } = require('../middleware/errorHandler');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// @desc    Get merchant profile
// @route   GET /api/merchants/profile
// @access  Private
router.get('/profile', asyncHandler(async (req, res) => {
  const merchant = await Merchant.findById(req.merchant._id);

  res.json({
    success: true,
    data: {
      merchant: {
        id: merchant._id,
        name: merchant.name,
        email: merchant.email,
        phone: merchant.phone,
        businessName: merchant.businessName,
        businessAddress: merchant.businessAddress,
        paxTerminals: merchant.paxTerminals,
        isActive: merchant.isActive,
        isVerified: merchant.isVerified,
        createdAt: merchant.createdAt,
        updatedAt: merchant.updatedAt,
      },
    },
  });
}));

// @desc    Update merchant profile
// @route   PUT /api/merchants/profile
// @access  Private
router.put('/profile', [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('phone').optional().trim().isLength({ min: 9, max: 15 }).withMessage('Please provide a valid phone number'),
  body('businessName').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Business name must be between 2 and 100 characters'),
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    });
  }

  const fieldsToUpdate = {
    name: req.body.name,
    phone: req.body.phone,
    businessName: req.body.businessName,
    businessAddress: req.body.businessAddress,
  };

  // Remove undefined fields
  Object.keys(fieldsToUpdate).forEach(key => {
    if (fieldsToUpdate[key] === undefined) {
      delete fieldsToUpdate[key];
    }
  });

  const merchant = await Merchant.findByIdAndUpdate(req.merchant._id, fieldsToUpdate, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    message: 'Merchant profile updated successfully',
    data: {
      merchant: {
        id: merchant._id,
        name: merchant.name,
        email: merchant.email,
        phone: merchant.phone,
        businessName: merchant.businessName,
        businessAddress: merchant.businessAddress,
      },
    },
  });
}));

// @desc    Add PAX terminal to merchant
// @route   POST /api/merchants/pax-terminals
// @access  Private
router.post('/pax-terminals', [
  body('terminalId').notEmpty().withMessage('Terminal ID is required'),
  body('ipAddress').isIP().withMessage('Valid IP address is required'),
  body('port').optional().isInt({ min: 1, max: 65535 }).withMessage('Port must be between 1 and 65535'),
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    });
  }

  const { terminalId, ipAddress, port = 10009 } = req.body;

  // Check if terminal already exists for this merchant
  const merchant = await Merchant.findById(req.merchant._id);
  const existingTerminal = merchant.paxTerminals.find(t => t.terminalId === terminalId);

  if (existingTerminal) {
    return res.status(400).json({
      success: false,
      message: 'Terminal with this ID already exists for this merchant',
    });
  }

  // Add new terminal
  merchant.paxTerminals.push({
    terminalId,
    ipAddress,
    port,
    isActive: true,
  });

  await merchant.save();

  const newTerminal = merchant.paxTerminals[merchant.paxTerminals.length - 1];

  res.status(201).json({
    success: true,
    message: 'PAX terminal added successfully',
    data: {
      terminal: newTerminal,
    },
  });
}));

// @desc    Get merchant's PAX terminals
// @route   GET /api/merchants/pax-terminals
// @access  Private
router.get('/pax-terminals', asyncHandler(async (req, res) => {
  const merchant = await Merchant.findById(req.merchant._id);

  res.json({
    success: true,
    data: {
      terminals: merchant.paxTerminals,
      count: merchant.paxTerminals.length,
    },
  });
}));

// @desc    Update PAX terminal
// @route   PUT /api/merchants/pax-terminals/:terminalId
// @access  Private
router.put('/pax-terminals/:terminalId', [
  body('ipAddress').optional().isIP().withMessage('Valid IP address is required'),
  body('port').optional().isInt({ min: 1, max: 65535 }).withMessage('Port must be between 1 and 65535'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    });
  }

  const { terminalId } = req.params;
  const updates = req.body;

  // Find and update terminal
  const merchant = await Merchant.findById(req.merchant._id);
  const terminalIndex = merchant.paxTerminals.findIndex(t => t.terminalId === terminalId);

  if (terminalIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'PAX terminal not found',
    });
  }

  // Update terminal configuration
  Object.keys(updates).forEach(key => {
    if (updates[key] !== undefined) {
      merchant.paxTerminals[terminalIndex][key] = updates[key];
    }
  });

  await merchant.save();

  res.json({
    success: true,
    message: 'PAX terminal updated successfully',
    data: {
      terminal: merchant.paxTerminals[terminalIndex],
    },
  });
}));

// @desc    Delete PAX terminal
// @route   DELETE /api/merchants/pax-terminals/:terminalId
// @access  Private
router.delete('/pax-terminals/:terminalId', asyncHandler(async (req, res) => {
  const { terminalId } = req.params;

  // Find and remove terminal
  const merchant = await Merchant.findById(req.merchant._id);
  const terminalIndex = merchant.paxTerminals.findIndex(t => t.terminalId === terminalId);

  if (terminalIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'PAX terminal not found',
    });
  }

  merchant.paxTerminals.splice(terminalIndex, 1);
  await merchant.save();

  res.json({
    success: true,
    message: 'PAX terminal removed successfully',
  });
}));

// @desc    Update OrangePay credentials
// @route   PUT /api/merchants/orangepay-credentials
// @access  Private
router.put('/orangepay-credentials', [
  body('clientId').optional().notEmpty().withMessage('Client ID cannot be empty'),
  body('clientSecret').optional().notEmpty().withMessage('Client Secret cannot be empty'),
  body('apiKey').optional(),
  body('merchantId').optional().notEmpty().withMessage('Merchant ID cannot be empty'),
  body('environment').optional().isIn(['sandbox', 'production']).withMessage('Invalid environment'),
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    });
  }

  const updates = {};

  // Only update provided fields
  if (req.body.clientId) updates['orangePayCredentials.clientId'] = req.body.clientId;
  if (req.body.clientSecret) updates['orangePayCredentials.clientSecret'] = req.body.clientSecret;
  if (req.body.apiKey !== undefined) updates['orangePayCredentials.apiKey'] = req.body.apiKey;
  if (req.body.merchantId) updates['orangePayCredentials.merchantId'] = req.body.merchantId;
  if (req.body.environment) updates['orangePayCredentials.environment'] = req.body.environment;

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No valid fields provided for update',
    });
  }

  const merchant = await Merchant.findByIdAndUpdate(req.merchant._id, updates, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    message: 'OrangePay credentials updated successfully',
    data: {
      merchant: {
        id: merchant._id,
        orangePayCredentials: {
          clientId: merchant.orangePayCredentials.clientId ? '***' + merchant.orangePayCredentials.clientId.slice(-4) : null,
          merchantId: merchant.orangePayCredentials.merchantId,
          environment: merchant.orangePayCredentials.environment,
          hasApiKey: !!merchant.orangePayCredentials.apiKey,
        },
      },
    },
  });
}));

// @desc    Get merchant dashboard statistics
// @route   GET /api/merchants/dashboard
// @access  Private
router.get('/dashboard', asyncHandler(async (req, res) => {
  const merchantId = req.merchant._id;

  // Get transaction statistics
  const transactionStats = await Transaction.aggregate([
    { $match: { merchantId } },
    {
      $group: {
        _id: null,
        totalTransactions: { $sum: 1 },
        totalAmount: { $sum: '$amount' },
        completedTransactions: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        completedAmount: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$amount', 0] }
        },
        failedTransactions: {
          $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
        },
        pendingTransactions: {
          $sum: { $cond: [{ $in: ['$status', ['initiated', 'pax_processing', 'gateway_processing']] }, 1, 0] }
        },
      }
    }
  ]);

  // Get POS device statistics
  const deviceStats = await POSDevice.aggregate([
    { $match: { merchantId, isActive: true } },
    {
      $group: {
        _id: null,
        totalDevices: { $sum: 1 },
        onlineDevices: {
          $sum: { $cond: [{ $eq: ['$isOnline', true] }, 1, 0] }
        },
        totalTransactions: { $sum: '$totalTransactions' },
      }
    }
  ]);

  // Get recent transactions
  const recentTransactions = await Transaction.find({ merchantId })
    .sort({ createdAt: -1 })
    .limit(5)
    .select('transactionId amount status createdAt paymentMethod');

  // Get merchant info
  const merchant = await Merchant.findById(merchantId)
    .select('businessName paxTerminals isVerified createdAt');

  const stats = transactionStats[0] || {
    totalTransactions: 0,
    totalAmount: 0,
    completedTransactions: 0,
    completedAmount: 0,
    failedTransactions: 0,
    pendingTransactions: 0,
  };

  const deviceInfo = deviceStats[0] || {
    totalDevices: 0,
    onlineDevices: 0,
    totalTransactions: 0,
  };

  res.json({
    success: true,
    data: {
      statistics: stats,
      devices: deviceInfo,
      merchant: {
        businessName: merchant.businessName,
        totalTerminals: merchant.paxTerminals.length,
        activeTerminals: merchant.paxTerminals.filter(t => t.isActive).length,
        isVerified: merchant.isVerified,
        memberSince: merchant.createdAt,
      },
      recentTransactions,
    },
  });
}));

module.exports = router;

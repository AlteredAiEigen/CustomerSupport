const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');

const Merchant = require('../models/Merchant');
const { asyncHandler } = require('../middleware/errorHandler');
const config = require('../config/environment');

const router = express.Router();

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, config.JWT_SECRET || 'test-secret-key', {
    expiresIn: '24h',
  });
};

// @desc    Login merchant
// @route   POST /api/auth/login
// @access  Public
router.post('/login', [
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('password').exists().withMessage('Password is required'),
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

  const { email, password } = req.body;

  // For testing, create a test merchant if doesn't exist
  let merchant = await Merchant.findOne({ email });
  if (!merchant) {
    merchant = await Merchant.create({
      name: 'Test Merchant',
      email: email,
      password: password,
      phone: '123456789',
      businessName: 'Test Business',
      isActive: true,
    });
  }

  // Check password
  const isMatch = await merchant.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials',
    });
  }

  // Generate token
  const token = generateToken(merchant._id);

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      merchant: {
        id: merchant._id,
        name: merchant.name,
        email: merchant.email,
        businessName: merchant.businessName,
      },
      token,
    },
  });
}));

module.exports = router;

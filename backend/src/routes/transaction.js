const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const winston = require('winston');

const Transaction = require('../models/Transaction');
const { asyncHandler } = require('../middleware/errorHandler');
const { protect } = require('../middleware/auth');
const orangePayService = require('../services/orangepay');
const paxService = require('../services/pax');

// Logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.simple()
  ),
  transports: [
    new winston.transports.Console(),
  ],
});

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// @desc    Initiate payment transaction
// @route   POST /api/transactions/initiate
// @access  Private
router.post('/initiate', [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('currency').optional().isIn(['XOF', 'EUR', 'USD']).withMessage('Invalid currency'),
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

  const {
    amount,
    currency = 'XOF',
  } = req.body;

  // Generate unique transaction ID
  const transactionId = `TXN-${uuidv4().substring(0, 8).toUpperCase()}`;

  logger.info('🎯 Creating new transaction', {
    transactionId,
    merchantId: req.merchant._id,
    amount,
    currency,
    merchantEmail: req.merchant.email,
    userAgent: req.get('User-Agent'),
    ipAddress: req.ip || req.connection.remoteAddress
  });

  // Create transaction record
  const transaction = await Transaction.create({
    merchantId: req.merchant._id,
    transactionId,
    amount,
    currency,
    paymentMethod: 'card',
    paxTerminalId: 'PAX001', // Default terminal for testing
    status: 'initiated',
  });

  logger.info('✅ Transaction created successfully', {
    transactionId,
    databaseId: transaction._id,
    merchantId: transaction.merchantId,
    amount: transaction.amount,
    status: transaction.status
  });

  // Emit real-time update
  if (global.io) {
    global.io.to(`merchant-${req.merchant._id}`).emit('transaction-initiated', {
      transactionId: transaction.transactionId,
      amount: transaction.amount,
      status: transaction.status,
    });
  }

  res.status(201).json({
    success: true,
    message: 'Transaction initiated successfully',
    data: {
      transaction: {
        id: transaction._id,
        transactionId: transaction.transactionId,
        amount: transaction.amount,
        currency: transaction.currency,
        status: transaction.status,
        createdAt: transaction.createdAt,
      },
    },
  });
}));

// @desc    Process payment via PAX terminal
// @route   POST /api/transactions/:id/process-pax
// @access  Private
router.post('/:id/process-pax', asyncHandler(async (req, res) => {
  const transaction = await Transaction.findById(req.params.id);

  if (!transaction) {
    return res.status(404).json({
      success: false,
      message: 'Transaction not found',
    });
  }

  if (transaction.status !== 'initiated') {
    return res.status(400).json({
      success: false,
      message: 'Transaction is not in a processable state',
    });
  }

  try {
    logger.info('🔄 Starting PAX terminal processing', {
      transactionId: transaction.transactionId,
      terminalId: transaction.paxTerminalId,
      amount: transaction.amount,
      previousStatus: transaction.status
    });

    // Update transaction status
    transaction.status = 'pax_processing';
    await transaction.save();

    logger.info('📡 Connecting to PAX terminal', {
      transactionId: transaction.transactionId,
      terminalId: transaction.paxTerminalId,
      amount: transaction.amount
    });

    // Process payment via PAX terminal (simplified)
    const paxResult = await paxService.processPayment({
      transactionId: transaction.transactionId,
      amount: transaction.amount,
      currency: transaction.currency,
      terminalId: transaction.paxTerminalId,
    });

    logger.info('💳 PAX terminal processing completed', {
      transactionId: transaction.transactionId,
      paxTransactionRef: paxResult.transactionRef,
      paxResult: paxResult
    });

    // Update transaction with PAX result
    transaction.paxTransactionRef = paxResult.transactionRef;
    transaction.status = 'pax_completed';
    transaction.paxCompletedAt = new Date();
    await transaction.save();

    logger.info('✅ PAX processing completed successfully', {
      transactionId: transaction.transactionId,
      paxTransactionRef: transaction.paxTransactionRef,
      status: transaction.status
    });

    // Emit real-time update
    if (global.io) {
      global.io.to(`merchant-${transaction.merchantId}`).emit('pax-completed', {
        transactionId: transaction.transactionId,
        paxTransactionRef: transaction.paxTransactionRef,
        status: transaction.status,
      });
    }

    res.json({
      success: true,
      message: 'PAX payment processed successfully',
      data: {
        transaction: {
          id: transaction._id,
          transactionId: transaction.transactionId,
          status: transaction.status,
          paxTransactionRef: transaction.paxTransactionRef,
        },
      },
    });
  } catch (error) {
    logger.error('❌ PAX processing failed', {
      transactionId: transaction.transactionId,
      terminalId: transaction.paxTerminalId,
      error: error.message,
      stack: error.stack,
      errorType: error.constructor.name
    });

    // Update transaction with error
    transaction.status = 'failed';
    transaction.errorMessage = `PAX Terminal Error: ${error.message}`;
    await transaction.save();

    // Emit real-time update
    if (global.io) {
      global.io.to(`merchant-${transaction.merchantId}`).emit('transaction-failed', {
        transactionId: transaction.transactionId,
        error: `PAX Terminal: ${error.message}`,
        status: transaction.status,
        step: 'pax_processing'
      });
    }

    res.status(500).json({
      success: false,
      message: 'PAX payment processing failed',
      error: error.message,
      details: {
        transactionId: transaction.transactionId,
        terminalId: transaction.paxTerminalId,
        timestamp: new Date().toISOString()
      }
    });
  }
}));

// @desc    Process payment via OrangePay
// @route   POST /api/transactions/:id/process-gateway
// @access  Private
router.post('/:id/process-gateway', asyncHandler(async (req, res) => {
  const transaction = await Transaction.findById(req.params.id);

  if (!transaction) {
    return res.status(404).json({
      success: false,
      message: 'Transaction not found',
    });
  }

  if (transaction.status !== 'pax_completed') {
    return res.status(400).json({
      success: false,
      message: 'Transaction must be completed on PAX before gateway processing',
    });
  }

  try {
    logger.info('🏦 Starting OrangePay gateway processing', {
      transactionId: transaction.transactionId,
      amount: transaction.amount,
      currency: transaction.currency,
      paymentMethod: transaction.paymentMethod,
      paxTransactionRef: transaction.paxTransactionRef,
      previousStatus: transaction.status
    });

    // Update transaction status
    transaction.status = 'gateway_processing';
    await transaction.save();

    logger.info('📤 Sending payment request to OrangePay', {
      transactionId: transaction.transactionId,
      amount: transaction.amount,
      currency: transaction.currency,
      paymentMethod: transaction.paymentMethod
    });

    // Process payment via OrangePay (simplified)
    const gatewayResult = await orangePayService.processPayment({
      transactionId: transaction.transactionId,
      amount: transaction.amount,
      currency: transaction.currency,
      paymentMethod: transaction.paymentMethod,
    });

    logger.info('💰 OrangePay processing completed', {
      transactionId: transaction.transactionId,
      orangePayTransactionId: gatewayResult.transactionId,
      gatewayStatus: gatewayResult.status,
      gatewayResult: gatewayResult
    });

    // Update transaction with gateway result
    transaction.orangePayTransactionId = gatewayResult.transactionId;
    transaction.status = gatewayResult.status === 'completed' ? 'completed' : 'failed';
    transaction.gatewayCompletedAt = new Date();
    transaction.completedAt = new Date();
    await transaction.save();

    logger.info('✅ Gateway processing completed successfully', {
      transactionId: transaction.transactionId,
      orangePayTransactionId: transaction.orangePayTransactionId,
      finalStatus: transaction.status,
      processingTime: `${new Date() - new Date(transaction.createdAt)}ms`
    });

    // Emit real-time update
    if (global.io) {
      global.io.to(`merchant-${transaction.merchantId}`).emit('gateway-completed', {
        transactionId: transaction.transactionId,
        orangePayTransactionId: transaction.orangePayTransactionId,
        status: transaction.status,
      });
    }

    res.json({
      success: true,
      message: 'Gateway payment processed successfully',
      data: {
        transaction: {
          id: transaction._id,
          transactionId: transaction.transactionId,
          status: transaction.status,
          orangePayTransactionId: transaction.orangePayTransactionId,
        },
        receipt: gatewayResult.receipt,
      },
    });
  } catch (error) {
    logger.error('❌ OrangePay gateway processing failed', {
      transactionId: transaction.transactionId,
      amount: transaction.amount,
      currency: transaction.currency,
      error: error.message,
      stack: error.stack,
      errorType: error.constructor.name,
      httpStatus: error.response?.status,
      responseData: error.response?.data
    });

    // Update transaction with error
    transaction.status = 'failed';
    transaction.errorMessage = `OrangePay Gateway Error: ${error.message}`;
    await transaction.save();

    // Emit real-time update
    if (global.io) {
      global.io.to(`merchant-${transaction.merchantId}`).emit('transaction-failed', {
        transactionId: transaction.transactionId,
        error: `OrangePay Gateway: ${error.message}`,
        status: transaction.status,
        step: 'gateway_processing',
        httpStatus: error.response?.status
      });
    }

    res.status(500).json({
      success: false,
      message: 'Gateway payment processing failed',
      error: error.message,
      details: {
        transactionId: transaction.transactionId,
        gateway: 'OrangePay',
        timestamp: new Date().toISOString(),
        httpStatus: error.response?.status,
        suggestion: error.response?.status === 401 ? 'Check API credentials' :
                   error.response?.status === 400 ? 'Check payment parameters' :
                   'Contact OrangePay support'
      }
    });
  }
}));

// @desc    Handle OrangePay callback/webhook
// @route   POST /api/transactions/callback/orangepay
// @access  Public (from OrangePay)
router.post('/callback/orangepay', asyncHandler(async (req, res) => {
  const { transactionId, status, amount, currency, reference } = req.body;

  logger.info('OrangePay callback received', {
    transactionId,
    status,
    amount,
    currency,
    reference
  });

  try {
    // Find and update transaction
    const transaction = await Transaction.findOne({ transactionId });

    if (!transaction) {
      logger.warn('Transaction not found for callback', { transactionId });
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    // Update transaction status
    if (status === 'completed' || status === 'success') {
      transaction.status = 'completed';
      transaction.completedAt = new Date();
      transaction.orangePayTransactionId = reference || transactionId;
    } else if (status === 'failed' || status === 'cancelled') {
      transaction.status = 'failed';
      transaction.errorMessage = 'Payment failed via OrangePay callback';
    }

    await transaction.save();

    // Emit real-time update
    if (global.io) {
      global.io.to(`merchant-${transaction.merchantId}`).emit('payment-status-changed', {
        transactionId: transaction.transactionId,
        status: transaction.status,
        timestamp: new Date(),
      });
    }

    logger.info('Transaction updated via OrangePay callback', {
      transactionId,
      newStatus: transaction.status
    });

    res.json({ success: true, message: 'Callback processed successfully' });

  } catch (error) {
    logger.error('Error processing OrangePay callback', {
      transactionId,
      error: error.message
    });

    res.status(500).json({
      success: false,
      message: 'Error processing callback'
    });
  }
}));

module.exports = router;

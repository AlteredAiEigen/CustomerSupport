const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const POSDevice = require('../models/POSDevice');
const Merchant = require('../models/Merchant');
const { asyncHandler } = require('../middleware/errorHandler');
const { protect } = require('../middleware/auth');
const paxService = require('../services/pax');

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// @desc    Register POS device
// @route   POST /api/pos/devices
// @access  Private
router.post('/devices', [
  body('deviceId').notEmpty().withMessage('Device ID is required'),
  body('deviceName').trim().isLength({ min: 2, max: 50 }).withMessage('Device name must be between 2 and 50 characters'),
  body('deviceType').isIn(['android', 'ios', 'web']).withMessage('Invalid device type'),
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

  const { deviceId, deviceName, deviceType, osVersion, appVersion, manufacturer, model } = req.body;

  // Check if device already exists
  const existingDevice = await POSDevice.findOne({ deviceId });
  if (existingDevice) {
    return res.status(400).json({
      success: false,
      message: 'Device with this ID already exists',
    });
  }

  // Create POS device
  const device = await POSDevice.create({
    merchantId: req.merchant._id,
    deviceId,
    deviceName,
    deviceType,
    osVersion,
    appVersion,
    manufacturer,
    model,
  });

  res.status(201).json({
    success: true,
    message: 'POS device registered successfully',
    data: {
      device: {
        id: device._id,
        deviceId: device.deviceId,
        deviceName: device.deviceName,
        deviceType: device.deviceType,
        isActive: device.isActive,
        createdAt: device.createdAt,
      },
    },
  });
}));

// @desc    Get all POS devices for merchant
// @route   GET /api/pos/devices
// @access  Private
router.get('/devices', asyncHandler(async (req, res) => {
  const devices = await POSDevice.find({
    merchantId: req.merchant._id,
    isActive: true
  }).sort({ createdAt: -1 });

  res.json({
    success: true,
    data: {
      devices,
      count: devices.length,
    },
  });
}));

// @desc    Update POS device
// @route   PUT /api/pos/devices/:deviceId
// @access  Private
router.put('/devices/:deviceId', asyncHandler(async (req, res) => {
  const device = await POSDevice.findOne({
    deviceId: req.params.deviceId,
    merchantId: req.merchant._id,
  });

  if (!device) {
    return res.status(404).json({
      success: false,
      message: 'POS device not found',
    });
  }

  const allowedFields = [
    'deviceName', 'osVersion', 'appVersion', 'manufacturer', 'model',
    'settings', 'location', 'isActive'
  ];

  const updates = {};
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  const updatedDevice = await POSDevice.findByIdAndUpdate(
    device._id,
    updates,
    { new: true, runValidators: true }
  );

  res.json({
    success: true,
    message: 'POS device updated successfully',
    data: {
      device: updatedDevice,
    },
  });
}));

// @desc    Update device connection status
// @route   POST /api/pos/devices/:deviceId/status
// @access  Private
router.post('/devices/:deviceId/status', [
  body('isOnline').isBoolean().withMessage('isOnline must be a boolean'),
  body('ipAddress').optional().isIP().withMessage('Invalid IP address'),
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

  const device = await POSDevice.findOne({
    deviceId: req.params.deviceId,
    merchantId: req.merchant._id,
  });

  if (!device) {
    return res.status(404).json({
      success: false,
      message: 'POS device not found',
    });
  }

  await device.updateConnectionStatus(req.body.isOnline, req.body.ipAddress);

  // Emit real-time update
  if (global.io) {
    global.io.to(`merchant-${req.merchant._id}`).emit('device-status-changed', {
      deviceId: device.deviceId,
      isOnline: device.isOnline,
      lastConnected: device.lastConnected,
    });
  }

  res.json({
    success: true,
    message: 'Device status updated successfully',
    data: {
      device: {
        deviceId: device.deviceId,
        isOnline: device.isOnline,
        lastConnected: device.lastConnected,
        lastDisconnected: device.lastDisconnected,
      },
    },
  });
}));

// @desc    Connect to PAX terminal
// @route   POST /api/pos/pax/connect
// @access  Private
router.post('/pax/connect', [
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

  // Verify terminal belongs to merchant
  const merchant = await Merchant.findById(req.merchant._id);
  const terminal = merchant.paxTerminals.find(t => t.terminalId === terminalId && t.isActive);

  if (!terminal) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or inactive PAX terminal',
    });
  }

  try {
    const connectionResult = await paxService.connectToTerminal({
      terminalId,
      ipAddress,
      port,
    });

    // Update terminal last connected time
    terminal.lastConnected = new Date();
    await merchant.save();

    res.json({
      success: true,
      message: 'Connected to PAX terminal successfully',
      data: {
        terminalId,
        connectionKey: connectionResult.connectionKey,
        connectedAt: new Date(),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to connect to PAX terminal',
      error: error.message,
    });
  }
}));

// @desc    Check PAX terminal status
// @route   GET /api/pos/pax/:terminalId/status
// @access  Private
router.get('/pax/:terminalId/status', asyncHandler(async (req, res) => {
  const { terminalId } = req.params;

  // Verify terminal belongs to merchant
  const merchant = await Merchant.findById(req.merchant._id);
  const terminal = merchant.paxTerminals.find(t => t.terminalId === terminalId && t.isActive);

  if (!terminal) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or inactive PAX terminal',
    });
  }

  try {
    const statusResult = await paxService.checkTerminalStatus(terminalId);

    res.json({
      success: true,
      data: {
        terminalId,
        status: statusResult.status,
        details: statusResult.details,
        lastChecked: new Date(),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to check PAX terminal status',
      error: error.message,
    });
  }
}));

// @desc    Disconnect from PAX terminal
// @route   POST /api/pos/pax/:terminalId/disconnect
// @access  Private
router.post('/pax/:terminalId/disconnect', asyncHandler(async (req, res) => {
  const { terminalId } = req.params;

  // Verify terminal belongs to merchant
  const merchant = await Merchant.findById(req.merchant._id);
  const terminal = merchant.paxTerminals.find(t => t.terminalId === terminalId);

  if (!terminal) {
    return res.status(400).json({
      success: false,
      message: 'PAX terminal not found',
    });
  }

  try {
    await paxService.disconnectTerminal(terminalId);

    res.json({
      success: true,
      message: 'Disconnected from PAX terminal successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to disconnect from PAX terminal',
      error: error.message,
    });
  }
}));

// @desc    Get active PAX connections
// @route   GET /api/pos/pax/connections
// @access  Private
router.get('/pax/connections', asyncHandler(async (req, res) => {
  const activeConnections = paxService.getActiveConnections();

  // Filter connections for current merchant's terminals
  const merchant = await Merchant.findById(req.merchant._id);
  const merchantTerminalIds = merchant.paxTerminals.map(t => t.terminalId);

  const merchantConnections = activeConnections.filter(conn =>
    merchantTerminalIds.includes(conn.terminalId)
  );

  res.json({
    success: true,
    data: {
      connections: merchantConnections,
      count: merchantConnections.length,
    },
  });
}));

// @desc    Update PAX terminal configuration
// @route   PUT /api/pos/pax/terminals/:terminalId
// @access  Private
router.put('/pax/terminals/:terminalId', [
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

module.exports = router;

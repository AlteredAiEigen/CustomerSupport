const mongoose = require('mongoose');

const posDeviceSchema = new mongoose.Schema({
  merchantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Merchant',
    required: true,
  },

  // Device Information
  deviceId: {
    type: String,
    required: true,
    unique: true,
  },
  deviceName: {
    type: String,
    required: true,
  },
  deviceType: {
    type: String,
    enum: ['android', 'ios', 'web'],
    default: 'android',
  },

  // Device Details
  osVersion: String,
  appVersion: String,
  manufacturer: String,
  model: String,

  // Network Information
  ipAddress: String,
  macAddress: String,

  // Connection Status
  isOnline: {
    type: Boolean,
    default: false,
  },
  lastConnected: Date,
  lastDisconnected: Date,

  // Location (if available)
  location: {
    latitude: Number,
    longitude: Number,
    accuracy: Number,
  },

  // Settings
  settings: {
    autoPrintReceipt: {
      type: Boolean,
      default: true,
    },
    defaultCurrency: {
      type: String,
      default: 'XOF',
    },
    language: {
      type: String,
      default: 'en',
    },
    timezone: {
      type: String,
      default: 'Africa/Dakar',
    },
  },

  // Activity Tracking
  totalTransactions: {
    type: Number,
    default: 0,
  },
  lastTransactionAt: Date,

  // Status
  isActive: {
    type: Boolean,
    default: true,
  },

  // Metadata
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Indexes
posDeviceSchema.index({ merchantId: 1 });
posDeviceSchema.index({ deviceId: 1 });
posDeviceSchema.index({ isOnline: 1 });

// Update timestamps
posDeviceSchema.pre('findOneAndUpdate', function() {
  this.set({ updatedAt: new Date() });
});

// Method to update connection status
posDeviceSchema.methods.updateConnectionStatus = function(isOnline, ipAddress = null) {
  this.isOnline = isOnline;
  this.updatedAt = new Date();

  if (isOnline) {
    this.lastConnected = new Date();
    if (ipAddress) {
      this.ipAddress = ipAddress;
    }
  } else {
    this.lastDisconnected = new Date();
  }

  return this.save();
};

// Method to record transaction
posDeviceSchema.methods.recordTransaction = function() {
  this.totalTransactions += 1;
  this.lastTransactionAt = new Date();
  return this.save();
};

module.exports = mongoose.model('POSDevice', posDeviceSchema);

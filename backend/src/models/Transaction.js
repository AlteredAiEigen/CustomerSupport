const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  merchantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Merchant',
    required: true,
  },

  // Transaction Details
  transactionId: {
    type: String,
    required: true,
    unique: true,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  currency: {
    type: String,
    default: 'XOF', // West African CFA franc
    enum: ['XOF', 'EUR', 'USD'],
  },

  // PAX Terminal Details
  paxTerminalId: {
    type: String,
    required: true,
  },
  paxTransactionRef: {
    type: String,
  },

  // OrangePay Details
  orangePayTransactionId: {
    type: String,
  },
  orangePayStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'],
    default: 'pending',
  },

  // Payment Method
  paymentMethod: {
    type: String,
    enum: ['card', 'mobile_money', 'bank_transfer'],
    required: true,
  },
  cardType: {
    type: String,
    enum: ['visa', 'mastercard', 'amex', 'discover', null],
  },

  // Customer Information
  customerInfo: {
    name: String,
    email: String,
    phone: String,
  },

  // Transaction Status
  status: {
    type: String,
    enum: ['initiated', 'pax_processing', 'pax_completed', 'gateway_processing', 'completed', 'failed', 'cancelled', 'refunded'],
    default: 'initiated',
  },

  // Error Information
  errorMessage: String,
  errorCode: String,

  // Receipt Information
  receiptData: {
    type: mongoose.Schema.Types.Mixed,
  },

  // Timestamps
  initiatedAt: {
    type: Date,
    default: Date.now,
  },
  paxCompletedAt: Date,
  gatewayCompletedAt: Date,
  completedAt: Date,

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

// Indexes for better query performance
transactionSchema.index({ merchantId: 1, createdAt: -1 });
transactionSchema.index({ transactionId: 1 });
transactionSchema.index({ status: 1 });
transactionSchema.index({ paxTerminalId: 1 });

// Update timestamps
transactionSchema.pre('findOneAndUpdate', function() {
  this.set({ updatedAt: new Date() });
});

// Virtual for transaction age
transactionSchema.virtual('age').get(function() {
  return Date.now() - this.createdAt;
});

// Method to update status with timestamps
transactionSchema.methods.updateStatus = function(newStatus) {
  this.status = newStatus;
  this.updatedAt = new Date();

  // Set specific timestamps based on status
  switch (newStatus) {
    case 'pax_completed':
      this.paxCompletedAt = new Date();
      break;
    case 'gateway_processing':
      if (!this.paxCompletedAt) {
        this.paxCompletedAt = new Date();
      }
      break;
    case 'completed':
      this.completedAt = new Date();
      this.gatewayCompletedAt = new Date();
      break;
  }

  return this.save();
};

module.exports = mongoose.model('Transaction', transactionSchema);

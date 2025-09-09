const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const CryptoJS = require('crypto-js');

const merchantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Merchant name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email'],
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
  },
  businessName: {
    type: String,
    required: [true, 'Business name is required'],
  },
  businessAddress: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: {
      type: String,
      default: 'Senegal',
    },
  },

  // OrangePay Credentials (encrypted)
  orangePayCredentials: {
    clientId: {
      type: String,
      required: [true, 'OrangePay Client ID is required'],
      set: function(value) {
        // Encrypt the value before saving
        const key = process.env.ENCRYPTION_KEY || 'your-32-character-encryption-key-12';
        const iv = process.env.ENCRYPTION_IV || 'your-16-char-iv12';
        return CryptoJS.AES.encrypt(value, key, { iv: iv }).toString();
      },
      get: function(value) {
        // Decrypt the value when retrieving
        if (!value) return value;
        const key = process.env.ENCRYPTION_KEY || 'your-32-character-encryption-key-12';
        const iv = process.env.ENCRYPTION_IV || 'your-16-char-iv12';
        const bytes = CryptoJS.AES.decrypt(value, key, { iv: iv });
        return bytes.toString(CryptoJS.enc.Utf8);
      },
    },
    clientSecret: {
      type: String,
      required: [true, 'OrangePay Client Secret is required'],
      set: function(value) {
        const key = process.env.ENCRYPTION_KEY || 'your-32-character-encryption-key-12';
        const iv = process.env.ENCRYPTION_IV || 'your-16-char-iv12';
        return CryptoJS.AES.encrypt(value, key, { iv: iv }).toString();
      },
      get: function(value) {
        if (!value) return value;
        const key = process.env.ENCRYPTION_KEY || 'your-32-character-encryption-key-12';
        const iv = process.env.ENCRYPTION_IV || 'your-16-char-iv12';
        const bytes = CryptoJS.AES.decrypt(value, key, { iv: iv });
        return bytes.toString(CryptoJS.enc.Utf8);
      },
    },
    apiKey: {
      type: String,
      set: function(value) {
        if (!value) return value;
        const key = process.env.ENCRYPTION_KEY || 'your-32-character-encryption-key-12';
        const iv = process.env.ENCRYPTION_IV || 'your-16-char-iv12';
        return CryptoJS.AES.encrypt(value, key, { iv: iv }).toString();
      },
      get: function(value) {
        if (!value) return value;
        const key = process.env.ENCRYPTION_KEY || 'your-32-character-encryption-key-12';
        const iv = process.env.ENCRYPTION_IV || 'your-16-char-iv12';
        const bytes = CryptoJS.AES.decrypt(value, key, { iv: iv });
        return bytes.toString(CryptoJS.enc.Utf8);
      },
    },
    merchantId: {
      type: String,
      required: [true, 'OrangePay Merchant ID is required'],
    },
    environment: {
      type: String,
      enum: ['sandbox', 'production'],
      default: 'sandbox',
    },
  },

  // PAX Terminal Configuration
  paxTerminals: [{
    terminalId: {
      type: String,
      required: true,
    },
    ipAddress: {
      type: String,
      required: true,
      match: [/^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/, 'Please enter a valid IP address'],
    },
    port: {
      type: Number,
      default: 10009,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastConnected: Date,
  }],

  // Authentication
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false, // Don't include password in queries by default
  },

  // Status
  isActive: {
    type: Boolean,
    default: true,
  },
  isVerified: {
    type: Boolean,
    default: false,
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

// Index for better query performance
merchantSchema.index({ email: 1 });
merchantSchema.index({ 'orangePayCredentials.merchantId': 1 });

// Hash password before saving
merchantSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
merchantSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Get decrypted credentials method
merchantSchema.methods.getDecryptedCredentials = function() {
  return {
    clientId: this.orangePayCredentials.clientId,
    clientSecret: this.orangePayCredentials.clientSecret,
    apiKey: this.orangePayCredentials.apiKey,
    merchantId: this.orangePayCredentials.merchantId,
    environment: this.orangePayCredentials.environment,
  };
};

// Update timestamps
merchantSchema.pre('findOneAndUpdate', function() {
  this.set({ updatedAt: new Date() });
});

module.exports = mongoose.model('Merchant', merchantSchema);

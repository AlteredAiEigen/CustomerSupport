require('dotenv').config();

const config = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/pos_system',

  // JWT Configuration
  JWT_SECRET: process.env.JWT_SECRET || 'test-secret-key-for-pos-system',
  JWT_EXPIRE: process.env.JWT_EXPIRE || '24h',

  // URLs for OrangePay callbacks
  BACKEND_URL: process.env.BACKEND_URL || 'http://localhost:5000',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',

  // OrangePay Configuration
  ORANGEPAY_BASE_URL: process.env.ORANGEPAY_BASE_URL || 'https://api.orangepay.com',
  ORANGEPAY_CLIENT_ID: process.env.ORANGEPAY_CLIENT_ID || 'BCOudZ1CCBdPJNytV9XNwUKSd9IYXYLL',
  ORANGEPAY_CLIENT_SECRET: process.env.ORANGEPAY_CLIENT_SECRET || 'ty7NY3PkFePpDxIkZPQsFBgaEyIwSxTUwYfH1SjrPfsD',

  // PAX Configuration
  PAX_DEFAULT_IP: process.env.PAX_DEFAULT_IP || '192.168.1.100',
  PAX_DEFAULT_PORT: process.env.PAX_DEFAULT_PORT || 10009,

  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
};

module.exports = config;

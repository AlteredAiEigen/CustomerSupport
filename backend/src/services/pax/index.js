// PAX A35 Terminal Integration Service
// This module provides integration with PAX A35 payment terminals

const PAXService = require('./paxService');

// Initialize cleanup interval for inactive connections
PAXService.startCleanupInterval();

module.exports = PAXService;

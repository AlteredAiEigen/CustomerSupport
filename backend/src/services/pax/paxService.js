const winston = require('winston');

// Simple logger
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

class PAXService {
  // Simplified PAX payment processing for testing
  async processPayment({ transactionId, amount, currency, terminalId }) {
    try {
      logger.info('Processing payment via PAX terminal', {
        transactionId,
        amount,
        currency,
        terminalId
      });

      // Simulate PAX processing time
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Simulate success/failure (90% success rate)
      const isSuccess = Math.random() > 0.1;

      if (isSuccess) {
        logger.info('PAX payment successful', { transactionId });

        return {
          success: true,
          transactionRef: `PAX-${transactionId}`,
          cardType: 'VISA',
          authCode: '123456',
          responseData: {
            transactionId,
            amount,
            currency,
            status: 'approved',
          },
        };
      } else {
        throw new Error('Card declined by PAX terminal');
      }

    } catch (error) {
      logger.error('PAX payment processing error', {
        transactionId,
        error: error.message
      });

      throw new Error(`PAX payment failed: ${error.message}`);
    }
  }
}

module.exports = new PAXService();

const axios = require('axios');
const winston = require('winston');

// Logger configuration
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'orangepay-service' },
  transports: [
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
  ],
});

class OrangePayService {
  constructor() {
    const config = require('../config/environment');

    this.clientId = config.ORANGEPAY_CLIENT_ID;
    this.clientSecret = config.ORANGEPAY_CLIENT_SECRET;
    this.baseURL = config.ORANGEPAY_BASE_URL;
    this.backendUrl = config.BACKEND_URL;
    this.frontendUrl = config.FRONTEND_URL;

    // Create Basic Auth header
    const authString = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');

    // Create axios instance with auth
    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${authString}`,
        'X-Client-ID': this.clientId,
      },
    });

    // Response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        logger.error('OrangePay API Error', {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message,
        });
        return Promise.reject(error);
      }
    );
  }

  // Process payment through OrangePay
  async processPayment({ transactionId, amount, currency, paymentMethod }) {
    try {
      logger.info('Processing OrangePay payment', {
        transactionId,
        amount,
        currency,
        paymentMethod,
        clientId: this.clientId
      });

      const payload = {
        transactionId,
        amount: Math.round(amount * 100), // Convert to smallest currency unit (XOF has 2 decimal places)
        currency: currency || 'XOF',
        paymentMethod: paymentMethod || 'card',
        description: `Payment for transaction ${transactionId}`,
        callbackUrl: `${this.backendUrl}/api/transactions/callback/orangepay`,
        successUrl: `${this.frontendUrl}/payment/success`,
        failureUrl: `${this.frontendUrl}/payment/failure`,
        metadata: {
          source: 'POS_SYSTEM',
          terminalId: 'PAX001',
        },
      };

      logger.info('📨 Sending payment request to OrangePay API', {
        transactionId,
        endpoint: `${this.baseURL}/api/payments`,
        payload: {
          ...payload,
          amount: `${payload.amount} (${currency})`,
        },
        headers: {
          'Authorization': 'Basic [HIDDEN]',
          'X-Client-ID': this.clientId.substring(0, 8) + '...',
          'Content-Type': 'application/json'
        }
      });

      const response = await this.api.post('/api/payments', payload);

      logger.info('📥 OrangePay API response received', {
        transactionId,
        httpStatus: response.status,
        responseTime: response.config.metadata?.endTime - response.config.metadata?.startTime || 'unknown',
        responseData: {
          status: response.data?.status,
          transactionId: response.data?.transactionId,
          reference: response.data?.reference,
          message: response.data?.message
        }
      });

      if (response.data.success) {
        return {
          transactionId: response.data.data.transactionId,
          status: response.data.data.status || 'completed',
          receipt: this.generateReceipt({
            transactionId: response.data.data.transactionId,
            amount: response.data.data.amount,
            currency: response.data.data.currency,
            timestamp: response.data.data.createdAt || new Date().toISOString(),
          }, transactionId),
          gatewayResponse: response.data,
        };
      } else {
        throw new Error(response.data.message || 'Payment failed');
      }

    } catch (error) {
      logger.error('OrangePay payment error', {
        transactionId,
        error: error.message,
        response: error.response?.data,
      });

      // Handle specific error cases
      if (error.response?.status === 401) {
        throw new Error('OrangePay authentication failed');
      } else if (error.response?.status === 400) {
        throw new Error(`Invalid payment request: ${error.response.data.message}`);
      } else if (error.response?.status >= 500) {
        throw new Error('OrangePay service temporarily unavailable');
      }

      throw new Error(`OrangePay payment failed: ${error.message}`);
    }
  }

  // Check payment status
  async checkPaymentStatus(transactionId) {
    try {
      logger.info('Checking OrangePay payment status', { transactionId });

      const response = await this.api.get(`/api/payments/${transactionId}/status`);

      logger.info('OrangePay status response', {
        transactionId,
        status: response.data.data?.status,
      });

      return {
        status: response.data.data?.status || 'unknown',
        details: response.data.data,
      };

    } catch (error) {
      logger.error('OrangePay status check error', {
        transactionId,
        error: error.message,
      });

      throw new Error(`Status check failed: ${error.message}`);
    }
  }

  // Generate receipt data
  generateReceipt(data, originalTransactionId) {
    return {
      transactionId: data.transactionId || originalTransactionId,
      amount: data.amount ? data.amount / 100 : 0, // Convert back from smallest currency unit
      currency: data.currency || 'XOF',
      timestamp: data.timestamp || new Date().toISOString(),
      gateway: 'OrangePay',
      status: data.status || 'completed',
      receiptNumber: `RCP-${Date.now()}`,
      reference: data.reference || data.transactionId,
    };
  }

  // Get access token (if needed for other operations)
  async getAccessToken() {
    try {
      const authString = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');

      const response = await axios.post(`${this.baseURL}/oauth/token`, {
        grant_type: 'client_credentials',
      }, {
        headers: {
          'Authorization': `Basic ${authString}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      return response.data.access_token;
    } catch (error) {
      logger.error('Failed to get OrangePay access token', { error: error.message });
      throw new Error('Authentication failed');
    }
  }
}

module.exports = new OrangePayService();

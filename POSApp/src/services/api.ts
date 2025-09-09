import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// API Base Configuration
const API_BASE_URL = __DEV__
  ? 'http://10.0.2.2:5000/api' // Android emulator localhost
  : 'https://your-production-api.com/api';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config: AxiosRequestConfig) => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting token from storage:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle common errors
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Handle token expiration
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Clear invalid token
        await AsyncStorage.removeItem('token');

      } catch (clearError) {
        console.error('Error clearing token:', clearError);
      }
    }

    // Handle network errors
    if (!error.response) {
      console.error('Network error:', error.message);
    }

    return Promise.reject(error);
  }
);

// Auth endpoints (minimal)
export const authAPI = {
  login: (credentials: { email: string; password: string }) =>
    api.post('/auth/login', credentials),
};

// Payment endpoints (core functionality)
export const paymentAPI = {
  initiate: (paymentData: any) =>
    api.post('/transactions/initiate', paymentData),

  processPAX: (transactionId: string) =>
    api.post(`/transactions/${transactionId}/process-pax`),

  processGateway: (transactionId: string) =>
    api.post(`/transactions/${transactionId}/process-gateway`),
};

export default api;

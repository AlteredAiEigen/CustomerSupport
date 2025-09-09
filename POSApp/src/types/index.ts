// Minimal type definitions for POS Payment Testing

export interface Merchant {
  id: string;
  name: string;
  email: string;
  businessName: string;
  isActive: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  transactionId: string;
  merchantId: string;
  amount: number;
  currency: string;
  paymentMethod: 'card' | 'mobile_money' | 'bank_transfer';
  paxTerminalId: string;
  paxTransactionRef?: string;
  orangePayTransactionId?: string;
  status: 'initiated' | 'pax_processing' | 'pax_completed' | 'gateway_processing' | 'completed' | 'failed' | 'cancelled' | 'refunded';
  initiatedAt: string;
  paxCompletedAt?: string;
  gatewayCompletedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  merchant: Merchant | null;
  token: string | null;
  loading: boolean;
  error: string | null;
}

export interface TransactionState {
  currentTransaction: Transaction | null;
  transactions: Transaction[];
  loading: boolean;
  error: string | null;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  paymentMethod: 'card' | 'mobile_money' | 'bank_transfer';
  paxTerminalId: string;
  customerInfo?: {
    name?: string;
    email?: string;
    phone?: string;
  };
}

export interface Receipt {
  transactionId: string;
  amount: number;
  currency: string;
  timestamp: string;
}

export type PaymentStatus =
  | 'initiated'
  | 'pax_processing'
  | 'pax_completed'
  | 'gateway_processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'refunded';

export type PaymentMethod = 'card' | 'mobile_money' | 'bank_transfer';

export type Currency = 'XOF' | 'EUR' | 'USD';

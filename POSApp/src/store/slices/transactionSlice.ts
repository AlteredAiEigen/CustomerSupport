import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { TransactionState, Transaction } from '../../types';
import { paymentAPI } from '../../services/api';

const initialState: TransactionState = {
  currentTransaction: null,
  transactions: [],
  loading: false,
  error: null,
};

// Async thunks
export const initiateTransaction = createAsyncThunk<
  Transaction,
  any,
  { rejectValue: string }
>('transactions/initiate', async (paymentData, { rejectWithValue }) => {
  try {
    const response = await paymentAPI.initiate(paymentData);

    if (response.data.success) {
      return response.data.data!.transaction;
    } else {
      return rejectWithValue(response.data.message || 'Transaction initiation failed');
    }
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'Transaction initiation failed');
  }
});

export const processPAXPayment = createAsyncThunk<
  Transaction,
  string, // transactionId
  { rejectValue: string }
>('transactions/processPAX', async (transactionId, { rejectWithValue }) => {
  try {
    const response = await paymentAPI.processPAX(transactionId);

    if (response.data.success) {
      return response.data.data!.transaction;
    } else {
      return rejectWithValue(response.data.message || 'PAX payment processing failed');
    }
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'PAX payment processing failed');
  }
});

export const processGatewayPayment = createAsyncThunk<
  { transaction: Transaction; receipt: any },
  string, // transactionId
  { rejectValue: string }
>('transactions/processGateway', async (transactionId, { rejectWithValue }) => {
  try {
    const response = await paymentAPI.processGateway(transactionId);

    if (response.data.success) {
      return response.data.data!;
    } else {
      return rejectWithValue(response.data.message || 'Gateway payment processing failed');
    }
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'Gateway payment processing failed');
  }
});

// Transaction slice
const transactionSlice = createSlice({
  name: 'transactions',
  initialState,
  reducers: {
    clearCurrentTransaction: (state) => {
      state.currentTransaction = null;
    },
    clearError: (state) => {
      state.error = null;
    },
    updateTransactionStatus: (state, action: PayloadAction<{ transactionId: string; status: string }>) => {
      const { transactionId, status } = action.payload;
      if (state.currentTransaction?.transactionId === transactionId) {
        state.currentTransaction.status = status as any;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Initiate transaction
      .addCase(initiateTransaction.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(initiateTransaction.fulfilled, (state, action) => {
        state.loading = false;
        state.currentTransaction = action.payload;
        state.error = null;
      })
      .addCase(initiateTransaction.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Transaction initiation failed';
      })

      // Process PAX payment
      .addCase(processPAXPayment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(processPAXPayment.fulfilled, (state, action) => {
        state.loading = false;
        state.currentTransaction = action.payload;
        state.error = null;
      })
      .addCase(processPAXPayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'PAX payment processing failed';
      })

      // Process gateway payment
      .addCase(processGatewayPayment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(processGatewayPayment.fulfilled, (state, action) => {
        state.loading = false;
        state.currentTransaction = action.payload.transaction;
        state.error = null;
      })
      .addCase(processGatewayPayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Gateway payment processing failed';
      });
  },
});

export const {
  clearCurrentTransaction,
  clearError,
  updateTransactionStatus,
} = transactionSlice.actions;

export default transactionSlice.reducer;

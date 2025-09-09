import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { POSState, POSDevice, PAXTerminal, ApiResponse } from '../../types';
import api from '../../services/api';

const initialState: POSState = {
  devices: [],
  activeTerminal: null,
  terminalConnectionStatus: 'disconnected',
  loading: false,
  error: null,
};

// Async thunks
export const registerDevice = createAsyncThunk<
  POSDevice,
  { deviceId: string; deviceName: string; deviceType: string; osVersion?: string; appVersion?: string },
  { rejectValue: string }
>('pos/registerDevice', async (deviceData, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<{ device: POSDevice }>>(
      '/pos/devices',
      deviceData
    );

    if (response.data.success) {
      return response.data.data!.device;
    } else {
      return rejectWithValue(response.data.message || 'Device registration failed');
    }
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'Device registration failed');
  }
});

export const getDevices = createAsyncThunk<
  POSDevice[],
  void,
  { rejectValue: string }
>('pos/getDevices', async (_, { rejectWithValue }) => {
  try {
    const response = await api.get<ApiResponse<{ devices: POSDevice[]; count: number }>>(
      '/pos/devices'
    );

    if (response.data.success) {
      return response.data.data!.devices;
    } else {
      return rejectWithValue(response.data.message || 'Failed to fetch devices');
    }
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch devices');
  }
});

export const updateDeviceStatus = createAsyncThunk<
  POSDevice,
  { deviceId: string; isOnline: boolean; ipAddress?: string },
  { rejectValue: string }
>('pos/updateDeviceStatus', async (statusData, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<{ device: POSDevice }>>(
      `/pos/devices/${statusData.deviceId}/status`,
      {
        isOnline: statusData.isOnline,
        ipAddress: statusData.ipAddress,
      }
    );

    if (response.data.success) {
      return response.data.data!.device;
    } else {
      return rejectWithValue(response.data.message || 'Device status update failed');
    }
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'Device status update failed');
  }
});

export const connectToPAXTerminal = createAsyncThunk<
  { terminalId: string; connectionKey: string },
  { terminalId: string; ipAddress: string; port?: number },
  { rejectValue: string }
>('pos/connectPAX', async (terminalData, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<{
      terminalId: string;
      connectionKey: string;
      connectedAt: string;
    }>>('/pos/pax/connect', terminalData);

    if (response.data.success) {
      return {
        terminalId: response.data.data!.terminalId,
        connectionKey: response.data.data!.connectionKey,
      };
    } else {
      return rejectWithValue(response.data.message || 'PAX terminal connection failed');
    }
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'PAX terminal connection failed');
  }
});

export const checkPAXTerminalStatus = createAsyncThunk<
  { terminalId: string; status: string; details: any },
  string, // terminalId
  { rejectValue: string }
>('pos/checkPAXStatus', async (terminalId, { rejectWithValue }) => {
  try {
    const response = await api.get<ApiResponse<{
      terminalId: string;
      status: string;
      details: any;
      lastChecked: string;
    }>>(`/pos/pax/${terminalId}/status`);

    if (response.data.success) {
      return {
        terminalId: response.data.data!.terminalId,
        status: response.data.data!.status,
        details: response.data.data!.details,
      };
    } else {
      return rejectWithValue(response.data.message || 'PAX terminal status check failed');
    }
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'PAX terminal status check failed');
  }
});

export const disconnectPAXTerminal = createAsyncThunk<
  void,
  string, // terminalId
  { rejectValue: string }
>('pos/disconnectPAX', async (terminalId, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<any>>(`/pos/pax/${terminalId}/disconnect`);

    if (response.data.success) {
      return;
    } else {
      return rejectWithValue(response.data.message || 'PAX terminal disconnect failed');
    }
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'PAX terminal disconnect failed');
  }
});

export const getActivePAXConnections = createAsyncThunk<
  { connections: any[]; count: number },
  void,
  { rejectValue: string }
>('pos/getPAXConnections', async (_, { rejectWithValue }) => {
  try {
    const response = await api.get<ApiResponse<{ connections: any[]; count: number }>>(
      '/pos/pax/connections'
    );

    if (response.data.success) {
      return response.data.data!;
    } else {
      return rejectWithValue(response.data.message || 'Failed to fetch PAX connections');
    }
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch PAX connections');
  }
});

// POS slice
const posSlice = createSlice({
  name: 'pos',
  initialState,
  reducers: {
    setActiveTerminal: (state, action: PayloadAction<PAXTerminal | null>) => {
      state.activeTerminal = action.payload;
    },
    setTerminalConnectionStatus: (state, action: PayloadAction<'disconnected' | 'connecting' | 'connected' | 'error'>) => {
      state.terminalConnectionStatus = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    updateDevice: (state, action: PayloadAction<POSDevice>) => {
      const index = state.devices.findIndex(device => device.id === action.payload.id);
      if (index !== -1) {
        state.devices[index] = action.payload;
      } else {
        state.devices.push(action.payload);
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Register device
      .addCase(registerDevice.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerDevice.fulfilled, (state, action) => {
        state.loading = false;
        state.devices.push(action.payload);
        state.error = null;
      })
      .addCase(registerDevice.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Device registration failed';
      })

      // Get devices
      .addCase(getDevices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getDevices.fulfilled, (state, action) => {
        state.loading = false;
        state.devices = action.payload;
        state.error = null;
      })
      .addCase(getDevices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch devices';
      })

      // Update device status
      .addCase(updateDeviceStatus.fulfilled, (state, action) => {
        const index = state.devices.findIndex(device => device.id === action.payload.id);
        if (index !== -1) {
          state.devices[index] = action.payload;
        }
      })

      // Connect to PAX terminal
      .addCase(connectToPAXTerminal.pending, (state) => {
        state.loading = true;
        state.terminalConnectionStatus = 'connecting';
        state.error = null;
      })
      .addCase(connectToPAXTerminal.fulfilled, (state, action) => {
        state.loading = false;
        state.terminalConnectionStatus = 'connected';
        // Find and set active terminal
        if (state.activeTerminal) {
          state.activeTerminal.lastConnected = new Date().toISOString();
        }
        state.error = null;
      })
      .addCase(connectToPAXTerminal.rejected, (state, action) => {
        state.loading = false;
        state.terminalConnectionStatus = 'error';
        state.error = action.payload || 'PAX terminal connection failed';
      })

      // Check PAX terminal status
      .addCase(checkPAXTerminalStatus.fulfilled, (state, action) => {
        // Update connection status based on terminal status
        if (action.payload.status === 'connected') {
          state.terminalConnectionStatus = 'connected';
        } else if (action.payload.status === 'error') {
          state.terminalConnectionStatus = 'error';
        }
      })

      // Disconnect PAX terminal
      .addCase(disconnectPAXTerminal.fulfilled, (state) => {
        state.terminalConnectionStatus = 'disconnected';
        if (state.activeTerminal) {
          state.activeTerminal.lastConnected = undefined;
        }
      })

      // Get PAX connections
      .addCase(getActivePAXConnections.fulfilled, (state, action) => {
        // Update connection status based on active connections
        if (action.payload.count > 0) {
          state.terminalConnectionStatus = 'connected';
        } else {
          state.terminalConnectionStatus = 'disconnected';
        }
      });
  },
});

export const {
  setActiveTerminal,
  setTerminalConnectionStatus,
  clearError,
  updateDevice,
} = posSlice.actions;

export default posSlice.reducer;

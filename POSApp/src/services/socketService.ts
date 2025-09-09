import {io, Socket} from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  // Event listeners
  private listeners: { [event: string]: ((data: any) => void)[] } = {};

  // Initialize socket connection
  async initialize(merchantId?: string): Promise<void> {
    try {
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        console.warn('No auth token found, cannot initialize socket');
        return;
      }

      // Socket.IO server URL
      const socketUrl = __DEV__
        ? 'http://10.0.2.2:5000' // Android emulator localhost
        : 'https://your-production-api.com';

      this.socket = io(socketUrl, {
        auth: {
          token: `Bearer ${token}`,
        },
        transports: ['websocket', 'polling'],
        timeout: 20000,
      });

      this.setupEventListeners(merchantId);
      this.setupReconnectionLogic();

    } catch (error) {
      console.error('Failed to initialize socket:', error);
    }
  }

  // Setup event listeners
  private setupEventListeners(merchantId?: string): void {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
      this.reconnectAttempts = 0;

      // Join merchant room if merchantId provided
      if (merchantId) {
        this.socket?.emit('join-merchant', merchantId);
      }
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    // Business events
    this.socket.on('transaction-initiated', (data) => {
      this.emit('transaction-initiated', data);
    });

    this.socket.on('pax-completed', (data) => {
      this.emit('pax-completed', data);
    });

    this.socket.on('gateway-completed', (data) => {
      this.emit('gateway-completed', data);
    });

    this.socket.on('transaction-failed', (data) => {
      this.emit('transaction-failed', data);
    });

    this.socket.on('payment-status-changed', (data) => {
      this.emit('payment-status-changed', data);
    });

    this.socket.on('device-status-changed', (data) => {
      this.emit('device-status-changed', data);
    });
  }

  // Setup reconnection logic
  private setupReconnectionLogic(): void {
    if (!this.socket) return;

    this.socket.on('disconnect', () => {
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

        setTimeout(() => {
          this.socket?.connect();
        }, 1000 * this.reconnectAttempts); // Exponential backoff
      }
    });
  }

  // Register POS device
  registerDevice(deviceData: {
    deviceId: string;
    merchantId: string;
  }): void {
    if (this.socket?.connected) {
      this.socket.emit('pos-connect', deviceData);
    }
  }

  // Send payment status update
  sendPaymentStatusUpdate(data: {
    transactionId: string;
    status: string;
    merchantId: string;
  }): void {
    if (this.socket?.connected) {
      this.socket.emit('payment-status-update', data);
    }
  }

  // Add event listener
  on(event: string, callback: (data: any) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  // Remove event listener
  off(event: string, callback?: (data: any) => void): void {
    if (!this.listeners[event]) return;

    if (callback) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    } else {
      delete this.listeners[event];
    }
  }

  // Emit event to listeners
  private emit(event: string, data: any): void {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in ${event} listener:`, error);
        }
      });
    }
  }

  // Get connection status
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Get socket ID
  getSocketId(): string | undefined {
    return this.socket?.id;
  }

  // Disconnect socket
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.listeners = {};
      this.reconnectAttempts = 0;
    }
  }

  // Reconnect socket
  reconnect(): void {
    if (this.socket && !this.socket.connected) {
      this.socket.connect();
    }
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService;

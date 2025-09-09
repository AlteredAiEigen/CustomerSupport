import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import {RootState} from '../../store';
import {
  initiateTransaction,
  processPAXPayment,
  processGatewayPayment,
  clearCurrentTransaction,
} from '../../store/slices/transactionSlice';

const POSScreen: React.FC = () => {
  const [amount, setAmount] = useState('');
  const navigation = useNavigation();

  const dispatch = useDispatch();
  const {
    currentTransaction,
    loading,
    error,
  } = useSelector((state: RootState) => state.transactions);

  useEffect(() => {
    if (error) {
      Alert.alert('Error', error);
    }
  }, [error]);

  const handleInitiatePayment = () => {
    const numAmount = parseFloat(amount);
    if (!amount || numAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    const paymentData = {
      amount: numAmount,
      currency: 'XOF',
      paymentMethod: 'card',
      paxTerminalId: 'PAX001', // Default terminal for testing
      customerInfo: {},
    };

    dispatch(initiateTransaction(paymentData));
  };

  const handleProcessPAXPayment = () => {
    if (!currentTransaction) return;
    dispatch(processPAXPayment(currentTransaction.transactionId));
  };

  const handleProcessGatewayPayment = () => {
    if (!currentTransaction) return;
    dispatch(processGatewayPayment(currentTransaction.transactionId));
  };

  const handleNewTransaction = () => {
    dispatch(clearCurrentTransaction());
    setAmount('');
  };

  const formatAmount = (value: string) => {
    const numericValue = value.replace(/[^0-9.]/g, '');
    const parts = numericValue.split('.');
    if (parts.length > 2) {
      return parts[0] + '.' + parts.slice(1).join('');
    }
    return numericValue;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#4CAF50';
      case 'failed': return '#F44336';
      case 'pax_processing':
      case 'gateway_processing': return '#FF9800';
      default: return '#2196F3';
    }
  };

  if (currentTransaction) {
    const getStatusIcon = (status: string) => {
      switch (status) {
        case 'completed': return 'check-circle';
        case 'failed': return 'error';
        case 'pax_processing':
        case 'gateway_processing': return 'sync';
        default: return 'hourglass-empty';
      }
    };

    const getStatusMessage = (status: string) => {
      switch (status) {
        case 'initiated': return 'Transaction Created';
        case 'pax_processing': return 'Processing via PAX Terminal';
        case 'pax_completed': return 'PAX Processing Complete';
        case 'gateway_processing': return 'Processing via OrangePay';
        case 'completed': return 'Payment Successful';
        case 'failed': return 'Payment Failed';
        default: return status.replace('_', ' ').toUpperCase();
      }
    };

    const getStatusDescription = (status: string) => {
      switch (status) {
        case 'initiated': return 'Transaction has been created and is ready for processing';
        case 'pax_processing': return 'Communicating with PAX terminal for card processing';
        case 'pax_completed': return 'Card details captured successfully from PAX terminal';
        case 'gateway_processing': return 'Sending payment request to OrangePay payment gateway';
        case 'completed': return 'Payment completed successfully - generating receipt';
        case 'failed': return 'Payment processing failed - check transaction details';
        default: return 'Processing transaction...';
      }
    };

    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Payment Processing</Text>
        </View>

        <View style={styles.statusCard}>
          <Icon
            name={getStatusIcon(currentTransaction.status)}
            size={48}
            color={getStatusColor(currentTransaction.status)}
          />
          <Text style={[styles.statusText, {color: getStatusColor(currentTransaction.status)}]}>
            {getStatusMessage(currentTransaction.status)}
          </Text>

          <Text style={styles.statusDescription}>
            {getStatusDescription(currentTransaction.status)}
          </Text>

          <View style={styles.transactionDetails}>
            <Text style={styles.transactionId}>
              Transaction: {currentTransaction.transactionId}
            </Text>
            <Text style={styles.amount}>
              Amount: {currentTransaction.amount.toLocaleString()} XOF
            </Text>
            <Text style={styles.timestamp}>
              Created: {new Date(currentTransaction.createdAt).toLocaleTimeString()}
            </Text>
          </View>

          {/* Progress Steps */}
          <View style={styles.progressContainer}>
            <View style={[styles.progressStep, currentTransaction.status !== 'initiated' && styles.progressStepCompleted]}>
              <Icon name="create" size={20} color={currentTransaction.status !== 'initiated' ? '#4CAF50' : '#ccc'} />
              <Text style={[styles.progressStepText, currentTransaction.status !== 'initiated' && styles.progressStepTextCompleted]}>
                Transaction
              </Text>
            </View>

            <View style={[styles.progressStep, (currentTransaction.status === 'pax_processing' || currentTransaction.status === 'pax_completed' || currentTransaction.status === 'gateway_processing' || currentTransaction.status === 'completed') && styles.progressStepCompleted]}>
              <Icon name="credit-card" size={20} color={(currentTransaction.status === 'pax_processing' || currentTransaction.status === 'pax_completed' || currentTransaction.status === 'gateway_processing' || currentTransaction.status === 'completed') ? '#4CAF50' : '#ccc'} />
              <Text style={[styles.progressStepText, (currentTransaction.status === 'pax_processing' || currentTransaction.status === 'pax_completed' || currentTransaction.status === 'gateway_processing' || currentTransaction.status === 'completed') && styles.progressStepTextCompleted]}>
                PAX Terminal
              </Text>
            </View>

            <View style={[styles.progressStep, (currentTransaction.status === 'gateway_processing' || currentTransaction.status === 'completed') && styles.progressStepCompleted]}>
              <Icon name="account-balance" size={20} color={(currentTransaction.status === 'gateway_processing' || currentTransaction.status === 'completed') ? '#4CAF50' : '#ccc'} />
              <Text style={[styles.progressStepText, (currentTransaction.status === 'gateway_processing' || currentTransaction.status === 'completed') && styles.progressStepTextCompleted]}>
                OrangePay
              </Text>
            </View>

            <View style={[styles.progressStep, currentTransaction.status === 'completed' && styles.progressStepCompleted]}>
              <Icon name="receipt" size={20} color={currentTransaction.status === 'completed' ? '#4CAF50' : '#ccc'} />
              <Text style={[styles.progressStepText, currentTransaction.status === 'completed' && styles.progressStepTextCompleted]}>
                Receipt
              </Text>
            </View>
          </View>

          {currentTransaction.status === 'initiated' && (
            <TouchableOpacity
              style={styles.button}
              onPress={handleProcessPAXPayment}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Process via PAX</Text>
              )}
            </TouchableOpacity>
          )}

          {currentTransaction.status === 'pax_completed' && (
            <TouchableOpacity
              style={styles.button}
              onPress={handleProcessGatewayPayment}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Process via Gateway</Text>
              )}
            </TouchableOpacity>
          )}

          {currentTransaction.status === 'completed' && (
            <TouchableOpacity
              style={styles.successButton}
              onPress={() => navigation.navigate('Receipt' as never, {
                transaction: currentTransaction,
                receipt: {
                  transactionId: currentTransaction.transactionId,
                  amount: currentTransaction.amount,
                  currency: currentTransaction.currency,
                  timestamp: currentTransaction.completedAt || new Date().toISOString(),
                }
              } as never)}>
              <Text style={styles.successButtonText}>View Receipt</Text>
            </TouchableOpacity>
          )}

          {(currentTransaction.status === 'completed' || currentTransaction.status === 'failed') && (
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleNewTransaction}>
              <Text style={styles.secondaryButtonText}>New Transaction</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>POS Payment Test</Text>
      </View>

      <View style={styles.paymentCard}>
        <Text style={styles.label}>Enter Amount (XOF)</Text>

        {/* Quick Amount Buttons */}
        <View style={styles.quickAmountContainer}>
          <TouchableOpacity
            style={styles.quickAmountButton}
            onPress={() => setAmount('10')}>
            <Text style={styles.quickAmountText}>10 XOF</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickAmountButton}
            onPress={() => setAmount('100')}>
            <Text style={styles.quickAmountText}>100 XOF</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickAmountButton}
            onPress={() => setAmount('1000')}>
            <Text style={styles.quickAmountText}>1000 XOF</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.amountInput}
          value={amount}
          onChangeText={(value) => setAmount(formatAmount(value))}
          placeholder="0.00"
          keyboardType="numeric"
          maxLength={10}
        />

        {/* Amount Display */}
        {amount && (
          <View style={styles.amountDisplay}>
            <Text style={styles.amountDisplayText}>
              Amount: {parseFloat(amount).toLocaleString()} XOF
            </Text>
            <Text style={styles.amountDisplaySubtext}>
              ≈ ${(parseFloat(amount) / 655).toFixed(2)} USD
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.payButton, (!amount || loading) && styles.disabledButton]}
          onPress={handleInitiatePayment}
          disabled={!amount || loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.payButtonText}>
              {amount ? `Start Payment - ${parseFloat(amount).toLocaleString()} XOF` : 'Enter Amount First'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#1976D2',
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  paymentCard: {
    backgroundColor: '#fff',
    margin: 20,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  amountInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 16,
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  quickAmountContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  quickAmountButton: {
    backgroundColor: '#e3f2fd',
    borderWidth: 1,
    borderColor: '#1976D2',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  quickAmountText: {
    color: '#1976D2',
    fontSize: 14,
    fontWeight: '600',
  },
  amountDisplay: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    alignItems: 'center',
  },
  amountDisplayText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  amountDisplaySubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  payButton: {
    backgroundColor: '#4CAF50',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  payButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  statusCard: {
    backgroundColor: '#fff',
    margin: 20,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 16,
  },
  transactionId: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  statusDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  transactionDetails: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    width: '100%',
  },
  timestamp: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  progressStep: {
    alignItems: 'center',
    flex: 1,
  },
  progressStepCompleted: {
    opacity: 1,
  },
  progressStepText: {
    fontSize: 10,
    color: '#ccc',
    textAlign: 'center',
    marginTop: 4,
  },
  progressStepTextCompleted: {
    color: '#4CAF50',
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#1976D2',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginBottom: 12,
    minWidth: 200,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  successButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginBottom: 12,
    minWidth: 200,
    alignItems: 'center',
  },
  successButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#1976D2',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    minWidth: 200,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#1976D2',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default POSScreen;

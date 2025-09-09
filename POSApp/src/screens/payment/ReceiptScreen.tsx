import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {useNavigation} from '@react-navigation/native';

const ReceiptScreen: React.FC = () => {
  const navigation = useNavigation();

  // Mock receipt data for testing
  const receipt = {
    transactionId: 'TXN-TEST-001',
    amount: 5000,
    currency: 'XOF',
    timestamp: new Date().toISOString(),
  };

  const handleNewTransaction = () => {
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Payment Receipt</Text>
      </View>

      <View style={styles.receipt}>
        <View style={styles.receiptContent}>
          <Text style={styles.merchantName}>Test Business</Text>
          <Text style={styles.receiptTitle}>PAYMENT RECEIPT</Text>

          <View style={styles.divider} />

          <View style={styles.receiptRow}>
            <Text style={styles.label}>Transaction ID:</Text>
            <Text style={styles.value}>{receipt.transactionId}</Text>
          </View>

          <View style={styles.receiptRow}>
            <Text style={styles.label}>Amount:</Text>
            <Text style={styles.value}>
              {receipt.amount} {receipt.currency}
            </Text>
          </View>

          <View style={styles.receiptRow}>
            <Text style={styles.label}>Payment Method:</Text>
            <Text style={styles.value}>Card</Text>
          </View>

          <View style={styles.receiptRow}>
            <Text style={styles.label}>Status:</Text>
            <Text style={[styles.value, styles.status]}>Completed</Text>
          </View>

          <View style={styles.receiptRow}>
            <Text style={styles.label}>Date:</Text>
            <Text style={styles.value}>
              {new Date(receipt.timestamp).toLocaleString()}
            </Text>
          </View>

          <View style={styles.divider} />

          <Text style={styles.thankYou}>Thank you for your payment!</Text>

          <TouchableOpacity style={styles.newTransactionButton} onPress={handleNewTransaction}>
            <Text style={styles.newTransactionButtonText}>New Transaction</Text>
          </TouchableOpacity>
        </View>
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
  receipt: {
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  receiptContent: {
    padding: 24,
    alignItems: 'center',
  },
  merchantName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  receiptTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1976D2',
    marginBottom: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#ddd',
    width: '100%',
    marginVertical: 16,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 8,
  },
  label: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  value: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  status: {
    textTransform: 'uppercase',
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  thankYou: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  newTransactionButton: {
    backgroundColor: '#1976D2',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginTop: 20,
  },
  newTransactionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ReceiptScreen;

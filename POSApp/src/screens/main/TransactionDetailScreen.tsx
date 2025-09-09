import React from 'react';
import {View, Text, StyleSheet, ScrollView} from 'react-native';
import {RouteProp} from '@react-navigation/native';
import {MainStackParamList} from '../../navigation/MainNavigator';

type TransactionDetailScreenRouteProp = RouteProp<MainStackParamList, 'TransactionDetail'>;

interface TransactionDetailScreenProps {
  route: TransactionDetailScreenRouteProp;
}

const TransactionDetailScreen: React.FC<TransactionDetailScreenProps> = ({route}) => {
  const {transactionId} = route.params;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Transaction Details</Text>
        <Text style={styles.transactionId}>{transactionId}</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.placeholderText}>
          Transaction details will be displayed here.
        </Text>
        <Text style={styles.placeholderSubtext}>
          This feature is under development.
        </Text>
      </View>
    </ScrollView>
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
    marginBottom: 4,
  },
  transactionId: {
    fontSize: 16,
    color: '#E3F2FD',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  placeholderText: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
  },
  placeholderSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});

export default TransactionDetailScreen;

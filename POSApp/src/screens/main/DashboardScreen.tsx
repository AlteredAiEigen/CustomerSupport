import React, {useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';

import {RootState} from '../../store';
import LoadingScreen from '../../components/LoadingScreen';

const DashboardScreen: React.FC = () => {
  const dispatch = useDispatch();
  const {merchant} = useSelector((state: RootState) => state.auth);
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    // Here you would dispatch actions to refresh data
    setTimeout(() => setRefreshing(false), 2000);
  }, []);

  if (!merchant) {
    return <LoadingScreen message="Loading dashboard..." />;
  }

  const stats = [
    {
      title: 'Total Transactions',
      value: '1,234',
      icon: 'receipt-long',
      color: '#2196F3',
    },
    {
      title: 'Today\'s Sales',
      value: '250,000 XOF',
      icon: 'attach-money',
      color: '#4CAF50',
    },
    {
      title: 'Active Terminals',
      value: merchant.paxTerminals.filter(t => t.isActive).length.toString(),
      icon: 'point-of-sale',
      color: '#FF9800',
    },
    {
      title: 'Success Rate',
      value: '98.5%',
      icon: 'trending-up',
      color: '#9C27B0',
    },
  ];

  const recentTransactions = [
    {
      id: '1',
      transactionId: 'TXN-ABC123',
      amount: 15000,
      currency: 'XOF',
      status: 'completed',
      timestamp: '2024-01-15 14:30',
    },
    {
      id: '2',
      transactionId: 'TXN-DEF456',
      amount: 25000,
      currency: 'XOF',
      status: 'completed',
      timestamp: '2024-01-15 13:45',
    },
    {
      id: '3',
      transactionId: 'TXN-GHI789',
      amount: 5000,
      currency: 'XOF',
      status: 'failed',
      timestamp: '2024-01-15 12:20',
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return '#4CAF50';
      case 'failed':
        return '#F44336';
      case 'pending':
        return '#FF9800';
      default:
        return '#2196F3';
    }
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }>
      <View style={styles.header}>
        <Text style={styles.welcomeText}>Welcome back,</Text>
        <Text style={styles.merchantName}>{merchant.businessName}</Text>
        <Text style={styles.merchantEmail}>{merchant.email}</Text>
      </View>

      <View style={styles.statsContainer}>
        {stats.map((stat, index) => (
          <View key={index} style={styles.statCard}>
            <View style={[styles.statIcon, {backgroundColor: stat.color}]}>
              <Icon name={stat.icon as any} size={24} color="#fff" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statTitle}>{stat.title}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <TouchableOpacity>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        {recentTransactions.map((transaction) => (
          <View key={transaction.id} style={styles.transactionCard}>
            <View style={styles.transactionInfo}>
              <Text style={styles.transactionId}>{transaction.transactionId}</Text>
              <Text style={styles.transactionAmount}>
                {transaction.amount.toLocaleString()} {transaction.currency}
              </Text>
              <Text style={styles.transactionTime}>{transaction.timestamp}</Text>
            </View>
            <View style={styles.transactionStatus}>
              <Text
                style={[
                  styles.statusText,
                  {color: getStatusColor(transaction.status)},
                ]}>
                {transaction.status}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>PAX Terminals</Text>
        {merchant.paxTerminals.length === 0 ? (
          <View style={styles.emptyState}>
            <Icon name="point-of-sale" size={48} color="#ccc" />
            <Text style={styles.emptyStateText}>No PAX terminals configured</Text>
            <Text style={styles.emptyStateSubtext}>
              Add a PAX terminal to start processing payments
            </Text>
          </View>
        ) : (
          merchant.paxTerminals.map((terminal) => (
            <View key={terminal.terminalId} style={styles.terminalCard}>
              <View style={styles.terminalInfo}>
                <Text style={styles.terminalId}>{terminal.terminalId}</Text>
                <Text style={styles.terminalAddress}>
                  {terminal.ipAddress}:{terminal.port}
                </Text>
              </View>
              <View style={styles.terminalStatus}>
                <View
                  style={[
                    styles.statusIndicator,
                    {backgroundColor: terminal.isActive ? '#4CAF50' : '#ccc'},
                  ]}
                />
                <Text style={styles.statusLabel}>
                  {terminal.isActive ? 'Active' : 'Inactive'}
                </Text>
              </View>
            </View>
          ))
        )}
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
    paddingTop: 40,
  },
  welcomeText: {
    fontSize: 16,
    color: '#E3F2FD',
  },
  merchantName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 4,
  },
  merchantEmail: {
    fontSize: 14,
    color: '#E3F2FD',
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
  },
  statCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 8,
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: '40%',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  statTitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  section: {
    backgroundColor: '#fff',
    margin: 16,
    marginTop: 0,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  viewAllText: {
    fontSize: 14,
    color: '#1976D2',
  },
  transactionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionId: {
    fontSize: 14,
    color: '#666',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 2,
  },
  transactionTime: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  transactionStatus: {
    alignItems: 'flex-end',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  terminalCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  terminalInfo: {
    flex: 1,
  },
  terminalId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  terminalAddress: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  terminalStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusLabel: {
    fontSize: 12,
    color: '#666',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default DashboardScreen;

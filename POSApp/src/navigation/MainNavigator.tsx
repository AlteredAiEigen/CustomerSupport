import React from 'react';
import {createStackNavigator} from '@react-navigation/stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialIcons';

import DashboardScreen from '../screens/main/DashboardScreen';
import POSScreen from '../screens/main/POSScreen';
import TransactionsScreen from '../screens/main/TransactionsScreen';
import SettingsScreen from '../screens/main/SettingsScreen';
import TransactionDetailScreen from '../screens/main/TransactionDetailScreen';
import ReceiptScreen from '../screens/main/ReceiptScreen';

export type MainStackParamList = {
  MainTabs: undefined;
  TransactionDetail: {transactionId: string};
  Receipt: {transaction: any; receipt: any};
};

export type MainTabParamList = {
  Dashboard: undefined;
  POS: undefined;
  Transactions: undefined;
  Settings: undefined;
};

const Stack = createStackNavigator<MainStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const MainTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        tabBarIcon: ({focused, color, size}) => {
          let iconName: string;

          switch (route.name) {
            case 'Dashboard':
              iconName = 'dashboard';
              break;
            case 'POS':
              iconName = 'point-of-sale';
              break;
            case 'Transactions':
              iconName = 'receipt-long';
              break;
            case 'Settings':
              iconName = 'settings';
              break;
            default:
              iconName = 'circle';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#1976D2',
        tabBarInactiveTintColor: 'gray',
        headerStyle: {
          backgroundColor: '#1976D2',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      })}>
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{title: 'Dashboard'}}
      />
      <Tab.Screen
        name="POS"
        component={POSScreen}
        options={{title: 'Point of Sale'}}
      />
      <Tab.Screen
        name="Transactions"
        component={TransactionsScreen}
        options={{title: 'Transactions'}}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{title: 'Settings'}}
      />
    </Tab.Navigator>
  );
};

const MainNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#1976D2',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}>
      <Stack.Screen
        name="MainTabs"
        component={MainTabs}
        options={{headerShown: false}}
      />
      <Stack.Screen
        name="TransactionDetail"
        component={TransactionDetailScreen}
        options={{title: 'Transaction Details'}}
      />
      <Stack.Screen
        name="Receipt"
        component={ReceiptScreen}
        options={{title: 'Receipt'}}
      />
    </Stack.Navigator>
  );
};

export default MainNavigator;

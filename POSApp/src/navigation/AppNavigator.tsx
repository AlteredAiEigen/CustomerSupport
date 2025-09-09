import React from 'react';
import {createStackNavigator} from '@react-navigation/stack';
import {useSelector} from 'react-redux';

import {RootState} from '../store';
import LoginScreen from '../screens/auth/LoginScreen';
import POSScreen from '../screens/payment/POSScreen';
import ReceiptScreen from '../screens/payment/ReceiptScreen';
import LoadingScreen from '../components/LoadingScreen';

const Stack = createStackNavigator();

const AppNavigator: React.FC = () => {
  const {isAuthenticated, loading} = useSelector((state: RootState) => state.auth);

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {!isAuthenticated ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        <>
          <Stack.Screen name="POS" component={POSScreen} />
          <Stack.Screen name="Receipt" component={ReceiptScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;

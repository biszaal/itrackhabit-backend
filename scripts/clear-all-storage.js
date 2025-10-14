/**
 * Clear All Storage Script
 * Run this in your app to clear ALL AsyncStorage keys
 */

// ADD THIS TO YOUR APP TEMPORARILY
// Put this in your LoginScreen or a temporary button

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

export const clearAllStorage = async () => {
  try {
    console.log('🗑️ Clearing ALL AsyncStorage...');

    // Get all keys
    const keys = await AsyncStorage.getAllKeys();
    console.log('📦 Found keys:', keys);

    // Clear all
    await AsyncStorage.clear();

    console.log('✅ ALL AsyncStorage cleared!');
    console.log('🔄 Please close and restart the app');

    Alert.alert(
      'Storage Cleared',
      'All cached data has been cleared. Please close and restart the app.',
      [{ text: 'OK' }]
    );
  } catch (error) {
    console.error('❌ Error clearing storage:', error);
  }
};

// To use: Add a button in your app temporarily
// <Button title="Clear Storage" onPress={clearAllStorage} />

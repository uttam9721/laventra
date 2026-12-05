import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
export const STORAGE_KEYS = {
    APP_STATE: 'saath_app_state_v1',
    AUTH_SESSION: 'saath_secure_auth_session_v1',
};
export async function setSecureItem(key, value) {
    if (Platform.OS === 'web') {
        await AsyncStorage.setItem(key, value);
        return;
    }
    await SecureStore.setItemAsync(key, value);
}
export async function getSecureItem(key) {
    if (Platform.OS === 'web') {
        return AsyncStorage.getItem(key);
    }
    return SecureStore.getItemAsync(key);
}
export async function deleteSecureItem(key) {
    if (Platform.OS === 'web') {
        await AsyncStorage.removeItem(key);
        return;
    }
    await SecureStore.deleteItemAsync(key);
}

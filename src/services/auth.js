import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const PIN_KEY = 'healthvault_user_pin';

export const hasPin = async () => {
    const pin = await SecureStore.getItemAsync(PIN_KEY);
    return !!pin;
};

export const setPin = async (pin) => {
    // storing as plain text in SecureStore is "safe enough" for this level,
    // but ideally we'd hash it. SecureStore itself is encrypted.
    await SecureStore.setItemAsync(PIN_KEY, pin);
};

export const validatePin = async (inputPin) => {
    const storedPin = await SecureStore.getItemAsync(PIN_KEY);
    return storedPin === inputPin;
};

export const authenticateBiometric = async () => {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();

    if (!hasHardware || !isEnrolled) return false;

    const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock VitalKeep',
        fallbackLabel: 'Use PIN',
        disableDeviceFallback: true, // we want our own PIN screen if bio fails
    });

    return result.success;
};

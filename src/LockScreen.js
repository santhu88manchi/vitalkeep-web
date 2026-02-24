import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    SafeAreaView,
    TextInput,
    Alert,
} from 'react-native';
import { authenticateBiometric, validatePin, hasPin, setPin } from './services/auth';

export default function LockScreen({ onUnlock }) {
    const [pin, setPinValue] = useState('');
    const [status, setStatus] = useState('loading'); // loading, setup, locked
    const [confirmPin, setConfirmPin] = useState(null); // for setup mode
    const [error, setError] = useState('');

    useEffect(() => {
        checkPinStatus();
    }, []);

    const checkPinStatus = async () => {
        const exists = await hasPin();
        if (exists) {
            setStatus('locked');
            // Auto-trigger biometrics if available
            tryBiometric();
        } else {
            setStatus('setup');
        }
    };

    const tryBiometric = async () => {
        const success = await authenticateBiometric();
        if (success) {
            onUnlock();
        }
    };

    const handlePinInput = async (value) => {
        // Basic PIN input logic
        if (value === 'DEL') {
            setPinValue(prev => prev.slice(0, -1));
            setError('');
            return;
        }

        // Limit to 4-6 chars usually, let's say 4 for simplicity
        if (pin.length >= 4) return;

        const newPin = pin + value;
        setPinValue(newPin);

        if (newPin.length === 4) {
            // Process complete PIN
            if (status === 'locked') {
                const isValid = await validatePin(newPin);
                if (isValid) {
                    onUnlock();
                } else {
                    setError('Incorrect PIN');
                    setPinValue('');
                    // Optional: shake animation
                }
            } else if (status === 'setup') {
                if (!confirmPin) {
                    setConfirmPin(newPin);
                    setPinValue('');
                    setError('Confirm your PIN');
                } else {
                    if (newPin === confirmPin) {
                        await setPin(newPin);
                        Alert.alert('Success', 'PIN Set Successfully!', [
                            { text: 'OK', onPress: () => onUnlock() }
                        ]);
                    } else {
                        setError('PINs do not match. Try again.');
                        setConfirmPin(null);
                        setPinValue('');
                    }
                }
            }
        }
    };

    const renderKeypad = () => {
        const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Bio', '0', 'DEL'];

        return (
            <View style={styles.keypad}>
                {keys.map(key => (
                    <TouchableOpacity
                        key={key}
                        style={styles.key}
                        onPress={() => {
                            if (key === 'Bio') tryBiometric();
                            else handlePinInput(key);
                        }}
                    >
                        <Text style={styles.keyText}>{key === 'Bio' ? '👆' : key === 'DEL' ? '⌫' : key}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        );
    };

    if (status === 'loading') return <View style={styles.container} />;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <Text style={styles.title}>
                    {status === 'setup'
                        ? (confirmPin ? 'Confirm PIN' : 'Create a PIN')
                        : 'Enter PIN'}
                </Text>

                <View style={styles.pinDisplay}>
                    {[...Array(4)].map((_, i) => (
                        <View key={i} style={[
                            styles.pinDot,
                            i < pin.length ? styles.pinDotFilled : null
                        ]} />
                    ))}
                </View>

                {error ? <Text style={styles.error}>{error}</Text> : null}

                {renderKeypad()}

                {status === 'locked' && (
                    <TouchableOpacity onPress={tryBiometric} style={styles.bioLink}>
                        <Text style={styles.bioLinkText}>Use Biometrics</Text>
                    </TouchableOpacity>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#004d40',
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        width: '100%',
        maxWidth: 300,
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        color: '#fff',
        marginBottom: 40,
        fontWeight: '600',
    },
    pinDisplay: {
        flexDirection: 'row',
        gap: 20,
        marginBottom: 40,
        height: 20,
    },
    pinDot: {
        width: 16,
        height: 16,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: '#fff',
    },
    pinDotFilled: {
        backgroundColor: '#fff',
    },
    error: {
        color: '#ffcdd2',
        fontSize: 16,
        marginBottom: 20,
    },
    keypad: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 20,
        justifyContent: 'center',
    },
    key: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    keyText: {
        color: '#fff',
        fontSize: 24,
        fontWeight: '600',
    },
    bioLink: {
        marginTop: 30
    },
    bioLinkText: {
        color: '#b2dfdb',
        fontSize: 16
    }
});

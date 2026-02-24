import React, { useState, useEffect } from 'react';
import { Image, View, ActivityIndicator } from 'react-native';
import { getDecryptedImageUri } from '../services/storage';

export default function SecureImage({ source, style, resizeMode, ...props }) {
    const [decryptedUri, setDecryptedUri] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const load = async () => {
            try {
                if (!source || !source.uri) {
                    setLoading(false);
                    return;
                }

                // If it's a temp file or already decrypted (e.g. from picker), just use it
                // But if it ends in .enc, we must decrypt
                if (source.uri.endsWith('.enc')) {
                    const tempUri = await getDecryptedImageUri(source.uri);
                    if (isMounted) {
                        setDecryptedUri(tempUri);
                        setLoading(false);
                    }
                } else {
                    // Regular file
                    if (isMounted) {
                        setDecryptedUri(source.uri);
                        setLoading(false);
                    }
                }
            } catch (err) {
                console.error('SecureImage Error:', err);
                if (isMounted) setError(true);
            }
        };

        load();

        return () => { isMounted = false; };
    }, [source?.uri]);

    if (loading) {
        return (
            <View style={[style, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#eee' }]}>
                <ActivityIndicator color="#00796b" />
            </View>
        );
    }

    if (error || !decryptedUri) {
        return (
            <View style={[style, { backgroundColor: '#ccc' }]} />
        );
    }

    return (
        <Image
            {...props}
            source={{ uri: decryptedUri }}
            style={style}
            resizeMode={resizeMode}
        />
    );
}

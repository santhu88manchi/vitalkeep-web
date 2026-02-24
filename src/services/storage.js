import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { encryptData, decryptData, encryptFile, decryptFileToTemp } from './crypto';

const RECORDS_KEY = '@healthvault_records';
const IMAGES_DIR = FileSystem.documentDirectory + 'health_records/';

// Initialize storage
export const initStorage = async () => {
    const dirInfo = await FileSystem.getInfoAsync(IMAGES_DIR);
    if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(IMAGES_DIR, { intermediates: true });
    }
};

// Save a new record
export const saveRecord = async (record) => {
    try {
        const records = await loadRecords();

        // Move image to permanent storage AND ENCRYPT IT
        let savedImageUri = null;
        if (record.imageUri) {
            const fileName = `record_${Date.now()}.jpg`;
            const fileDest = IMAGES_DIR + fileName;

            // 1. Copy original to dest (temporarily)
            await FileSystem.copyAsync({
                from: record.imageUri,
                to: fileDest
            });

            // 2. Encrypt the file at dest -> dest.enc
            const encryptedPath = await encryptFile(fileDest);

            // 3. Delete the unencrypted copy at dest
            await FileSystem.deleteAsync(fileDest, { idempotent: true });

            // Store the path to the .enc file
            savedImageUri = encryptedPath;
        }

        const newRecord = {
            id: Date.now().toString(),
            title: record.title,
            doctor: record.doctor,
            date: record.date || new Date().toISOString(),
            category: record.category,
            imageUri: savedImageUri, // Points to .jpg.enc
            createdAt: new Date().toISOString(),
        };

        const updatedRecords = [newRecord, ...records];

        // ENCRYPT METADATA BEFORE SAVING
        const recordsJson = JSON.stringify(updatedRecords);
        const encryptedMetadata = await encryptData(recordsJson);

        await AsyncStorage.setItem(RECORDS_KEY, encryptedMetadata);
        return newRecord;
    } catch (error) {
        console.error('Error saving record:', error);
        throw error;
    }
};

// Load all records
export const loadRecords = async () => {
    try {
        const data = await AsyncStorage.getItem(RECORDS_KEY);
        if (!data) return [];

        // Try to decrypt. If it fails (maybe old unencrypted data?), handle gracefully or specific migration logic.
        // For now, assuming fresh start or migration handled elsewhere.
        // But let's add a check: if data starts with '[', it's unencrypted (legacy).

        if (data.startsWith('[')) {
            // Legacy unencrypted data - simplistic check
            // In a real app we might auto-migrate here.
            console.log('Detected unencrypted data');
            return JSON.parse(data);
        }

        const decryptedJson = await decryptData(data);
        return JSON.parse(decryptedJson);
    } catch (error) {
        console.error('Error loading records:', error);
        return [];
    }
};

// Helper: Get decrypted image URI for display
// Returns a temp URI that the Image component can read.
export const getDecryptedImageUri = async (encryptedUri) => {
    if (!encryptedUri) return null;
    return await decryptFileToTemp(encryptedUri);
};


// Delete record
export const deleteRecord = async (id) => {
    try {
        const records = await loadRecords();
        const recordToDelete = records.find(r => r.id === id);

        // Delete encrypted image file
        if (recordToDelete?.imageUri) {
            await FileSystem.deleteAsync(recordToDelete.imageUri, { idempotent: true });
        }

        const updatedRecords = records.filter(r => r.id !== id);

        // Re-encrypt and save
        const recordsJson = JSON.stringify(updatedRecords);
        const encryptedMetadata = await encryptData(recordsJson);

        await AsyncStorage.setItem(RECORDS_KEY, encryptedMetadata);
    } catch (error) {
        console.error('Error deleting record:', error);
        throw error;
    }
};

export const clearAllData = async () => {
    try {
        // Delete all images
        const records = await loadRecords();
        for (const record of records) {
            if (record.imageUri) {
                await FileSystem.deleteAsync(record.imageUri, { idempotent: true });
            }
        }
        // Clear storage
        await AsyncStorage.removeItem(RECORDS_KEY);
    } catch (error) {
        console.error('Error clearing data:', error);
        throw error;
    }
};

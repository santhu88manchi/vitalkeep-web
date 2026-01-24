import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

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

        // Move image to permanent storage
        let savedImageUri = null;
        if (record.imageUri) {
            const fileName = `record_${Date.now()}.jpg`;
            savedImageUri = IMAGES_DIR + fileName;
            await FileSystem.copyAsync({
                from: record.imageUri,
                to: savedImageUri
            });
        }

        const newRecord = {
            id: Date.now().toString(),
            title: record.title,
            doctor: record.doctor,
            date: record.date || new Date().toISOString(),
            category: record.category,
            imageUri: savedImageUri,
            createdAt: new Date().toISOString(),
        };

        const updatedRecords = [newRecord, ...records];
        await AsyncStorage.setItem(RECORDS_KEY, JSON.stringify(updatedRecords));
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
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('Error loading records:', error);
        return [];
    }
};

// Delete record
export const deleteRecord = async (id) => {
    try {
        const records = await loadRecords();
        const recordToDelete = records.find(r => r.id === id);

        // Delete image file
        if (recordToDelete?.imageUri) {
            await FileSystem.deleteAsync(recordToDelete.imageUri, { idempotent: true });
        }

        const updatedRecords = records.filter(r => r.id !== id);
        await AsyncStorage.setItem(RECORDS_KEY, JSON.stringify(updatedRecords));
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

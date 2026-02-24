import QuickCrypto from 'react-native-quick-crypto';
import * as SecureStore from 'expo-secure-store';
import * as FileSystem from 'expo-file-system';
import { Buffer } from 'buffer';

const MEK_STORAGE_KEY = 'healthvault_master_key';
const ALGORITHM = 'aes-256-gcm';
const AUTH_TAG_LENGTH = 16;
const IV_LENGTH = 12;

// Get or create Master Encryption Key (MEK)
const getMasterKey = async () => {
  let heavyKey = await SecureStore.getItemAsync(MEK_STORAGE_KEY);
  
  if (!heavyKey) {
    // Generate new 256-bit key
    const newKeyBuffer = QuickCrypto.randomBytes(32);
    heavyKey = newKeyBuffer.toString('base64');
    await SecureStore.setItemAsync(MEK_STORAGE_KEY, heavyKey);
  }
  
  return Buffer.from(heavyKey, 'base64');
};

/**
 * Encrypts a string or buffer.
 * Returns: IV + AuthTag + CipherText as a single base64 string
 */
export const encryptData = async (data) => {
  try {
    const key = await getMasterKey();
    const iv = QuickCrypto.randomBytes(IV_LENGTH);
    
    const cipher = QuickCrypto.createCipheriv(ALGORITHM, key, iv);
    
    let encrypted = cipher.update(data, typeof data === 'string' ? 'utf8' : undefined, 'base64');
    encrypted += cipher.final('base64');
    
    const authTag = cipher.getAuthTag();
    
    // Combine: IV (12) + Tag (16) + CipherText
    // We'll store as base64 string for easy JSON storage
    
    // Convert components to Buffers to concatenate
    const ivBuf = iv;
    const tagBuf = authTag;
    const contentBuf = Buffer.from(encrypted, 'base64');
    
    const combined = Buffer.concat([ivBuf, tagBuf, contentBuf]);
    return combined.toString('base64');
  } catch (error) {
    console.error('Encryption Failed:', error);
    throw error;
  }
};

/**
 * Decrypts a base64 string (IV+Tag+Content).
 * Returns: Utf8 string or Buffer
 */
export const decryptData = async (encryptedBase64, asBuffer = false) => {
  try {
    const key = await getMasterKey();
    const combined = Buffer.from(encryptedBase64, 'base64');
    
    // Extract parts
    const iv = combined.subarray(0, IV_LENGTH);
    const tag = combined.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
    const content = combined.subarray(IV_LENGTH + AUTH_TAG_LENGTH);
    
    const decipher = QuickCrypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    
    let decrypted = decipher.update(content, undefined, asBuffer ? undefined : 'utf8');
    decrypted += decipher.final(asBuffer ? undefined : 'utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Decryption Failed:', error);
    throw new Error('Decryption failure: Invalid Key or Corrupted Data');
  }
};

/**
 * Encrypts a file on disk.
 * Reads file -> Encrypts -> Writes to .enc file -> Deletes original? (Caller decides deletion)
 */
export const encryptFile = async (fileUri) => {
  try {
    const fileContent = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.Base64
    });
    
    // fileContent is base64 string of the image
    // we encrypt this string
    const encryptedBase64 = await encryptData(fileContent);
    
    const newPath = fileUri + '.enc';
    await FileSystem.writeAsStringAsync(newPath, encryptedBase64);
    
    return newPath;
  } catch (error) {
    console.error('File Encryption Failed:', error);
    throw error;
  }
};

/**
 * Decrypts a file on disk to a temp location.
 * Returns file URI for display.
 */
export const decryptFileToTemp = async (encFileUri) => {
  try {
    // Read the encrypted file
    const encryptedContent = await FileSystem.readAsStringAsync(encFileUri);
    
    // Decrypt (returns the original base64 string of the image)
    const decryptedBase64 = await decryptData(encryptedContent, false);
    
    // Write to temp
    const filename = encFileUri.split('/').pop().replace('.enc', '');
    const tempPath = FileSystem.cacheDirectory + filename;
    
    await FileSystem.writeAsStringAsync(tempPath, decryptedBase64, {
      encoding: FileSystem.EncodingType.Base64
    });
    
    return tempPath;
  } catch (error) {
    console.error('File Decryption To Temp Failed:', error);
    // Return a placeholder or null?
    return null;
  }
};

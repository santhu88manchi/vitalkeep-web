# VitalKeep 🏥🔒

> Your offline-first personal health record locker

A secure, private Android/iOS app to store prescriptions, lab reports, and vaccination certificates locally on your device.

## ✨ Features (Phase 1)

- 🔒 **Secure Lock Screen** - PIN/Biometric protection on launch
- 🛡️ **AES-256 Encryption** - All data encrypted at rest (images + metadata)
- 📸 **Scan Documents** - Capture prescriptions & reports with camera
- 📂 **Smart Categories** - Prescriptions, Lab Reports, Vaccines, Bills
- 🔍 **Filter & Search** - Quickly find records (e.g., "Fever" or "Apollo")

## 📸 Screenshots

| Lock Screen | Dashboard | Add Record | View Details |
|-------------|-----------|------------|--------------|
| PIN / FaceID | Encrypted List | Secure Capture | Decrypted View |

## 🚀 Quick Start

### Development

Since we use native modules for encryption (`react-native-quick-crypto`), you must use a **Development Build**.

```bash
# Install dependencies
npm install

# Run on Android (creates development build)
npx expo run:android

# Run on iOS (creates development build)
npx expo run:ios
```

### Build Production APK/IPA

```bash
# Login to Expo
npx eas-cli login

# Build
npx eas-cli build -p android --profile production
```

## 📁 Project Structure

```
vitalkeep/
├── App.js                     # Main app (LockScreen + Content)
├── app.json                   # Expo config
├── src/
│   ├── LockScreen.js          # PIN & Biometric UI
│   ├── components/
│   │   └── SecureImage.js     # Decrypts images on-the-fly
│   └── services/
│       ├── auth.js            # PIN & Biometrics logic
│       ├── crypto.js          # AES-256-GCM Encryption
│       └── storage.js         # Encrypted File System storage
└── assets/                    # Icons
```

## 🔒 Privacy Architecture

- **Encryption**: AES-256-GCM for all files and database.
- **Key Management**: Keys stored in Android Keystore / iOS Keychain.
- **No Cloud Uploads**: All data stays on your phone.
- **App-Private Storage**: Images are stored in internal storage.
- **No Analytics**: Zero tracking.

## 📄 License

MIT License

---

Made with ❤️ for privacy-conscious users

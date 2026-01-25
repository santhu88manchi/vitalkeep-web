# VitalKeep 🏥🔒

> Your offline-first personal health record locker

A secure, private Android app to store prescriptions, lab reports, and vaccination certificates locally on your device.

## ✨ Features

- 📸 **Scan Documents** - Capture prescriptions & reports with camera
- 📂 **Smart Categories** - Prescriptions, Lab Reports, Vaccines, Bills
- 🔒 **100% Offline** - Images securely stored in app-private directory
- 🔍 **Filter & Search** - Quickly find records (e.g., "Fever" or "Apollo")

## 📸 Screenshots

| Dashboard | Add Record | View Details |
|-----------|------------|--------------|
| List of all records | Camera/Gallery | Zoomable image |

## 🚀 Quick Start

### Development

```bash
npm install
npx expo start
```

### Build APK

```bash
# Login to Expo
npx eas-cli login

# Initialize project
npx eas-cli init

# Build APK
npx eas-cli build -p android --profile preview
```

## 📁 Project Structure

```
vitalkeep/
├── App.js                     # Main app (List, Camera, Viewer)
├── app.json                   # Expo config (Permissions)
├── eas.json                   # Build config
├── src/
│   └── services/
│       ├── storage.js         # Local file system storage
│       └── encryption.js      # (Optional) Future encryption
└── assets/                    # Icons
```

## 🔒 Privacy

- **No Cloud Uploads**: All data stays on your phone
- **App-Private Storage**: Images are stored in internal storage
- **No Analytics**: Zero tracking

## 📄 License

MIT License

---

Made with ❤️ for privacy-conscious users

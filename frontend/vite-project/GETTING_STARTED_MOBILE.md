# 🚀 Getting Started with PowerLink Mobile App

Your PowerLink application has been successfully converted to a Capacitor mobile app. Here's how to get started.

## Quick Start (5 minutes)

### 1. Install Dependencies
```bash
cd frontend/vite-project
npm install
```

### 2. Build the App
```bash
npm run build
```

### 3. Add Mobile Platforms

**For Android:**
```bash
npx cap add android
```

**For iOS (macOS only):**
```bash
npx cap add ios
```

### 4. Open in Your IDE

**Android Studio:**
```bash
npm run cap:android
```

**Xcode:**
```bash
npm run cap:ios
```

That's it! Your app is ready to run on mobile devices.

## What Changed?

### ✅ Router
- Changed to `HashRouter` for mobile compatibility
- Routes now use `/#/dashboard` format

### ✅ Navigation
- Uses React Router's `navigate()` instead of `window.location`
- Smoother transitions, no page reloads

### ✅ Mobile Features
- Status bar customization
- Back button handling
- Safe area support for notched devices
- Touch-optimized UI

### ✅ API Handling
- Smart URL detection for emulators vs devices
- Android emulator: `10.0.2.2`
- iOS simulator: `localhost`
- Physical devices: Your backend URL

## File Structure

```
frontend/vite-project/
├── capacitor.config.ts          # Capacitor configuration
├── src/
│   ├── utils/
│   │   ├── capacitorInit.js     # Mobile initialization
│   │   └── apiConfig.js         # Smart API URL handling
│   ├── styles/
│   │   └── mobile.css           # Mobile optimizations
│   ├── App.jsx                  # Updated with HashRouter
│   ├── Auth/Login.jsx           # Updated with navigate()
│   └── main.jsx                 # Capacitor initialization
├── MOBILE_CONVERSION_SUMMARY.md # What was changed
├── MOBILE_APP_README.md         # Detailed guide
├── CAPACITOR_SETUP.md           # Setup & troubleshooting
└── MOBILE_SETUP_CHECKLIST.md    # Setup checklist
```

## Environment Setup

### Update Backend URL
Edit `.env` in `frontend/vite-project/`:
```
VITE_API_URL=http://your-backend-url:5000
```

### For Local Development
- **Android Emulator**: `http://10.0.2.2:5000`
- **iOS Simulator**: `http://localhost:5000`
- **Physical Device**: Your actual backend URL

## Development Workflow

### Web Development
```bash
npm run dev
```
Visit `http://localhost:5173`

### Mobile Development
```bash
npm run build
npx cap sync
```
Then run in Android Studio or Xcode

### After Code Changes
```bash
npm run build
npx cap sync android  # or ios
```

## Testing

### On Web
```bash
npm run dev
```

### On Android Emulator
1. Open Android Studio
2. Start emulator
3. Run: `npm run cap:android`
4. Select emulator in Android Studio
5. Click Run

### On iOS Simulator
1. Open Xcode
2. Start simulator
3. Run: `npm run cap:ios`
4. Click Play button in Xcode

### On Physical Device
1. Connect device via USB
2. Enable developer mode
3. Run: `npm run cap:android` or `npm run cap:ios`
4. Select device in IDE

## Common Issues

### Blank White Screen After Login
```
✓ Check API URL in .env
✓ Verify backend is running
✓ Check browser console for errors
✓ Ensure CORS is enabled on backend
```

### Android Emulator Can't Connect
```
✓ Use 10.0.2.2 instead of localhost
✓ Check emulator has internet access
✓ Restart emulator
```

### iOS Simulator Issues
```
✓ Use localhost for local backend
✓ Clear Xcode cache
✓ Rebuild project
```

## Available Commands

```bash
npm run dev              # Web development
npm run build            # Build web app
npm run cap:build        # Build and sync
npm run cap:android      # Build and open Android Studio
npm run cap:ios          # Build and open Xcode
```

## Documentation

- **Quick Start**: This file
- **Detailed Setup**: `CAPACITOR_SETUP.md`
- **Full Guide**: `MOBILE_APP_README.md`
- **What Changed**: `MOBILE_CONVERSION_SUMMARY.md`
- **Setup Checklist**: `MOBILE_SETUP_CHECKLIST.md`

## Next Steps

1. ✅ Install dependencies: `npm install`
2. ✅ Build app: `npm run build`
3. ✅ Add platforms: `npx cap add android` (and/or ios)
4. ✅ Open IDE: `npm run cap:android` (or ios)
5. ✅ Test on device/emulator
6. ✅ Deploy to app stores

## Need Help?

1. Check the troubleshooting section in `CAPACITOR_SETUP.md`
2. Review `MOBILE_APP_README.md` for detailed info
3. Visit [Capacitor Docs](https://capacitorjs.com/docs)
4. Check [Android Studio Docs](https://developer.android.com/studio)
5. Check [Xcode Docs](https://developer.apple.com/xcode/)

## System Requirements

### Minimum
- Node.js 16+
- npm 8+

### For Android
- Android Studio
- Android SDK API 24+
- Java Development Kit 11+

### For iOS (macOS only)
- Xcode 13+
- iOS 13.0+
- CocoaPods

---

**You're all set!** 🎉

Start with: `npm install && npm run build && npx cap add android`

Then: `npm run cap:android` to open Android Studio

Or: `npm run cap:ios` to open Xcode (macOS only)

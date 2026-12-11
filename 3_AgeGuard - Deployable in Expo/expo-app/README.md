# AgeGuard — Expo Go Mobile App (`expo-app/`)

Expo SDK 58 / React Native implementation of **AgeGuard**, preserving the complete UI/UX, color system, typography, plain-language copy, confirmation dialogs, undo system, and 6-screen flow from the web preview.

## Prerequisites

- **Node.js** 18+ and **npm**
- **Expo Go** installed on your iOS or Android device (supporting **Expo SDK 58**)

## Running Locally in Expo Go

From the extracted repository root:

```bash
cd expo-app
npm install
npx expo start
```

Or from the root directory:

```bash
npm run expo:install
npm run expo:start
```

Then:
- **Android**: Open **Expo Go** and scan the QR code shown in your terminal.
- **iOS**: Open the **Camera** app and scan the QR code to launch inside **Expo Go**.
- **Tunnel option** (if your phone and computer are on different Wi-Fi networks): `npx expo start --tunnel`

## Demo Parent Credentials

- **Email / Username**: `sarah.jenkins@example.com` (or `sarah.jenkins`)
- **Password**: `guardian2025`
- **4-Digit Parent Backup PIN**: `2580`

## What Works in Standard Expo Go

- All 6 screens (**Parent Dashboard**, **Child Profiles**, **Activity History**, **Content Warning**, **Parent Login**, **Parent Settings**) with smooth transitions and safe-area handling.
- Persistent family profiles, rules, preferences, and activity logs (`@react-native-async-storage/async-storage`) plus secure credential/auth storage (`expo-secure-store`).
- Biometric authentication (`expo-local-authentication`) and tactile feedback (`expo-haptics`), with a simulator-friendly fallback modal when biometric hardware isn't enrolled.
- Confirmation dialogs (`ConfirmDialog`) and 6.5-second reversible `Undo` toast notifications across settings, rules, requests, and profiles.
- Activity CSV & safety summary JSON export (`expo-file-system` + `expo-sharing`).

## Native Dev-Build Limitations (Beyond Expo Go Sandbox)

Standard **Expo Go** runs inside a managed sandbox and does not include system-level VPN, DNS resolver, MDM/Screen Time, or Accessibility Service extensions. Therefore:
- Live activity feeds, content safety checks, and device lock/pause toggles operate on **local persisted app state** inside Expo Go rather than blocking traffic in third-party apps across iOS/Android.
- Enforcing OS-wide DNS/VPN filtering, app-store restrictions, or kiosk locking requires ejecting/prebuilding (`npx expo prebuild` / EAS Build) with native iOS NetworkExtension / FamilyControls or Android VpnService / DevicePolicyManager modules.

# AgeGuard — Expo Go Mobile App (`expo-app/`)

Expo SDK 58 / React Native implementation of **AgeGuard**, preserving the complete UI/UX, color system, typography, plain-language copy, confirmation dialogs, and 6.5-second undo system alongside the web preview.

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

## Implemented Screens & Local Features (Stages 1–4)

- **10+ Connected Screens**: Brand Splash, Initial Loading, Device Role Selection (Parent vs. Child), 3-Step Onboarding, Parent Login, Parent Sign Up (with Local Simulated 6-Digit Phone OTP), Parent Home Dashboard, Child Profiles & Rules, Activity History, Content Warning, Parent Settings, and Paired Child Mode Dashboard.
- **100% Frontend Local Simulation Mode**:
  - **Simulated 6-Digit Phone OTP** (`src/services/phoneVerification.ts`): Generates and displays a local 6-digit verification code with 2-minute expiry, 60-second resend countdown, validation for incomplete/incorrect/expired codes, and an optional `"Create Local Account (Phone Unverified)"` path. (`VITE_API_URL` and `EXPO_PUBLIC_API_URL` remain unconfigured by default.)
  - **Child Profile & Photo Setup**: Create/edit/delete child profiles with camera-roll photo picker (`expo-image-picker`), age input (3–18) with recommended age-tier matching, and optional gender selection saved in `@react-native-async-storage/async-storage`.
  - **QR Code Generation & Camera Scanning**: Parent Mode generates real QR codes (`qrcode` + `react-native-svg`) with temporary pairing tokens; Child Mode scans via `expo-camera` (`CameraView`) with validation for invalid, expired, or already-used codes, plus a single-device manual/quick-test fallback.
  - **Protected Child Mode & Live Parent Sync**: Paired child devices reflect live local Parent controls (Instant Lock, Pause Internet, Bedtime Mode, Screen Time & Extra Time, Guardrails, and Saved Rules), allow testing app/website access, and send live pending permission requests back to Parent Mode. Parent Dashboard cards display live paired-device badges, daily time limits, and active extra-time grants.
- **Reversible Actions & Confirmation Dialogs**:
  - Confirmation dialogs (`ConfirmDialog`) before deleting profiles/activities/rules, disconnecting a paired child device or all devices, toggling family locks, or approving/blocking pending requests (plus Parent PIN prompt when Protect Settings is enabled).
  - Auto-fading Toast notifications with 6.5-second `Undo` support across profiles, paired devices, settings, rules, and activity decisions.
- **Local Storage, Biometrics & Export**:
  - Persistent app state via `AsyncStorage`, auth/PIN storage via `expo-secure-store`, Face ID / Fingerprint support via `expo-local-authentication` (with simulator fallback), tactile feedback via `expo-haptics`, and CSV/JSON export via `expo-file-system` + `expo-sharing`.

## Local Simulation & Native Dev-Build Boundaries

- **Single-Device Local Prototype**: Without a configured backend API server, Phone OTP verification is simulated locally (not real SMS), and Parent/Child pairing & rule synchronization share local `AsyncStorage` state on the same device rather than pushing remotely between two separate physical phones.
- **Expo Go Sandbox Limits**: Standard **Expo Go** does not include system-level VPN, DNS resolver, MDM/Screen Time, or Accessibility Service extensions. Activity logs, content safety checks, and lock toggles operate on local app state inside Expo Go. Enforcing OS-wide blocking across third-party apps requires a native Dev Build (`npx expo prebuild` / EAS Build) with platform extensions.

# AgeGuard – Family Digital Safety

**AgeGuard** is a family digital safety application developed to provide a web preview and a mobile application experience.

This repository contains two application environments:

- **Web Preview** – Built with Vite, React, and TypeScript.
- **Mobile Application** – Built with React Native and Expo SDK 58, located in the `expo-app/` directory.

## Project Structure

```text
AgeGuard/
├── expo-app/       # React Native mobile application
├── src/            # Web application source files
├── public/         # Public web assets
├── package.json    # Web application dependencies and scripts
└── README.md
```

## Getting Started

Make sure you have **Node.js** and **npm** installed before proceeding.

### 1. Mobile Application (Expo Go)

Navigate to the mobile application directory:

```bash
cd expo-app
```

Install the dependencies:

```bash
npm install
```

Start the Expo development server:

```bash
npx expo start
```

Scan the generated QR code using **Expo Go** on your iOS or Android device.

Alternatively, you can run the mobile application from the repository root using:

```bash
npm run expo:install
npm run expo:start
```

For additional information, refer to `expo-app/README.md`.

### 2. Web Preview

Install the project dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal to view the web application.

## Technologies Used

| Component | Technologies |
|---|---|
| Web Preview | Vite, React, TypeScript |
| Mobile Application | React Native, Expo SDK 58 |
| Package Management | npm |

## Development Notes

- The web preview and mobile application are maintained in separate environments.
- Run installation commands in the appropriate project directory.
- Refer to the individual project instructions when setting up either application.

---

*AgeGuard – Family Digital Safety*

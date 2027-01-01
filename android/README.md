# Zoya AI Assistant — Native Android APK

This folder contains the complete native Kotlin Android project wrapping **Zoya AI Assistant** with OS-level voice controls:

## Features Enabled in the Android APK
1. **Flashlight On/Off** — Uses Android `CameraManager.setTorchMode`.
2. **Open Installed Apps by Voice** — Uses Android `PackageManager` (`WhatsApp`, `YouTube`, `Instagram`, `Camera`, `Settings`, `Chrome`, `Maps`, `Spotify`, `Phone`, etc.).
3. **Wi-Fi Control** — Uses `WifiManager` on Android < 10 and opens Android's native Wi-Fi Quick Panel (`Settings.Panel.ACTION_WIFI`) on Android 10+.
4. **Mobile Internet Control** — Opens Android's native Internet Connectivity Quick Panel (`Settings.Panel.ACTION_INTERNET_CONNECTIVITY`) so you can toggle Mobile Data right from voice command (Android OS restricts silent cellular toggles by third-party apps).
5. **Native Phone Contacts + Hands-Free Calling** — Uses `READ_CONTACTS` (`ContactsContract`) + `CALL_PHONE` (`Intent.ACTION_CALL`) to dial contacts immediately just by speaking their name, plus `ANSWER_PHONE_CALLS` (`TelecomManager`) & `IncomingCallReceiver` for voice *"Answer"* / *"Cut kar"*.

## How to Build the `.apk` File
### Option A: 1-Click Cloud Build via GitHub Actions (No PC Required)
1. Push/Export this project to GitHub (or upload `android/` + `.github/workflows/build-apk.yml`).
2. Open the **Actions** tab in your GitHub repository -> Run **Build Zoya Android APK**.
3. Download **Zoya-AI-Assistant-APK** (`.apk`) directly onto your Android phone and install it!

### Option B: Local Build with Android Studio / Gradle
```bash
cd android
gradle assembleDebug
```
The output APK will be generated at:
`android/app/build/outputs/apk/debug/app-debug.apk`

> **Server Note:** `GEMINI_API_KEY` stays strictly on the Zoya backend server (`BuildConfig.ZOYA_SERVER_URL`). Before publishing your Zoya server, verify `ZOYA_SERVER_URL` in `android/app/build.gradle.kts` points to your live HTTPS Zoya URL.

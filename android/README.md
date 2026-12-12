# SpeakWord for Android (native)

The native Android version of the Bible read-aloud app — this is where the
truly forceful behavior lives.

## What the native app can do that the web version can't

- ⏰ **Exact alarms** (`AlarmManager.setExactAndAllowWhileIdle`) — fires even
  in Doze mode, plus **full-screen intent** notifications that take over the
  screen the moment your scheduled time hits
- 🔒 **Screen pinning** (`startLockTask()`) — during a session the app pins
  itself; leaving requires the system unpin gesture
- ⛔ **Back button blocked** during sessions
- 🔁 **Reboots don't save you** — a boot receiver reschedules all alarms after
  restart
- 🛡️ **Uninstall protection** — device admin activation (Settings prompt) makes
  the app impossible to uninstall until the admin is deactivated first
- ☀️ Screen turns on and stays bright for the forced session (`showWhenLocked`,
  `turnScreenOn`)

## Session flow (same as web)

1. Photo of the verse in your **physical Bible** (system camera, saved to cache)
2. "No Bible on me" checkbox unlocks on-screen reading
3. Read **out loud** — `SpeechRecognizer` follows word-by-word (80% threshold,
   fuzzy matching); honor timer fallback if mic/speech is denied
4. One comprehension question — wrong answers send you back
5. Streak, total, and per-time completion tracked locally

## Build it

1. Install [Android Studio](https://developer.android.com/studio)
2. Open this `speakword-android` folder (Gradle sync runs automatically)
3. Run on a device (camera + mic required) — `Run ▶`

No external dependencies beyond AndroidX.

## Honest limits on Android

- Full-screen intent launch can be disabled by the user in notification
  settings; without it you get a heads-up notification instead
- Screen pinning without device-owner shows a system consent dialog; the user
  can unpin with the back+recents gesture (true silent kiosk needs device
  owner provisioning via adb or MDM)
- Exact alarms on Android 14+ need the "Alarms & reminders" special permission
  (Settings → Apps → SpeakWord → Alarms & reminders)
- iOS: this level of control is impossible — Apple does not allow it

## Project structure

```
app/src/main/java/com/speakword/app/
├── MainActivity.kt      onboarding: questions, warning, time picker
├── HomeActivity.kt      streaks, next session, friends leaderboard, admin
├── SessionActivity.kt   the enforcement: photo → read-aloud → quiz
├── Verses.kt            10 KJV verses + comprehension questions
├── Prefs.kt             local storage (setup, streaks, friends, completions)
├── Scheduler.kt         exact alarm scheduling
├── AlarmReceiver.kt     fires the full-screen forced session
├── BootReceiver.kt      reschedules after reboot
└── AdminReceiver.kt     device admin for uninstall protection
```

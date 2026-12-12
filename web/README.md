# SpeakWord — Bible Read-Aloud App

A Bible habit app that **forces you to read verses out loud**. You sign up,
answer two honesty questions, accept a warning, and set your daily reading
times. At those times the app takes over the screen and doesn't release you
until you've proven you read the Word.

## How a session works

1. **Physical Bible check** — the app suggests a verse; you look it up in your
   physical Bible and **take a photo of it** as proof (camera required).
2. **No Bible?** — tick *"I don't have my physical Bible on me right now"* to
   unlock reading the verse on screen.
3. **Read aloud** — either way you must read the verse out loud; speech
   recognition follows your voice word by word (~80% match required, tolerant
   of mishearings). No skip button.
4. **Comprehension check** — one question about the verse. Wrong answers send
   you back until you get it right.

## Features

- 📝 **Sign-up questions**: "Are you consistent with reading the Bible?" and
  "Do you want to get closer to God but find yourself unable to actually do it?"
- ⚠️ **Accountability warning** before setup, so nobody is ambushed
- ⏰ **Forced sessions** at times you choose, plus an optional 🌙 night study
  session (9:30 PM) — full-screen takeover, close-tab confirmation, and a nag
  screen if you switch away and come back
- 🔥 **Daily streak**, total verses read, sessions remaining today
- 👥 **Friends leaderboard** (Duolingo-style accountability, no courses —
  honor-based streaks locally until a companion backend syncs friends)
- 📖 10 classic KJV verses (public domain), fully offline, no API keys

## Honest limitations

- A **website cannot force itself open** the way a native app can. It can go
  full-screen, beep, nag, and intercept tab-close — but only a native Android
  app (kiosk mode / screen pinning / foreground alarms) can truly block closing
  or deletion, and iOS does not allow it at all.
- Scheduled sessions only fire while the tab is open. For background alarms,
  install it as a PWA and enable notifications, or build the native wrapper.
- Friends are stored locally on your device; real friend sync needs a backend.

## Run it

```bash
cd bible-read-aloud
python3 -m http.server 8000
```

Visit http://localhost:8000 in **Chrome or Edge**, allow camera + microphone,
and optionally install it as an app (install icon in the address bar).
Speech recognition and camera access require `https://` or `localhost`.

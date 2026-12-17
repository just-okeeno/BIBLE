# Creator Hub

One place for everything you post manually across social media. No APIs, no
logins, no ban risk — **you** still crop, edit, and tap Post in each app. The
hub just keeps the whole workflow in one window.

## What it does

- 🖼️ **Media library** — upload photos and videos once; they stay on your
  device (IndexedDB). Nothing is uploaded anywhere.
- 📝 **Posts** — one post holds your caption + hashtags and all its media
- ✂️ **Built-in cropper** — drag + zoom, presets for **1:1** (feed),
  **4:5** (portrait feed), **9:16** (Stories/Reels/TikTok), **16:9** —
  save as many crop versions per image as you need
- ✅ **Per-platform checklist** — Instagram, TikTok, Facebook, WhatsApp, X,
  YouTube — tick each one off as you post so nothing gets forgotten
- 📋 **Copy caption** — caption + hashtags in one tap, paste into each app
- 🚀 **Launch row** — direct links to each platform's composer/upload page

## Run it

Open `index.html` in any modern browser — it's fully offline and needs no
server, keys, or build step. (Serving via `python3 -m http.server` also works.)

## Notes

- Data lives in that browser's IndexedDB — clearing site data erases it.
  Use the same browser/device, or back up your originals elsewhere.
- Videos are stored and previewed but not edited — do trims/edits in your
  normal editor, then upload the final file.
- The Launch tab opens the official websites; on a phone, install this page
  as a home-screen shortcut and the links will open the installed apps where
  deep links exist.

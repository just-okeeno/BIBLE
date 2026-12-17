# Creator Hub — Windows exe builder

Packages the offline Creator Hub web app into a single `CreatorHub.exe`
(Windows x64). The exe runs a tiny local server on `localhost:4173` and
opens your default browser automatically. Data stays on your machine.

## Build

```bash
npm install
npm run build
```

Output: `dist/CreatorHub.exe` (~41 MB, includes Node.js + the app).

## Notes

- The exe is unsigned, so Windows SmartScreen shows a warning —
  "More info → Run anyway".
- macOS/Linux builds: change the target in the build script
  (`node18-macos-x64`, `node18-linux-x64`).

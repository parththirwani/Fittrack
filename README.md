# FitTrack

An offline-first fitness tracking PWA built with Next.js, Zustand, and IndexedDB.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## App Icon Setup

The app uses a PWA manifest and needs icon files in `/public/`:

### Required files:
- `public/icon-192.png` — 192×192 px PNG
- `public/icon-512.png` — 512×512 px PNG
- `public/apple-touch-icon.png` — 180×180 px PNG (for iOS)
- `public/favicon.ico` — 32×32 ICO

### How to create icons:

**Option 1 — Free online tool (easiest):**
1. Go to [https://favicon.io](https://favicon.io) or [https://realfavicongenerator.net](https://realfavicongenerator.net)
2. Upload your logo image or create from text/emoji (try 🏋️ on a dark background)
3. Download the package and copy the files into `/public/`

**Option 2 — Using Figma / Canva:**
1. Create a 512×512 canvas with `#0a0a0f` background
2. Add your icon graphic (the electric lime `#c5f135` color matches the app)
3. Export as PNG at 512×512 and 192×192

**Option 3 — Using the emoji approach:**
Create a simple HTML file locally and screenshot it, or use a tool like:
```
npx pwa-asset-generator ./my-logo.png ./public --background "#0a0a0f" --padding "10%"
```

### Add to layout.tsx after creating icons:
```tsx
// In src/app/layout.tsx metadata:
icons: {
  icon: '/favicon.ico',
  apple: '/apple-touch-icon.png',
}
```

## Features

- 📓 **Diary** — Log workouts, steps, sleep, and body weight per day
- 🏋️ **Workouts** — Create and manage workout templates with exercises
- 📈 **Progress** — Charts for strength, steps, sleep, weekly volume
- 🎯 **Goal Weight** — Set a target weight and get an AI-powered prediction of when you'll reach it based on your logged weight trend
- 💾 **Offline** — All data stored locally in IndexedDB (no account needed)

## Goal Weight Prediction

The prediction uses **linear regression** on your logged body weight history:
- Needs at least 2 data points (5+ for better accuracy)
- Uses last 30 days of data preferentially for more relevant trend
- Shows projected date, weekly rate, and confidence level
- Displays a dashed projection line on the body weight chart

## Bug Fixes in this version

- Fixed typo in `removeSet` store action (`diaryEntre` → `diaryEntries`)
- Added `UserSettings` store with persistent IndexedDB storage (DB version bumped to 2)
- Goal weight persists across sessions

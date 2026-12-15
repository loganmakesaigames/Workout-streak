# Workout streak

A black, phone-first workout tracker. Check off each exercise, and finishing all of them adds a day to your streak. Use + and − to raise your reps as you get stronger.

**Live app:** https://loganmakesaigames.github.io/workout-streak/

## Install on iPhone

1. Open the link above in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it from the flame icon. It runs full-screen and works offline.

## How the streak works

- Each day you finish every exercise counts as one streak day.
- Rest days don't break the streak. Hit your weekly goal (3 workouts by default, set in Settings) by Sunday, or it resets on Monday.

## Your data

Workouts are saved on the device, in the browser storage, and are not stored in this repo. Use **Settings → Backup** to copy a backup now and then, and **Restore** to bring it back on a new phone.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole app: layout, styles and logic |
| `manifest.webmanifest` | App name, icon and full-screen setting for the home screen |
| `sw.js` | Service worker that caches the app so it works offline |
| `icon-*.png` | Home screen icons |

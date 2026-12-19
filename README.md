# Streak

[Open Streak on your phone](https://loganmakesaigames.github.io/Workout-streak/)

A mobile workout tracker. Tap the name or the circle to log an exercise, or choose **Start workout** for one exercise at a time. The timer counts down between exercises. Change the interval in **Settings** or turn it off. You can pause, extend or skip a break. The timer keeps its deadline across reloads, but background tabs and locked phones can delay alerts.

## Appearance

In **Settings → Appearance**, choose **System**, **Light** or **Dark**. System follows your device by default. Your choice stays in this browser.

## Notifications

Under **Settings → Notifications**, turn on rest timer alerts or a daily workout reminder. Both start off. You can change the local time, send a test alert, or turn either one off. Daily reminders skip completed days. On iPhone, launch Streak from the Home Screen to request permission.

The page needs to be running for these alerts. A suspended or closed browser cannot run the timers reliably. For a separate daily alarm, use **Add to calendar** and import the file into a calendar with alerts enabled. That recurring event is independent of Streak, so it repeats even on completed days. Manage it in your calendar.

## Exercise library

Tap **Edit → Browse library** to search 207 illustrated exercises in 11 categories. Tap a tile to add it, then **Save changes**. You can also type a name with **Add exercise**. The preview updates as you type. Clear typos are corrected when you leave the name field. Tap **Undo** beside a correction or **Undo spelling** right after saving. Uncertain matches are suggestions.

Tap the picture beside a named exercise to choose any illustration without changing its name or rep history. Choose **Match automatically** to return to name matching. The library works offline and the pictures you pick are saved with your routine.

## Your flame

Tap the flame to start a sprint. Try adding a rep, checking off an exercise or starting a rest. The runner earns a stripe on the shorts at 1, 10 and 25 completed workouts. The sliders button changes the flame's colors. Sound starts off. The character, exercise sketches and app icons are drawn with SVG. The main character's eyes, arms, legs, shoes and flame crest animate independently. The app respects the device's reduced motion setting.

## Run or update

- For a quick look, open index.html in a browser. No build step or package manager is needed.
- To update the existing app, keep a copy of your data under **Settings → Backup** first. Host the contents of this folder together at the existing HTTPS address, preserving any customized config.js. Keep the fonts folder in place. The service worker caches the files for offline use after the first online visit.
- On iPhone, open the hosted address in Safari and use **Share → Add to Home Screen**. On Android, use **Install app** or **Add to Home screen** in the browser.
- Browser storage is separate across devices, sites and local files. To move workouts, use **Copy backup** in the old copy, then **Restore** in the new one. The existing workout-streak-v1 storage key and v2 backup format are retained. Color, sound and timer preferences stay on this device.

## Streak and history

Each day you finish the routine adds one to your streak. After the first week, reach your weekly goal by Sunday to carry the streak through Monday. Days off within a successful week are fine. Tap a date in **Today** or **Progress** for details. New logs keep exercise names and notes. Old logs use matching exercise names when available. **Progress** also shows your milestones and the rep history for each exercise.

## Source

- index.html and styles.css contain the layout and appearance.
- flame.js contains the original vector artwork and color palettes. The motion controller is in app.js.
- moves.js contains the exercise illustrations, categories and aliases.
- catalog.js indexes the library and handles search and spelling corrections.
- app.js handles the workout, timer, history, preferences and data.
- manifest.webmanifest, sw.js and icon files make up the installable web app.
- The supplied config.js has sign-in disabled. Google and Firebase integration remains optional. No hosted service is required for local tracking.
- Bundled fonts are DM Sans and Anton, licensed under the SIL Open Font License. Interface icons use Lucide. License files are included.

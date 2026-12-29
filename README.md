# Streak

[Open Streak on your phone](https://loganmakesaigames.github.io/Workout-streak/)

The [iPhone project and release instructions](launch/README.md) include Firebase emulator tests, native sign-in, local reminders and StoreKit. See the [store listing draft](launch/Store-listing.md). The public preview has no live subscriptions or cloud accounts.

## Phone preview

Choose **Start a new streak** and you’re in. Streak gives you a 12-character code, which is how you sign in on any device. There is no password. You stay signed in until **Settings → Sign out**, which shows the code again first. Workouts are encrypted in the browser with a key made from the code, and one encrypted copy is kept online so the code works everywhere.

Profiles made with a username and password still open under **Use a username and password** on the device that has them. Their passwords can’t be reset, so choose **Settings → Your code → Get a code** while signed in to switch to a code. Workouts from the first version of Streak on the device are brought into a new profile, with the Pro preview on so the exercise checklist stays visible. The original data stays on this device.

| Plan | Included |
| --- | --- |
| Free · $0 | One-tap check-ins, weekly goals, streak history, milestones, daily reminders, themes and backups |
| Streak Pro · $2.99 USD/month | Everything in Free, plus saved workouts, a weekly schedule, 8 templates, the exercise library, guided workouts, rest timers, set logging and progress reports |

Tap the plan name in the header to switch between Free and Pro. The preview has no payment form, charges or automatic renewal. Sign-in with Google, cloud storage and subscription payments require a [separate backend deployment](backend/README.md).

## Codes and sync

A code opens the same profile on every device. Each day keeps the version changed last, and the routine and goals do the same as a set. The plan, theme, reminders and sounds stay separate on each device. **Settings → Your code** shows the code, stops syncing or deletes the online copy. To set codes up for another copy of the site, see [the setup](backend/README.md#sync-between-devices). Without that setup, Streak uses a username and password kept on the device.

## Logging workouts

On Free, tap **Log today’s workout**. Undo the check-in if needed. Logging exercises on the same day still counts as a single workout.

In Pro, open **Workouts** to create or duplicate a routine, or customize any of the eight templates. **Plan week** assigns a saved workout to each weekday. The schedule repeats and leaves a workout in progress alone. You can switch workouts at any time. Completing two in a day still adds only one day to your streak.

Choose **Log sets** for individual reps and optional weights in pounds or kilograms. **Use last** copies your most recent session for that exercise. The **Progress** tab shows weekly totals for 4, 8 or 12 weeks. Tap a week to see its dates or a personal best to see the exercise log. Checking off an exercise without logging sets counts as one set. Free check-ins contribute to streaks only.

On Pro, tap the name or the circle to log an exercise, or choose **Start workout** for one exercise at a time. The timer counts down between exercises. Change the interval in **Settings** or turn it off. You can pause, extend or skip a break. The timer keeps its deadline across reloads, but background tabs and locked phones can delay alerts.

## Appearance

In **Settings → Appearance**, choose **System**, **Light** or **Dark**. System follows your device by default. Your choice stays in this browser.

## Notifications

Under **Settings → Notifications**, turn on rest timer alerts or a daily workout reminder. Both start off. The rest timer is part of Pro. You can change the local time, send a test alert, or turn either one off. Daily reminders skip completed days. On iPhone, launch Streak from the Home Screen to request permission.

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
- Browser storage is separate across devices, sites and local files. To move workouts, use **Copy backup** in the old copy, then **Restore** in the new one. The original workout-streak-v1 data can be copied on signup. The v2 backup format still works. Treat exported backups as private because they include workout history in plain text.

## Streak and history

Each day you finish the routine adds one to your streak. After the first week, reach your weekly goal by Sunday to carry the streak through Monday. Days off within a successful week are fine. Tap a date in **Today** or **Progress** for details. New logs keep exercise names and notes. Old logs use matching exercise names when available. **Progress** also shows your milestones and the rep history for each exercise.

## Source

- index.html and styles.css contain the layout and appearance.
- flame.js contains the original vector artwork and color palettes. The motion controller is in app.js.
- moves.js contains the exercise illustrations, categories and aliases.
- catalog.js indexes the library and handles search and spelling corrections.
- app.js handles the workout, timer, history, preferences and data.
- manifest.webmanifest, sw.js and icon files make up the installable web app.
- sync.js links preview profiles on several devices. Its rules are in backend/sync.rules.
- accounts.js handles preview and Google sign-in. The backend folder contains Firebase rules, Stripe functions and their tests.
- Bundled fonts are DM Sans and Anton, licensed under the SIL Open Font License. Interface icons use Lucide. License files are included.

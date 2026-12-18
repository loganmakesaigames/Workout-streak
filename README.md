# Workout streak

A black, phone-first workout tracker. Check off each exercise, and finishing all of them adds a day to your streak. Use + and − to raise your reps as you get stronger.

**Live app:** https://loganmakesaigames.github.io/Workout-streak/

## The flame guy

A buff cartoon flame lives at the top of the Today tab. He sleeps while your streak is at 0, cheers each exercise you check off, pumps a curl when you add a rep, jumps when the day is done, and does his own thing now and then. Tap him to poke him. His arms get a little thicker as your workout total grows.

## Install on iPhone

1. Open the link above in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it from the flame icon. It runs full-screen and works offline.

## How the streak works

- Each day you finish every exercise counts as one streak day.
- Rest days don't break the streak. Hit your weekly goal (3 workouts by default, set in Settings) by Sunday, or it resets on Monday.

## Exercise order

Exercises are always shown in the order that gets the most out of a workout: power moves first, then big leg lifts, then chest/back and shoulder presses (alternating push and pull), then small muscles like curls and raises, then core, then cardio. The type is detected from the exercise name. If it guesses wrong, change it in **Settings → Exercises**.

## Your data and Google sign-in

- Until `config.js` is filled in, workouts are saved only on the phone. Use **Settings → Backup** to keep a copy.
- With `config.js` filled in (Firebase project + Google sign-in), the app asks you to sign in with Google and saves your progress to your account in Firestore. On first sign-in, the workouts already on the phone are moved into the account.
- Sign-in uses a full-page Google redirect, because iPhone home screen apps can't finish a sign-in popup.

Firestore rules used:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{doc=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole app: layout, styles and logic |
| `config.js` | Firebase and Google sign-in settings |
| `manifest.webmanifest` | App name, icon and full-screen setting for the home screen |
| `sw.js` | Service worker that keeps the app working offline |
| `icon-*.png` | Home screen icons |

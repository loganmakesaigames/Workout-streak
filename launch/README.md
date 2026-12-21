# Streak iPhone project and test site

The GitHub Pages preview still uses local profiles. Its Free/Pro switch never grants a subscription on the server. This directory contains the separate Capacitor 8 project, client bundler and integration tests. A generated iOS project is not a signed iPhone binary. Use a Mac with compatible Xcode and an authorized team for the native build.

## Reproduce local tests

Use Node 22 or a compatible newer development version and Java 25 for this Firebase CLI. Chrome is required for the browser tests. From the repository root, in separate steps, run

```sh
cd backend/functions
npm ci
npm test
cd ../../launch
npm ci
npm test
npm run test:phone
node --test bridge.test.cjs offline.test.cjs hosting.test.cjs
npm run ios:sync
```

The rules suite clears an isolated demo project on the loopback emulators. Expected permission failures prove the rules deny invalid requests. The phone test uses Firebase's simulated Google account chooser. The bridge test supplies fixture native responses. The offline test checks both hosting paths and keeps login URLs out of the offline cache. These tests never make an App Store purchase. The last command regenerates preview assets and synchronizes the Xcode project. After a clone, run the sync step before opening the project since the generated web files are ignored.

## First cloud test

An authorized project owner can use an empty, separate Firebase test project. Enable Google Authentication, authorize the testing site hostname, register a web app and create a default Firestore database in locked production mode. Copy project.example.json to project.local.json in this directory and populate only the Firebase web configuration. Keep the other switches off initially. The build selects an allowlist of public fields. Never use server keys here.

With the Firebase CLI authorized for that project, from launch run the commands below. Run the cloud build again after any emulator or iOS preview build. A Hosting predeploy check rejects preview, native, emulator and mismatched project builds.

```sh
npm run build:cloud
npx firebase deploy --config ../backend/firebase.json --project YOUR_TEST_PROJECT --only firestore:rules,hosting
```

Use only the test site's URL. These commands replace the chosen site's published files and rules. The root GitHub profile stays local. Use sample entries and two accounts. Confirm that edits sync between devices. The first web sign-in requires internet access. The iOS app uses a persistent Firestore cache and clears it on explicit sign-out. Concurrent edits of the same day or profile can overwrite one another. Avoid changing the same workout from two devices simultaneously.

## iOS and cloud accounts

The default bundle ID is com.loganmakesaigames.streak. Check availability before registration. If it changes, align capacitor.config.json, Xcode product bundle IDs, Firebase iOS registration, Apple App ID and the backend variable STREAK_BUNDLE_ID. Register the iOS app in the same Firebase project as its web client. Place its public iOS OAuth client ID in googleIOSClientId. The build generates the reversed Google callback scheme. The app uses native Google Sign-In and AuthenticationServices to obtain credentials. Firebase JavaScript owns the single signed-in session and Firestore access. The iOS client does not initialize another native Firebase session.

Set up Apple as a Firebase provider and the web Services ID and callback if using web Apple login. Enable the Apple switch only when configured. Test returning and private-relay accounts, linking and reauthentication. In Xcode confirm signing, Sign in with Apple and In-App Purchase capabilities. Make sure the team can use these services.

```sh
npm run ios:cloud
npm run ios:open
```

Use the Debug scheme for local preview and cloud development. Notifications schedule local rest alerts and up to 45 days of daily reminders, refreshed on use. Verify permissions, background delivery, sign-out, clock changes and offline saves on hardware.

## Cloud Functions release work

The publisher manages the agreements, billing, tax and payout information. Deployment needs a billing-enabled project. Only deploy the required endpoints. Keep server credentials in Firebase Secret Manager. Set non-secret environment values in the Functions environment. Use separate production and sandbox projects.

- Use streakDeleteAccount for Google and browser account removal, plus streakDeleteAppleAccount for native Apple removal. Native revocation needs APPLE_SIGN_IN_KEY, APPLE_SIGN_IN_KEY_ID and APPLE_TEAM_ID. Apply a Firestore TTL policy to deleting.expiresAt, which guards against stale tokens for a day. Check that deletion can complete or be retried. Enable deletion after endpoint tests.
- Apple purchases use streakPurchaseAccount, streakVerifyApple and streakAppleEvents. Set APP_STORE_PRIVATE_KEY as a secret. Set APP_STORE_ISSUER_ID, APP_STORE_KEY_ID, APP_STORE_APP_ID and APP_STORE_ENV. The environment defaults to Sandbox. Only Production accepts production data. The signed data verifier uses [Apple public roots](https://www.apple.com/certificateauthority/) G2 and G3. Server access to Apple is required. Register the deployed notification URL for App Store Server Notifications V2.
- Use one Pro subscription group with a one-month US $2.99 product named BUNDLE_ID.pro.monthly, replacing BUNDLE_ID with the real identifier. The app reads localized prices. Enable store after sandbox configuration. Test renewal, grace period, refunds, cancellation, restore and switching Streak accounts in TestFlight.
- The server deliberately rejects the wrong Apple environment. Before submitting, validate how App Review sandbox transactions will be routed separately from live memberships in the submitted configuration. Do not grant production access from sandbox evidence. After deleting a Streak profile, purchases bound to the old profile require an ownership recovery process. Test this with the publisher before release.
- Keep webSales off for an Apple-only launch. If later enabling web sales, review the [Stripe notes](../backend/README.md), set STREAK_WEB_HOME to the exact test or live return URL and deploy streakDeleteWithWebBilling as well. The combined deletion service requires Stripe and Apple revocation secrets. Deletion closes matching website subscriptions. Test provider records, outstanding invoices, refunds and renewals with the provider sandbox before enabling sales.
- Verify the publisher contact and actual privacy disclosures. The sample support page needs the publisher's review, jurisdiction-specific updates and a private contact address. Set publisher, supportEmail and approvedPolicies only after review. Confirm the App Store privacy answers, SDK manifests, ratings, export compliance and all reviewer access instructions.
- Run npm run ios:release to generate the release web assets and synchronize the native project. Only a configured release build includes the release marker. Archive and upload in Xcode after device tests. Submit the first monthly product with version 1.0.

Never upload project.local.json, private keys, OAuth authorization responses, device backups or signing files. GitHub Pages cannot run the server components.

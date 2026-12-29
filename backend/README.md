# Accounts and optional Stripe billing

Start with the [current iPhone and cloud build instructions](../launch/README.md). Google and Apple users can link a second provider. With a cloud build, profile and workout listeners refresh connected devices. Subscription state is combined from separate private provider records. The instructions below only apply to optional website checkout.

The published site runs a local phone preview. These server files are source code for a separate Firebase deployment. GitHub Pages cannot run them. No live subscription, merchant account or production credential is bundled.

## Sync between devices

This is separate from cloud accounts and needs only a free Firestore database:

1. Create a Firebase project and a default Firestore database in production mode.
2. Publish [sync.rules](sync.rules) under Firestore Database → Rules. A project that also runs cloud accounts uses firestore.rules, which includes the same section.
3. In config.js, set `sync: { project: 'your-project-id' }`. The ID is public. No key or sign-in is involved.

Records are encrypted in the browser and named by a hash of the code. The rules allow fetching or saving a record only by its exact name, and never listing them. Anyone can create records, so watch the usage page. The free Spark plan needs no payment method. If it reaches a limit, sync stops until the quota resets.

Run `node --test tests/sync.test.cjs` for the merge and code tests.

## Preview and migration

The preview accepts a local username and a unique test password. The account stays in the current browser. The encrypted workout record and tab session are separate from Firebase. Make a backup from each preview account before switching the hosted site to Google. Keep a copy of the preview build available for exports. **Restore** in Google mode merges workout dates and goals. Free restores completed check-ins. Pro can also import routines and detailed logs. Backups never grant a subscription.

## Sandbox setup for the service owner

1. Use a dedicated Firebase project with [Google Authentication](https://firebase.google.com/docs/auth/web/google-signin), Firestore and Cloud Functions. Register the web app, authorize the exact front-end hostname and check the Google popup on the target device. The web client uses a Firebase Auth session and needs a connection to fetch the initial profile.
2. Review [the rules](firestore.rules) and deploy only to the dedicated project. The rules grant each verified Google user access to their own profile and workout dates. Only the server writes entitlements and customer mappings. Check the rules against two test users before releasing. Keep test data and live data in separate projects.
3. In an authorized Stripe sandbox, configure one fixed USD 2.99 monthly recurring price with a quantity of one. Enable subscription cancellation in the [customer portal](https://docs.stripe.com/customer-management/integrate-customer-portal). The app uses [hosted Checkout](https://docs.stripe.com/billing/subscriptions/build-subscriptions). It never receives card details.
4. The backend uses Node 22 in `us-central1`. From `backend/functions`, run `npm ci` and `npm test`. The server parameters are `STREAK_PRICE_ID` and `STREAK_LIVE`. Leave the latter false for testing. Store `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` only in [Firebase Secret Manager](https://firebase.google.com/docs/functions/config-env). Use a placeholder signing secret for first deployment if the endpoint URL is still unknown, then replace it and redeploy the webhook before testing. The return URL and allowed origin in `functions/index.js` are pinned to this GitHub site. Change them for a separate test site.
5. With the Firebase CLI authenticated to the intended project, deploy the functions and rules from this directory. Review the project's hosting and usage costs before deployment.

```sh
firebase functions:secrets:set STRIPE_SECRET_KEY --project PROJECT_ID
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET --project PROJECT_ID
firebase deploy --only firestore:rules,functions:streakBilling,functions:streakWebhook --project PROJECT_ID
```

6. Point the Stripe sandbox [webhook](https://docs.stripe.com/billing/subscriptions/webhooks) at the deployed `streakWebhook` URL. Subscribe to `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`, `invoice.paid` and `invoice.payment_failed`. Use snapshot events. The function [verifies the raw request signature](https://docs.stripe.com/webhooks/signature) and retrieves the customer's current subscriptions, including on retries.
7. Use the cloud build instructions, including the deletion service, before turning on webSales. Keep private keys, service accounts and Stripe credentials out of the client and repository. Set STREAK_WEB_HOME to override the default GitHub site URL.

## Release checks

- Confirm account A cannot read or modify account B's workouts or write any entitlement, even with a modified client. Verify that Free can save check-ins and goals but cannot save a custom routine or change logged reps.
- Test sign-in, canceled checkout, completed payment, repeated checkout taps, renewal failure, cancellation at period end and expiration. A checkout return URL alone must leave the account on Free. Test portal access while payment requires attention.
- A paid, active subscription grants access through its current period. Cancellation at period end preserves access until that date. A lapsed membership keeps its history. The downloadable app includes the illustrations and rendering code. Server rules protect subscription status and premium writes.
- The checked-in tests use fixtures. They do not validate a deployed Firestore project, Google popup or an actual Stripe transaction. Have the authorized service owner verify the sandbox and approve any production activation separately.

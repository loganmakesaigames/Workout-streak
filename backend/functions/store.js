'use strict';
const { randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const {
  SignedDataVerifier,
  AppStoreServerAPIClient,
  Status,
  Environment,
} = require('@apple/app-store-server-library');
const { signedIn } = require('./plans');
const { readState, writeState } = require('./membership');
const key = defineSecret('APP_STORE_PRIVATE_KEY');
const bundle = process.env.STREAK_BUNDLE_ID || 'com.loganmakesaigames.streak';
const product = bundle + '.pro.monthly';
const environment = process.env.APP_STORE_ENV === 'Production' ? Environment.PRODUCTION : Environment.SANDBOX;
const region = 'us-central1';
const opts = { region, maxInstances: 5, secrets: [key] };
const invalid = () => new HttpsError('permission-denied', 'This purchase is not linked to this account.');
let services;
function apple() {
  if (services) return services;
  const roots = ['G2', 'G3'].map((id) => readFileSync(__dirname + '/certs/AppleRootCA-' + id + '.cer'));
  const appId = Number(process.env.APP_STORE_APP_ID);
  if (
    !process.env.APP_STORE_KEY_ID ||
    !process.env.APP_STORE_ISSUER_ID ||
    (environment === Environment.PRODUCTION && !appId)
  )
    throw new HttpsError('failed-precondition', 'App Store is not configured.');
  services = {
    verify: new SignedDataVerifier(roots, true, environment, bundle, appId || undefined),
    client: new AppStoreServerAPIClient(
      key.value().replace(/\\n/g, '\n'),
      process.env.APP_STORE_KEY_ID,
      process.env.APP_STORE_ISSUER_ID,
      bundle,
      environment,
    ),
  };
  return services;
}
function validate(purchase, token) {
  if (
    !token ||
    purchase.appAccountToken?.toLowerCase() !== token.toLowerCase() ||
    purchase.bundleId !== bundle ||
    purchase.productId !== product ||
    purchase.environment !== environment ||
    !/^[0-9]{1,40}$/.test(purchase.originalTransactionId || '') ||
    purchase.quantity !== 1 ||
    purchase.inAppOwnershipType !== 'PURCHASED'
  )
    throw invalid();
}
function projectApple(purchase, renewal, status, now = Date.now()) {
  const grace = status === Status.BILLING_GRACE_PERIOD;
  const end = grace ? renewal.gracePeriodExpiresDate : purchase.expiresDate;
  const plus =
    !purchase.revocationDate &&
    !purchase.isUpgraded &&
    (grace || status === Status.ACTIVE) &&
    Number.isSafeInteger(end) &&
    end > now;
  return { plus, until: plus ? end : 0, cancelAtEnd: plus && renewal.autoRenewStatus === 0 };
}
async function prepare(db, uid) {
  return db.runTransaction(async (tx) => {
    const state = await readState(db, tx, uid);
    if (!state.token) {
      state.token = randomUUID();
      tx.create(db.doc('appleTokens/' + state.token), { uid });
      tx.set(db.doc('memberships/' + uid), state);
    }
    return {
      token: state.token,
      canPurchase: !state.stripe?.needsPortal && !(state.apple?.until > Date.now()),
    };
  });
}
// Always get the current status, even if a notification or device delivery was delayed.
async function reconcile(db, uid, signed, api = apple()) {
  const purchase = await api.verify.verifyAndDecodeTransaction(signed);
  return db.runTransaction(async (tx) => {
    const sources = await readState(db, tx, uid);
    validate(purchase, sources.token);
    const original = purchase.originalTransactionId;
    const binding = db.doc('appleOrders/' + original);
    const owner = await tx.get(binding);
    if (owner.exists && owner.get('uid') !== uid) throw invalid();
    const status = await api.client.getAllSubscriptionStatuses(original);
    const item = status.data
      ?.flatMap((g) => g.lastTransactions || [])
      .find((t) => t.originalTransactionId === original);
    if (!item?.signedTransactionInfo || !item.signedRenewalInfo) throw invalid();
    const [current, renewal] = await Promise.all([
      api.verify.verifyAndDecodeTransaction(item.signedTransactionInfo),
      api.verify.verifyAndDecodeRenewalInfo(item.signedRenewalInfo),
    ]);
    validate(current, sources.token);
    if (
      current.originalTransactionId !== original ||
      renewal.originalTransactionId !== original ||
      renewal.environment !== environment
    )
      throw invalid();
    const changed = projectApple(current, renewal, item.status);
    if (!owner.exists) tx.create(binding, { uid });
    // A historical original transaction can never revoke another active chain.
    const chains = { ...sources.orders, [original]: changed };
    const latest = Object.values(chains).sort((a, b) => b.until - a.until)[0];
    const statusOut = writeState(db, tx, uid, { ...sources, orders: chains, apple: latest });
    return { plus: statusOut.plus, appleActive: statusOut.appleActive };
  });
}
function endpoints(db) {
  return {
    streakPurchaseAccount: onCall({ region, maxInstances: 5 }, (req) => prepare(db, signedIn(req).uid)),
    streakVerifyApple: onCall(opts, async (req) => {
      const uid = signedIn(req).uid;
      const signed = req.data?.signed;
      if (typeof signed !== 'string' || !signed.length || signed.length > 64000) throw invalid();
      return reconcile(db, uid, signed);
    }),
    streakAppleEvents: onRequest(opts, async (req, res) => {
      if (req.method !== 'POST') return res.sendStatus(405);
      const payload = req.body?.signedPayload;
      if (typeof payload !== 'string' || payload.length > 192000) return res.sendStatus(400);
      try {
        const { verify } = apple();
        const event = await verify.verifyAndDecodeNotification(payload);
        const signed = event.data?.signedTransactionInfo;
        if (!signed) return res.sendStatus(200);
        const data = await verify.verifyAndDecodeTransaction(signed);
        const token = data.appAccountToken?.toLowerCase();
        if (!token || !/^[0-9a-f-]{36}$/.test(token) || data.productId !== product)
          return res.sendStatus(200);
        const account = await db.doc('appleTokens/' + token).get();
        if (account.exists) await reconcile(db, account.get('uid'), signed);
        return res.sendStatus(200);
      } catch (err) {
        return res.sendStatus(err.code === 'permission-denied' ? 403 : 500);
      }
    }),
  };
}
module.exports = { endpoints, prepare, reconcile, projectApple, validate };

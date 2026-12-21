'use strict';
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { getAuth } = require('firebase-admin/auth');
const { signedIn } = require('./plans');
const appleKey = defineSecret('APPLE_SIGN_IN_KEY');
const stripeKey = defineSecret('STRIPE_SECRET_KEY');
const region = 'us-central1';
function recent(req) {
  const user = signedIn(req);
  if (
    !Number.isFinite(user.token.auth_time) ||
    Date.now() / 1000 - user.token.auth_time > 300 ||
    req.data?.confirm !== 'DELETE'
  )
    throw new HttpsError('failed-precondition', 'Please sign in again and confirm deletion.');
  return user;
}
async function revokeApple(code, subject) {
  if (!code || typeof code !== 'string' || !subject)
    throw new HttpsError('failed-precondition', 'Reauthorize Apple to delete this account.');
  const { SignJWT, importPKCS8, jwtVerify, createRemoteJWKSet } = await import('jose');
  const client_id = process.env.STREAK_BUNDLE_ID || 'com.loganmakesaigames.streak';
  const issuer = 'https://appleid.apple.com';
  const secret = await importPKCS8(appleKey.value().replace(/\\n/g, '\n'), 'ES256');
  const client_secret = await new SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: process.env.APPLE_SIGN_IN_KEY_ID })
    .setIssuer(process.env.APPLE_TEAM_ID)
    .setAudience(issuer)
    .setSubject(client_id)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(secret);
  async function post(path, values) {
    const result = await fetch(issuer + '/auth/' + path, {
      method: 'POST',
      body: new URLSearchParams({ client_id, client_secret, ...values }),
      signal: AbortSignal.timeout(10000),
    });
    if (!result.ok) throw new HttpsError('unavailable', 'Could not revoke Apple access. Please retry.');
    return result;
  }
  const tokens = await (await post('token', { code, grant_type: 'authorization_code' })).json();
  const { payload } = await jwtVerify(tokens.id_token, createRemoteJWKSet(new URL(issuer + '/auth/keys')), {
    issuer,
    audience: client_id,
  });
  if (payload.sub !== subject || !tokens.refresh_token)
    throw new HttpsError('permission-denied', 'Wrong Apple account.');
  await post('revoke', { token: tokens.refresh_token, token_type_hint: 'refresh_token' });
}
async function removeData(db, auth, uid, canceledCustomer = null) {
  const guard = db.doc('deleting/' + uid);
  const stripe = db.doc('billing/' + uid);
  const state = db.doc('memberships/' + uid);
  await db.runTransaction(async (tx) => {
    const [bill, source] = await Promise.all([tx.get(stripe), tx.get(state)]);
    if (bill.exists && bill.get('customer') !== canceledCustomer) {
      throw new HttpsError('failed-precondition', 'Use the website membership deletion service.');
    }
    // This lock also denies stale client tokens after deletion. Expiry is longer than their lifetime.
    tx.set(guard, { expiresAt: new Date(Date.now() + 86400000) });
    if (bill.get('customer')) tx.delete(db.doc('stripeCustomers/' + bill.get('customer')));
    if (source.get('token')) tx.delete(db.doc('appleTokens/' + source.get('token')));
    for (const id of Object.keys(source.get('orders') || {})) tx.delete(db.doc('appleOrders/' + id));
    tx.delete(state);
    tx.delete(stripe);
    tx.delete(db.doc('entitlements/' + uid));
  });
  await db.recursiveDelete(db.doc('users/' + uid));
  await auth.deleteUser(uid);
  return { removed: true };
}
function endpoints(db) {
  async function handle(req, nativeApple, webBilling = false) {
    const user = recent(req);
    const auth = getAuth();
    const record = await auth.getUser(user.uid);
    const apple = record.providerData.find((p) => p.providerId === 'apple.com');
    if (apple) {
      if (user.token.firebase.sign_in_provider !== 'apple.com')
        throw new HttpsError('failed-precondition', 'Verify your linked Apple account first.');
      if (nativeApple) await revokeApple(req.data.code, apple.uid);
      else if (req.data.appleRevoked !== true)
        throw new HttpsError('failed-precondition', 'Revoke Apple access first.');
    }
    let customer = null;
    if (webBilling) {
      const bill = await db.doc('billing/' + user.uid).get();
      if (bill.exists) {
        customer = bill.get('customer');
        if (!customer || req.data.cancelWeb !== true)
          throw new HttpsError('failed-precondition', 'Confirm website cancellation.');
        const stripe = new (require('stripe'))(stripeKey.value());
        // End renewal and expire open checkout sessions before removing the customer mapping.
        for await (const session of stripe.checkout.sessions.list({ customer, status: 'open' })) {
          await stripe.checkout.sessions.expire(session.id);
        }
        for await (const plan of stripe.subscriptions.list({ customer, status: 'all' })) {
          if (!['canceled', 'incomplete_expired'].includes(plan.status))
            await stripe.subscriptions.cancel(plan.id);
        }
      }
    }
    return removeData(db, auth, user.uid, customer);
  }
  return {
    streakDeleteAccount: onCall({ region, maxInstances: 3, timeoutSeconds: 180 }, (req) =>
      handle(req, false),
    ),
    streakDeleteAppleAccount: onCall(
      { region, maxInstances: 3, timeoutSeconds: 180, secrets: [appleKey] },
      (req) => handle(req, true),
    ),
    streakDeleteWithWebBilling: onCall(
      { region, maxInstances: 3, timeoutSeconds: 180, secrets: [stripeKey, appleKey] },
      (req) => handle(req, req.data?.nativeApple === true, true),
    ),
  };
}
module.exports = { recent, removeData, endpoints };

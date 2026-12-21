'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

function signedIn(request) {
  const user = request.auth;
  const provider = user?.token?.firebase?.sign_in_provider;
  if (
    !user?.uid ||
    !(provider === 'apple.com' || (provider === 'google.com' && user.token.email_verified === true))
  ) {
    throw new HttpsError('unauthenticated', 'Sign in with Google or Apple.');
  }
  return user;
}
function identity(request) {
  const user = signedIn(request);
  if (!['checkout', 'portal'].includes(request.data?.action)) {
    throw new HttpsError('invalid-argument', 'Select a billing action.');
  }
  return { uid: user.uid, email: user.token.email, action: request.data.action };
}
function isMonthly(price, id, live) {
  return (
    price?.id === id &&
    price.livemode === live &&
    price.currency === 'usd' &&
    price.unit_amount === 299 &&
    price.billing_scheme === 'per_unit' &&
    !price.transform_quantity &&
    price.recurring?.interval === 'month' &&
    price.recurring.interval_count === 1 &&
    price.recurring.usage_type === 'licensed'
  );
}
// Always project current Stripe state, including on retries and out-of-order events.
function project(subscriptions, id, live, now = Date.now()) {
  let until = 0;
  let cancelAtEnd = false;
  let needsPortal = false;
  for (const sub of subscriptions) {
    if (sub.livemode !== live || ['canceled', 'incomplete_expired'].includes(sub.status)) continue;
    needsPortal = true;
    if (sub.status !== 'active' || sub.pause_collection || sub.latest_invoice?.status !== 'paid') continue;
    const items = sub.items?.data;
    if (items?.length !== 1 || !isMonthly(items[0].price, id, live) || items[0].quantity !== 1) continue;
    const end = Math.min(items[0].current_period_end, sub.cancel_at ?? Infinity) * 1000;
    if (Number.isFinite(end) && end > now && end > until) {
      until = end;
      cancelAtEnd = Boolean(sub.cancel_at || sub.cancel_at_period_end);
    }
  }
  return { plus: until > 0, until, cancelAtEnd, needsPortal };
}
module.exports = { identity, isMonthly, project, signedIn };

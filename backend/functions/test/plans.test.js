'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { identity, project, isMonthly } = require('../plans');
const product = {
  id: 'price_1',
  billing_scheme: 'per_unit',
  unit_amount: 299,
  livemode: false,
  currency: 'usd',
  recurring: { interval: 'month', interval_count: 1, usage_type: 'licensed' },
};
const item = { price: product, quantity: 1, current_period_end: 5000 };
const subscription = {
  status: 'active',
  livemode: false,
  latest_invoice: { status: 'paid' },
  items: { data: [item] },
};
const read = (sub) => project([sub], product.id, false, 1000000);
test('Only verified Google identities can call billing. Ignore user IDs and prices from clients.', () => {
  const auth = {
    uid: '123',
    token: {
      firebase: { sign_in_provider: 'google.com' },
      email: 'test@example.invalid',
      email_verified: true,
    },
  };
  const data = { action: 'checkout', uid: 'other', amount: 1 };
  assert.deepEqual(identity({ auth, data }), { uid: '123', email: auth.token.email, action: 'checkout' });
  assert.throws(() => identity({ data }));
  assert.throws(() => identity({ auth: { ...auth, token: { ...auth.token, email_verified: false } }, data }));
  assert.throws(() => identity({ auth, data: { action: 'grant' } }));
});
test('Only an active paid interval grants Plus, with expiry', () => {
  assert.deepEqual(read(subscription), { plus: true, until: 5000000, cancelAtEnd: false, needsPortal: true });
  for (const status of ['past_due', 'canceled', 'trialing', 'incomplete', 'unpaid', 'paused']) {
    assert.equal(read({ ...subscription, status }).plus, false);
  }
  for (const changes of [
    { latest_invoice: { status: 'open' } },
    { livemode: true },
    { pause_collection: {} },
    { cancel_at: 999 },
  ]) {
    assert.equal(read({ ...subscription, ...changes }).plus, false);
  }
  assert.equal(project([subscription], product.id, false, 5000000).plus, false);
  const closing = read({ ...subscription, cancel_at_period_end: true, cancel_at: 3000 });
  assert.deepEqual(closing, { plus: true, until: 3000000, cancelAtEnd: true, needsPortal: true });
  assert.equal(read({ ...subscription, status: 'past_due' }).needsPortal, true);
  assert.equal(read({ ...subscription, status: 'canceled' }).needsPortal, false);
});
test('A different product, currency, interval, quantity or amount cannot unlock Plus', () => {
  for (const changes of [
    { id: 'another' },
    { currency: 'eur' },
    { unit_amount: 1 },
    { transform_quantity: {} },
    { recurring: { ...product.recurring, interval: 'year' } },
    { recurring: { ...product.recurring, interval_count: 2 } },
  ]) {
    const price = { ...product, ...changes };
    assert.equal(isMonthly(price, product.id, false), false);
    assert.equal(read({ ...subscription, items: { data: [{ ...item, price }] } }).plus, false);
  }
  assert.equal(read({ ...subscription, items: { data: [{ ...item, quantity: 2 }] } }).plus, false);
});
test('An invalid webhook signature never touches the database', async () => {
  process.env.STRIPE_SECRET_KEY = 'sk_test_fixture';
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_fixture';
  const { streakWebhook } = require('../index');
  const res = {
    sendStatus(n) {
      this.code = n;
    },
  };
  await streakWebhook({ method: 'POST', rawBody: Buffer.from('{}'), get: () => '' }, res);
  assert.equal(res.code, 400);
});

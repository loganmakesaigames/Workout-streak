'use strict';
const Stripe = require('stripe');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret, defineString, defineBoolean } = require('firebase-functions/params');
const { identity, isMonthly, project } = require('./plans');
const { readState, writeState } = require('./membership');

initializeApp();
const db = getFirestore();
const secret = defineSecret('STRIPE_SECRET_KEY');
const signature = defineSecret('STRIPE_WEBHOOK_SECRET');
const price = defineString('STREAK_PRICE_ID', { default: '' });
const live = defineBoolean('STREAK_LIVE', { default: false });
const home = process.env.STREAK_WEB_HOME || 'https://loganmakesaigames.github.io/Workout-streak/';
const region = 'us-central1';
const stripeClient = () => new Stripe(secret.value(), { timeout: 9000, maxNetworkRetries: 1 });
const blocked = () => new HttpsError('failed-precondition', 'Billing is not configured for this membership.');

async function customerFor(stripe, uid, email) {
  const link = db.doc('billing/' + uid);
  const saved = await link.get();
  if (saved.exists) {
    if (saved.get('live') !== live.value()) throw blocked();
    return saved.get('customer');
  }
  const customer = await stripe.customers.create(
    { email, metadata: { streak_uid: uid } },
    { idempotencyKey: 'streak-customer-' + uid },
  );
  if (customer.livemode !== live.value()) throw blocked();
  return db.runTransaction(async (tx) => {
    const existing = await tx.get(link);
    await readState(db, tx, uid);
    if (existing.exists) return existing.get('customer');
    tx.create(link, { customer: customer.id, live: customer.livemode });
    tx.create(db.doc('stripeCustomers/' + customer.id), { uid });
    return customer.id;
  });
}

async function reconcile(stripe, customer, uid) {
  return db.runTransaction(async (tx) => {
    // Serialize updates per customer. A delayed webhook cannot undo a cancellation.
    const sources = await readState(db, tx, uid);
    const binding = await tx.get(db.doc('billing/' + uid));
    if (binding.get('customer') !== customer) throw blocked();
    const subscriptions = [];
    for await (const sub of stripe.subscriptions.list({
      customer,
      status: 'all',
      limit: 100,
      expand: ['data.latest_invoice'],
    }))
      subscriptions.push(sub);
    const state = project(subscriptions, price.value(), live.value());
    return writeState(db, tx, uid, { ...sources, stripe: state });
  });
}

exports.streakBilling = onCall(
  { region, secrets: [secret], cors: [new URL(home).origin], maxInstances: 5 },
  async (req) => {
    const { uid, email, action } = identity(req);
    const current = await db.runTransaction((tx) => readState(db, tx, uid));
    if (current.apple?.until > Date.now() && !current.stripe?.needsPortal) throw blocked();
    const stripe = stripeClient();
    const id = price.value();
    if (!id) throw blocked();
    const product = await stripe.prices.retrieve(id);
    if (!isMonthly(product, id, live.value())) throw blocked();
    const customer = await customerFor(stripe, uid, email);
    const portal = async () => {
      const session = await stripe.billingPortal.sessions.create({ customer, return_url: home });
      return { url: session.url };
    };
    if (action === 'portal') return portal();
    if (!product.active) throw blocked();
    const state = await reconcile(stripe, customer, uid);
    if (state.needsPortal) return portal();
    if (state.plus) throw blocked();

    // Reuse an unfinished checkout. A stable idempotency key also covers double-taps.
    const link = db.doc('billing/' + uid);
    const previous = (await link.get()).get('checkout');
    if (previous) {
      const prior = await stripe.checkout.sessions.retrieve(previous);
      if (prior.customer !== customer) throw blocked();
      if (prior.status === 'open' && prior.url) return { url: prior.url };
      if (prior.status === 'complete' && (await reconcile(stripe, customer, uid)).needsPortal)
        return portal();
    }
    const checkout = await stripe.checkout.sessions.create(
      {
        mode: 'subscription',
        customer,
        client_reference_id: uid,
        line_items: [{ price: id, quantity: 1 }],
        payment_method_types: ['card'],
        success_url: home + '?billing=return',
        cancel_url: home + '?billing=cancel',
      },
      { idempotencyKey: 'streak-checkout-' + customer + '-' + (previous || 'first') + '-' + id },
    );
    await link.update({ checkout: checkout.id });
    return { url: checkout.url };
  },
);

exports.streakWebhook = onRequest(
  { region, secrets: [secret, signature], maxInstances: 5 },
  async (req, res) => {
    if (req.method !== 'POST') return res.sendStatus(405);
    const stripe = stripeClient();
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.rawBody, req.get('stripe-signature'), signature.value());
    } catch {
      return res.sendStatus(400);
    }
    if (event.livemode !== live.value()) return res.sendStatus(400);
    if (
      !/^(checkout\.session\.completed|customer\.subscription\.(created|updated|deleted|paused|resumed)|invoice\.(paid|payment_failed))$/.test(
        event.type,
      )
    )
      return res.sendStatus(200);
    const customer = event.data.object.customer;
    if (typeof customer !== 'string' || !/^cus_[a-zA-Z0-9]+$/.test(customer)) return res.sendStatus(200);
    try {
      const map = await db.doc('stripeCustomers/' + customer).get();
      if (map.exists) await reconcile(stripe, customer, map.get('uid'));
      return res.sendStatus(200);
    } catch {
      return res.sendStatus(500);
    }
  },
);

Object.assign(exports, require('./store').endpoints(db), require('./removal').endpoints(db));

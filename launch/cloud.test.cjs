const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const F = require('firebase/firestore');
const path = require('node:path');
const { createRequire } = require('node:module');
const service = createRequire(path.resolve(__dirname, '../backend/functions/index.js'));
const { initializeApp, deleteApp } = service('firebase-admin/app');
const { getFirestore } = service('firebase-admin/firestore');
const { getAuth } = service('firebase-admin/auth');
const { prepare, reconcile, projectApple } = service('./store');
const { summary } = service('./membership');
const { recent, removeData } = service('./removal');
const projectId = 'demo-streak';
let env, db, admin;
function user(uid, provider = 'google.com', verified = true) {
  return env
    .authenticatedContext(uid, {
      email_verified: verified,
      firebase: { sign_in_provider: provider, identities: {} },
    })
    .firestore();
}
before(async () => {
  for (const k of ['FIRESTORE_EMULATOR_HOST', 'FIREBASE_AUTH_EMULATOR_HOST'])
    assert.match(process.env[k] || '', /^127\.0\.0\.1:/);
  env = await initializeTestEnvironment({
    projectId,
    firestore: {
      rules: require('node:fs').readFileSync(path.resolve(__dirname, '../backend/firestore.rules'), 'utf8'),
    },
  });
  await env.clearFirestore();
  admin = initializeApp({ projectId });
  db = getFirestore(admin);
});
after(async () => {
  await env?.cleanup();
  if (admin) await deleteApp(admin);
});
test('Identity boundaries, Free writes, private server membership records', async () => {
  const a = user('first'),
    b = user('second', 'apple.com', false);
  const profile = 'users/first',
    day = profile + '/days/2026-12-19';
  const write = (who, key, obj) => F.setDoc(F.doc(who, key), obj);
  await assertSucceeds(write(a, profile, { goals: [{ goal: 3 }], pu: 1 }));
  await assertSucceeds(write(b, 'users/second', { goals: [{ goal: 2 }], pu: 1 }));
  for (const outsider of [
    b,
    user('first', 'google.com', false),
    user('first', 'password'),
    env.unauthenticatedContext().firestore(),
  ]) {
    await assertFails(F.getDoc(F.doc(outsider, profile)));
    await assertFails(write(outsider, profile, { goals: [{ goal: 7 }], pu: 2 }));
  }
  const event = { date: '2026-12-19', done: {}, labels: {}, complete: true, quick: true, u: 1 };
  await assertSucceeds(write(a, day, event));
  await assertFails(write(a, day, { ...event, done: { push: 10 } }));
  await assertFails(write(a, profile, { pu: 2, goals: [1], ex: [{ name: 'press' }], book: {} }));
  for (const key of [
    'entitlements/first',
    'memberships/first',
    'billing/first',
    'appleTokens/test',
    'appleOrders/42',
    'deleting/first',
  ])
    await assertFails(write(a, key, { plus: true }));
  await assertFails(F.getDoc(F.doc(b, 'entitlements/first')));
  await assertFails(F.getDoc(F.doc(a, 'memberships/first')));
  await assertFails(F.getDocs(F.collection(b, profile + '/days')));
  await db.doc('entitlements/first').set({ plus: true, until: new Date(Date.now() + 360000) });
  await assertSucceeds(write(a, day, { ...event, quick: false, finished: ['main'], done: { press: 9 } }));
  await assertSucceeds(write(a, profile, { pu: 2, goals: [1], ex: [{ name: 'press' }], book: {} }));
  await db.doc('entitlements/first').set({ plus: true, until: new Date(0) });
  await assertFails(write(a, day, event));
});
test('Current store state overrides stale device data, mixed providers, binding and cleanup', async () => {
  const uid = 'store-owner';
  const auth = getAuth(admin);
  await auth.createUser({ uid });
  const { token } = await prepare(db, uid);
  assert.equal((await prepare(db, uid)).token, token);
  const original = '12345678',
    until = Date.now() + 300000;
  let purchase = {
    originalTransactionId: original,
    bundleId: 'com.loganmakesaigames.streak',
    productId: 'com.loganmakesaigames.streak.pro.monthly',
    environment: 'Sandbox',
    appAccountToken: token,
    inAppOwnershipType: 'PURCHASED',
    quantity: 1,
    expiresDate: until,
  };
  let status = 1;
  const renewal = { originalTransactionId: original, environment: 'Sandbox', autoRenewStatus: 1 };
  const api = {
    verify: {
      verifyAndDecodeTransaction: async () => purchase,
      verifyAndDecodeRenewalInfo: async () => renewal,
    },
    client: {
      getAllSubscriptionStatuses: async () => ({
        data: [
          {
            lastTransactions: [
              {
                status,
                originalTransactionId: original,
                signedTransactionInfo: 'mock',
                signedRenewalInfo: 'mock',
              },
            ],
          },
        ],
      }),
    },
  };
  assert.equal((await reconcile(db, uid, 'mock', api)).plus, true);
  await prepare(db, 'other');
  await assert.rejects(reconcile(db, 'other', 'mock', api));
  for (const change of [
    { productId: 'wrong' },
    { environment: 'Production' },
    { quantity: 2 },
    { bundleId: 'other' },
  ]) {
    const originalData = purchase;
    purchase = { ...purchase, ...change };
    await assert.rejects(reconcile(db, uid, 'mock', api));
    purchase = originalData;
  }
  assert.equal(projectApple(purchase, { ...renewal, gracePeriodExpiresDate: until }, 4).plus, true);
  assert.equal(projectApple({ ...purchase, revocationDate: 1 }, renewal, 1).plus, false);
  status = 5;
  assert.equal((await reconcile(db, uid, 'mock', api)).plus, false);
  await db
    .doc('memberships/' + uid)
    .set({ stripe: { plus: true, until, needsPortal: true } }, { merge: true });
  assert.equal((await reconcile(db, uid, 'mock', api)).plus, true);
  assert.equal(summary({ stripe: { plus: false }, apple: { plus: true, until } }).provider, 'apple');
  const ref = db.doc('users/' + uid + '/days/2026-12-19');
  await ref.set({ test: true });
  assert.throws(() =>
    recent({
      auth: { uid, token: { firebase: { sign_in_provider: 'apple.com' }, auth_time: 0 } },
      data: { confirm: 'DELETE' },
    }),
  );
  await removeData(db, auth, uid);
  for (const path of [
    'memberships/' + uid,
    'entitlements/' + uid,
    'appleOrders/' + original,
    'appleTokens/' + token,
    ref.path,
  ])
    assert.equal((await db.doc(path).get()).exists, false);
  await assert.rejects(auth.getUser(uid));
  await assert.rejects(prepare(db, uid));
  await assertFails(F.getDoc(F.doc(user(uid), 'users/' + uid)));
});

// Browser-side contract test. The native StoreKit and login calls here are fixtures.
const { chromium } = require('playwright-core'),
  { pathToFileURL } = require('url'),
  path = require('path'),
  assert = require('node:assert/strict');
const test = require('node:test');
test('Native sign-in, pending approval, verification before finish, management and restore', async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const p = await b.newPage({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
    const errors = [];
    p.setDefaultTimeout(3500);
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.calls = [];
      window.next = 'pending';
      window.StreakNative = {
        addListener() {},
        apple: async ({ nonce }) => {
          calls.push(nonce.length);
          return { token: 'mock' };
        },
        pending: async () => ({ items: [] }),
        price: async () => ({ price: '€2.99' }),
        purchase: async () => ({ state: window.next, signed: 'fixture', id: '42' }),
        finish: async ({ id }) => calls.push('finish ' + id),
        manage: async () => calls.push('manage'),
        restore: async () => ({ items: [{ signed: 'fixture', id: '42' }] }),
      };
      const auth = { authStateReady: async () => {} };
      window.StreakSDK = [
        { initializeApp: () => ({}) },
        {
          getAuth: () => auth,
          OAuthProvider: class {
            addScope() {}
            credential(opts) {
              return opts;
            }
          },
          signInWithCredential: async () => ({
            user: (auth.currentUser = {
              uid: 'member1',
              displayName: 'Sample',
              providerData: [{ providerId: 'apple.com' }],
            }),
          }),
          onAuthStateChanged: (_, cb) => cb(auth.currentUser),
        },
        {
          initializeFirestore: () => ({}),
          persistentLocalCache: () => {},
          persistentSingleTabManager: () => {},
          doc: (...a) => a.join('/'),
          collection: () => '',
          getDocFromServer: async () => ({ data: () => undefined }),
          getDocsFromServer: async () => [],
          onSnapshot: (_, cb) => {
            window.statusChange = (value) => cb({ data: () => value });
            window.statusChange(undefined);
          },
          waitForPendingWrites: async () => {},
        },
        {
          getFunctions: () => ({}),
          httpsCallable: (_, name) => async () => {
            window.calls.push(name);
            if (name === 'streakPurchaseAccount') return { data: { token: 'test', canPurchase: true } };
            if (name === 'streakVerifyApple') {
              if (window.fail) throw Error('Temporary failure');
              window.statusChange({
                plus: true,
                appleActive: true,
                until: { toMillis: () => Date.now() + 100000 },
              });
              return { data: { appleActive: true } };
            }
            throw Error('Unexpected service');
          },
        },
      ];
    });
    await p.route('**/config.js', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: "window.STREAK_CONFIG={mode:'google',native:true,store:true,apple:true,firebase:{projectId:'demo',authDomain:'test.invalid',apiKey:'test'}}",
      }),
    );
    await p.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);
    await p.click('#abtn');
    await p.waitForSelector('#checkin');
    await p.click('#membership');
    await p.click('#plan-action');
    assert.equal(await p.textContent('#toast'), 'Waiting for approval');
    await p.evaluate(() => {
      window.next = 'purchased';
      window.fail = true;
    });
    await p.click('#membership');
    assert.equal(await p.textContent('#plan-price'), '€2.99');
    await p.click('#plan-action');
    await p.waitForSelector('#pay-error');
    assert.equal(await p.locator('#start').isVisible(), false);
    assert.equal(await p.evaluate(() => calls.includes('finish 42')), false);
    await p.evaluate(() => (window.fail = false));
    await p.click('#restore-store');
    await p.waitForSelector('#start');
    await p.click('#membership');
    await p.click('#plan-action');
    assert.deepEqual(await p.evaluate(() => calls), [
      64,
      'streakPurchaseAccount',
      'streakPurchaseAccount',
      'streakVerifyApple',
      'streakVerifyApple',
      'finish 42',
      'manage',
    ]);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
});

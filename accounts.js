// The hosted preview and real Google accounts never share sessions or entitlements.
const Accounts = (() => {
  const $ = (id) => document.getElementById(id);
  const cfg = window.STREAK_CONFIG || (location.protocol === 'file:' ? { mode: 'preview' } : {});
  const legacyKey = 'workout-streak-v1';
  // Set once the workouts saved by the original app are in an account ('1') or were declined ('skipped').
  const importedKey = 'streak-preview-imported';
  const sessionKey = 'streak-preview-session';
  const lastKey = 'streak-preview-name';
  const prefix = 'streak-preview-v1:';
  const encode = new TextEncoder();
  const decode = new TextDecoder();
  const random = (count) => crypto.getRandomValues(new Uint8Array(count));
  const pack = (bytes) => {
    let str = '';
    for (let i = 0; i < bytes.length; i += 8192) str += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(str);
  };
  const unpack = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));
  function read(key, storage = localStorage) {
    try {
      return JSON.parse(storage.getItem(key));
    } catch {
      return null;
    }
  }
  function message(value) {
    $('gmsg').textContent = value;
  }
  function busy(value) {
    $('abtn').disabled = $('join').disabled = $('switch-login').disabled = $('gbtn').disabled = value;
    $('gate').setAttribute('aria-busy', String(value));
  }
  // Right after an update a browser can briefly pair this file with an older page or sync.js.
  const codes = () => typeof Sync !== 'undefined' && !!$('code-form') && !!Sync.ready?.();
  function fieldKey(name) {
    return prefix + name.normalize('NFKC').toLowerCase();
  }
  // Passwords are never stored. The unlocked key stays on this device until sign-out, because
  // iPhone ends the tab session whenever a Home Screen app closes and there is no password reset.
  function remember(session) {
    localStorage.setItem(sessionKey, JSON.stringify(session));
  }
  function forget() {
    localStorage.removeItem(sessionKey);
    sessionStorage.removeItem(sessionKey);
  }
  async function derive(pass, salt) {
    const material = await crypto.subtle.importKey('raw', encode.encode(pass), 'PBKDF2', false, [
      'deriveBits',
    ]);
    const key = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: unpack(salt), iterations: 600000, hash: 'SHA-256' },
      material,
      256,
    );
    return pack(new Uint8Array(key));
  }
  async function vault(name, secret, salt, saved) {
    const id = fieldKey(name);
    const key = await crypto.subtle.importKey('raw', unpack(secret), 'AES-GCM', false, [
      'encrypt',
      'decrypt',
    ]);
    const algorithm = (iv) => ({ name: 'AES-GCM', iv, additionalData: encode.encode(id) });
    const value = saved
      ? JSON.parse(
          decode.decode(await crypto.subtle.decrypt(algorithm(unpack(saved.iv)), key, unpack(saved.cipher))),
        )
      : {};
    let revision = saved?.iv,
      tail = Promise.resolve();
    return {
      preview: true,
      uid: salt,
      name: value.name || name,
      data: value.data,
      plus: value.plus === true,
      // The sync code and its key. Kept inside the encrypted record, so signing out locks them away too.
      link: value.link || null,
      coded: name[0] === '~',
      save(snapshot) {
        const bytes = encode.encode(
          JSON.stringify({ name: this.name, plus: this.plus, link: this.link || undefined, data: snapshot }),
        );
        const commit = async () => {
          const iv = random(12);
          const data = await crypto.subtle.encrypt(algorithm(iv), key, bytes);
          if (read(id)?.iv !== revision)
            throw Error('Another tab updated this profile. Reload to see its changes.');
          const record = { salt, iv: pack(iv), cipher: pack(new Uint8Array(data)) };
          localStorage.setItem(id, JSON.stringify(record));
          revision = record.iv;
        };
        tail = tail.catch(() => {}).then(commit);
        return tail;
      },
      flush: () => tail,
      canDelete: true,
      async remove() {
        await tail;
        if (read(id)?.iv !== revision) throw Error('Another tab changed this account.');
        localStorage.removeItem(id);
        localStorage.removeItem(lastKey);
        clearDevice(salt, true);
        await window.StreakAlerts?.clear().catch(() => {});
        forget();
        location.reload();
      },
      async signOut() {
        await window.StreakAlerts?.clear().catch(() => {});
        forget();
        location.reload();
      },
    };
  }
  async function preview() {
    if (!window.crypto?.subtle) throw Error('Open Streak over HTTPS to use preview accounts.');
    navigator.storage?.persist?.().catch(() => {});
    const existing = read(legacyKey);
    const canImport = !!existing && !existing.uid && Array.isArray(existing.ex);
    // Accounts made without the import still get the earlier workouts. app.js merges them in.
    const open = (account) => {
      if (canImport && !localStorage.getItem(importedKey)) {
        account.earlier = existing;
        account.adopted = () => localStorage.setItem(importedKey, '1');
      }
      return account;
    };
    const session = read(sessionKey) || read(sessionKey, sessionStorage);
    if (session?.name && session.secret) {
      const record = read(fieldKey(session.name));
      if (record) {
        try {
          const account = await vault(session.name, session.secret, record.salt, record);
          remember(session);
          return open(account);
        } catch {
          forget();
        }
      }
    }
    if (codes()) {
      const account = await withCode(existing, canImport);
      if (account) return open(account);
    }
    const last = localStorage.getItem(lastKey);
    const earlier = Object.values(existing?.days || {}).filter((day) => day?.complete).length;
    $('import-count').textContent = earlier
      ? `(${earlier} completed ${earlier === 1 ? 'day' : 'days'})`
      : '';
    let create = !last && !codes();
    if ($('code-form')) $('code-form').hidden = true;
    function display() {
      $('preview-form').hidden = false;
      $('join-title').textContent = create ? 'Create account' : 'Sign in';
      $('join').textContent = create ? 'Create free account' : 'Sign in';
      $('switch-login').textContent = create
        ? 'Already have an account? Sign in'
        : 'New here? Create an account';
      // Where codes are available, passwords are only for opening an older profile.
      $('switch-login').hidden = codes();
      if ($('back-to-code')) $('back-to-code').hidden = !codes();
      $('profile-name').value = create ? '' : last || '';
      $('profile-name').placeholder = create ? 'Choose a name' : 'Your username';
      $('profile-pass').autocomplete = create ? 'new-password' : 'current-password';
      $('profile-pass').value = '';
      $('import-old').hidden = !create || !canImport;
      $('import-check').checked = canImport;
      message('');
      busy(false);
    }
    display();
    $('switch-login').onclick = () => {
      create = !create;
      display();
    };
    if ($('back-to-code')) $('back-to-code').onclick = () => location.reload();
    return new Promise((resolve) => {
      $('preview-form').onsubmit = async (event) => {
        event.preventDefault();
        const name = $('profile-name').value.trim();
        const pass = $('profile-pass').value;
        if (!name || name.length < 2 || name.length > 24)
          return message('Use a name with 2 to 24 characters.');
        if (pass.length < 8) return message('Use at least 8 characters for this test password.');
        const saved = read(fieldKey(name));
        if (create && saved)
          return message('That account is on this device. Sign in or choose a different name.');
        if (!create && !saved) return message('No preview account with that name in this browser.');
        const salt = saved?.salt || pack(random(16));
        busy(true);
        message(create ? 'Creating your account…' : 'Signing in…');
        try {
          const secret = await derive(pass, salt);
          const account = await vault(name, secret, salt, saved);
          if (create) {
            const importing = canImport && $('import-check').checked;
            account.data = importing ? existing : {};
            // The original app was an exercise checklist, so keep that list on screen.
            account.plus = importing;
            await account.save(account.data);
            if (canImport) localStorage.setItem(importedKey, importing ? '1' : 'skipped');
          }
          remember({ name, secret });
          localStorage.setItem(lastKey, name);
          $('profile-pass').value = '';
          resolve(open(account));
        } catch (err) {
          message(
            err.name === 'OperationError'
              ? 'Check your test password and try again.' +
                  (canImport ? ' If you forgot it, create a new account to bring in your earlier workouts.' : '')
              : 'Couldn’t open this account. Check that browser storage is available.',
          );
          busy(false);
        }
      };
    });
  }

  // Signing in with a code. The code opens the copy saved on this device if there is one, which also
  // works offline, and otherwise the online copy. Resolves to nothing if a password is chosen instead.
  async function withCode(existing, canImport) {
    const form = $('code-form');
    const lock = (value) => {
      busy(value);
      for (const el of form.elements) el.disabled = value;
    };
    // "~" keeps these records apart from usernames, which are typed by people.
    const nameOf = (link) => '~' + link.id;
    const passwords = Object.keys(localStorage).some((k) => k.startsWith(prefix) && k[prefix.length] !== '~');
    form.hidden = false;
    $('use-password').hidden = !passwords;
    $('join-title').textContent = 'Sign in';
    message('');
    lock(false);
    async function enter(link, data, fresh) {
      const name = nameOf(link);
      const saved = read(fieldKey(name));
      const account = await vault(name, link.key, saved?.salt || pack(random(16)), saved);
      if (!saved) {
        account.name = 'My streak';
        account.data = data || {};
        account.plus = !!data?.plus;
      }
      account.link = link;
      account.fresh = fresh;
      await account.save(account.data || {});
      remember({ name, secret: link.key });
      return account;
    }
    return new Promise((resolve) => {
      form.onsubmit = async (event) => {
        event.preventDefault();
        lock(true);
        message('Signing in…');
        try {
          const link = await Sync.link($('login-code').value);
          const here = read(fieldKey(nameOf(link)));
          const data = here ? null : await Sync.fetch(link);
          const account = await enter({ ...link, live: true }, data);
          $('login-code').value = '';
          resolve(account);
        } catch (err) {
          message(
            err.code === 'offline'
              ? 'Connect to the internet to sign in on this device the first time.'
              : err.code === 'missing'
                ? 'No streak uses that code. Check it for typos.'
                : Sync.explain(err.code),
          );
          lock(false);
          $('login-code').focus();
        }
      };
      $('new-streak').onclick = async () => {
        lock(true);
        message('Starting your streak…');
        try {
          const link = await Sync.link(Sync.newCode());
          // The original app was an exercise checklist, so people who used it keep that list on screen.
          const account = await enter(link, canImport ? { ...existing, plus: true } : null, true);
          if (canImport) localStorage.setItem(importedKey, '1');
          resolve(account);
        } catch {
          message('Couldn’t start. Check that browser storage is available.');
          lock(false);
        }
      };
      $('use-password').onclick = () => {
        form.hidden = true;
        resolve(null);
      };
    });
  }

  function clearDevice(uid, preview) {
    const prefix = 'streak-' + (preview ? 'preview-' : 'google-') + uid + '-';
    for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k);
  }
  async function google() {
    if (!cfg.firebase?.projectId || !cfg.firebase.apiKey || !cfg.firebase.authDomain) {
      throw Error('Google sign-in needs a configured Firebase project.');
    }
    const base = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
    const [App, Auth, F, Functions] =
      window.StreakSDK ||
      (await Promise.all(['app', 'auth', 'firestore', 'functions'].map((id) => import(base + id + '.js'))));
    const native = window.StreakNative;
    const app = App.initializeApp(cfg.firebase);
    const auth = Auth.getAuth(app);
    const db = native
      ? F.initializeFirestore(app, {
          localCache: F.persistentLocalCache({ tabManager: F.persistentSingleTabManager({}) }),
        })
      : F.getFirestore(app);
    const functions = Functions.getFunctions(app, 'us-central1');
    const call = (name, data = {}) => Functions.httpsCallable(functions, name)(data).then((r) => r.data);
    if (cfg.emulator) {
      if (!['localhost', '127.0.0.1'].includes(location.hostname) || cfg.firebase.projectId !== 'demo-streak')
        throw Error('Emulator builds run on loopback only.');
      Auth.connectAuthEmulator(auth, 'http://127.0.0.1:9198');
      F.connectFirestoreEmulator(db, '127.0.0.1', 8188);
    }
    async function authenticate(providerId, operation = 'signIn') {
      const apple = providerId === 'apple.com';
      const provider = apple ? new Auth.OAuthProvider('apple.com') : new Auth.GoogleAuthProvider();
      if (apple) provider.addScope('email');
      const target = operation === 'signIn' ? auth : auth.currentUser;
      if (!target) throw Error('Missing account');
      if (!native) {
        const popup = {
          signIn: Auth.signInWithPopup,
          link: Auth.linkWithPopup,
          verify: Auth.reauthenticateWithPopup,
        }[operation];
        const result = await popup(target, provider);
        return {
          user: result.user,
          accessToken: apple && Auth.OAuthProvider.credentialFromResult(result)?.accessToken,
        };
      }
      let credential, code;
      if (apple) {
        const rawNonce = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
          n.toString(16).padStart(2, '0'),
        ).join('');
        const nonce = Array.from(
          new Uint8Array(await crypto.subtle.digest('SHA-256', encode.encode(rawNonce))),
          (n) => n.toString(16).padStart(2, '0'),
        ).join('');
        const result = await native.apple({ nonce });
        code = result.code;
        credential = provider.credential({ idToken: result.token, rawNonce });
      } else {
        const google = await native.google();
        credential = Auth.GoogleAuthProvider.credential(google.token);
      }
      const exchange = {
        signIn: Auth.signInWithCredential,
        link: Auth.linkWithCredential,
        verify: Auth.reauthenticateWithCredential,
      }[operation];
      const result = await exchange(target, credential);
      return { user: result.user, code };
    }
    $('google-form').hidden = false;
    $('abtn').hidden = !cfg.apple;
    $('join-title').textContent = 'Sign in to Streak';
    await auth.authStateReady();
    let user = auth.currentUser;
    if (!user)
      user = await new Promise((resolve) => {
        message('');
        busy(false);
        const login = async (providerId) => {
          busy(true);
          message('Signing in…');
          try {
            resolve((await authenticate(providerId)).user);
          } catch (err) {
            message(
              err.code === 'auth/popup-blocked'
                ? 'Open Streak in your browser and allow the sign-in window.'
                : err.code === 'auth/account-exists-with-different-credential'
                  ? 'Sign in with your original method and link this login from Settings.'
                  : 'Sign-in didn’t finish. Try again.',
            );
            busy(false);
          }
        };
        $('gbtn').onclick = () => login('google.com');
        $('abtn').onclick = () => login('apple.com');
      });

    const uid = user.uid;
    const owner = F.doc(db, 'users', uid);
    const days = F.collection(owner, 'days');
    const access = F.doc(db, 'entitlements', uid);
    let initial;
    try {
      initial = await Promise.all([
        F.getDocFromServer(owner),
        F.getDocsFromServer(days),
        F.getDocFromServer(access),
      ]);
    } catch (err) {
      if (!native || err.code !== 'unavailable') throw err;
      initial = await Promise.all([
        F.getDocFromCache(owner).catch(() => ({ data: () => null })),
        F.getDocsFromCache(days),
        F.getDocFromCache(access).catch(() => ({ data: () => null })),
      ]);
      if (!initial[0].data() && !initial[1].size) throw err;
    }
    const [profile, history, subscription] = initial;
    const data = { ...profile.data(), days: {} };
    history.forEach((row) => {
      data.days[row.id] = row.data();
    });
    const valid = (record) => record?.plus === true && record.until?.toMillis?.() > Date.now();
    const methods = (user.providerData || []).map((m) => m.providerId);
    const usingApple = methods.includes('apple.com');
    const stops = [];
    let shuttingDown = false;
    const pendingTransactions = new Map();
    async function verifyItem(item) {
      if (auth.currentUser?.uid !== uid) throw Error('Signed out');
      if (!pendingTransactions.has(item.id)) {
        const job = call('streakVerifyApple', { signed: item.signed })
          .then(async (status) => {
            await native.finish({ id: item.id });
            return status.appleActive;
          })
          .finally(() => pendingTransactions.delete(item.id));
        pendingTransactions.set(item.id, job);
      }
      return pendingTransactions.get(item.id);
    }
    async function recover(manual = false) {
      const result = await (manual ? native.restore() : native.pending());
      const responses = await Promise.allSettled(result.items.map(verifyItem));
      if (responses.some((r) => r.value)) return 'restored';
      if (responses.some((r) => r.status === 'rejected')) throw Error('Verification failed');
      return 'empty';
    }
    async function exit() {
      shuttingDown = true;
      for (const stop of stops) stop?.();
      await window.StreakAlerts?.clear().catch(() => {});
      if (native) await native.logout().catch(() => {});
      await Auth.signOut(auth);
      if (native) {
        await F.terminate(db).catch(() => {});
        await F.clearIndexedDbPersistence(db).catch(() => {});
      }
      location.reload();
    }
    const account = {
      native: !!native,
      store: !!native && cfg.store === true,
      webSales: !native && cfg.webSales === true,
      identity:
        methods.length > 1
          ? 'Google and Apple linked'
          : usingApple
            ? 'Signed in with Apple'
            : 'Signed in with Google',
      linkProvider: cfg.apple && methods.length === 1 ? (usingApple ? 'Google' : 'Apple') : '',
      async link() {
        await authenticate(usingApple ? 'google.com' : 'apple.com', 'link');
        await user.getIdToken(true);
        location.reload();
      },
      canDelete: !!cfg.deletion,
      async remove() {
        if (!cfg.deletion) throw Error('Deletion unavailable');
        const fresh = await authenticate(usingApple ? 'apple.com' : 'google.com', 'verify');
        if (fresh.user.uid !== uid) throw Error('Wrong account');
        await user.getIdToken(true);
        if (usingApple && !native) {
          if (!fresh.accessToken) throw Error('Sign in with Apple again.');
          await Auth.revokeAccessToken(auth, fresh.accessToken);
        }
        const remove = cfg.webSales
          ? 'streakDeleteWithWebBilling'
          : usingApple && native
            ? 'streakDeleteAppleAccount'
            : 'streakDeleteAccount';
        await call(remove, {
          confirm: 'DELETE',
          code: fresh.code || null,
          appleRevoked: usingApple && !native,
          nativeApple: !!native && usingApple,
          cancelWeb: !!cfg.webSales,
        });
        clearDevice(uid, false);
        await exit();
      },
      async getPrice() {
        return (await native.price()).price;
      },
      async restore() {
        return recover(true);
      },
      async storeAction() {
        if (account.subscription?.appleActive) {
          await native.manage();
          return 'managed';
        }
        if (!account.store || account.plus || account.subscription?.needsPortal) throw Error('Unavailable');
        const binding = await call('streakPurchaseAccount');
        if (!binding.canPurchase) return 'active';
        const previous = await recover();
        if (previous === 'restored') return previous;
        const result = await native.purchase({ token: binding.token });
        if (result.state !== 'purchased') return result.state;
        return (await verifyItem(result)) ? 'purchased' : 'empty';
      },
      sync(update, onError) {
        if (!F.onSnapshot || !cfg.firebase.appId) return;
        stops.push(
          F.onSnapshot(
            owner,
            (doc) => {
              if (!shuttingDown && !doc.metadata.hasPendingWrites && doc.exists())
                update('profile', doc.data());
            },
            onError,
          ),
        );
        stops.push(
          F.onSnapshot(
            days,
            (snap) => {
              if (shuttingDown) return;
              const changed = {};
              for (const { doc, type } of snap.docChanges()) {
                if (!doc.metadata.hasPendingWrites && type !== 'removed') changed[doc.id] = doc.data();
              }
              if (Object.keys(changed).length) update('days', changed);
            },
            onError,
          ),
        );
      },
      uid,
      name: user.displayName || user.email || 'Streak member',
      preview: false,
      data,
      plus: valid(subscription.data()),
      subscription: subscription.data(),
      async save(snapshot, part) {
        if (auth.currentUser?.uid !== uid) throw Error('Sign in again.');
        const { ex, goals, days: logs, pu, book } = snapshot;
        if (part === 'profile')
          return F.setDoc(owner, account.plus ? { ex, goals, pu, book } : { goals, pu }, { merge: true });
        if (part) return F.setDoc(F.doc(days, part), logs[part]);
        // Restore a backup in bounded batches. Free can restore check-ins and goals.
        const items = Object.entries(logs);
        for (let n = 0; n < Math.max(1, items.length); n += 400) {
          const batch = F.writeBatch(db);
          if (n === 0)
            batch.set(owner, account.plus ? { ex, goals, pu, book } : { goals, pu }, { merge: true });
          for (const [day, entry] of items.slice(n, n + 400)) {
            if (account.plus) batch.set(F.doc(days, day), entry);
            else if (entry.complete && !data.days[day]?.complete)
              batch.set(F.doc(days, day), {
                ...entry,
                date: day,
                done: entry.done,
                labels: entry.labels,
                quick: true,
                complete: true,
                u: entry.u,
              });
          }
          await batch.commit();
        }
      },
      flush: () => F.waitForPendingWrites(db),
      signOut: exit,
      watch(change, error) {
        let timer;
        if (account.store) {
          native.addListener('storeChanged', () => recover().catch(error));
          recover().catch(error);
        }
        stops.push(() => clearTimeout(timer));
        stops.push(
          F.onSnapshot(
            access,
            (snap) => {
              clearTimeout(timer);
              const record = snap.data();
              const update = () => {
                account.subscription = record;
                account.plus = valid(record);
                change();
              };
              update();
              if (account.plus) {
                const expiry = record.until.toMillis();
                const checkExpiry = () => {
                  if (expiry <= Date.now()) update();
                  else timer = setTimeout(checkExpiry, Math.min(expiry - Date.now(), 86400000));
                };
                checkExpiry();
              }
            },
            () => {
              account.plus = false;
              change();
              error();
            },
          ),
        );
        stops.push(
          Auth.onAuthStateChanged(auth, (current) => {
            if (!shuttingDown && current?.uid !== uid) location.reload();
          }),
        );
      },
      async billing(action) {
        if (!account.webSales || (account.subscription?.appleActive && !account.subscription?.needsPortal))
          throw Error('Unavailable');
        const result = await call('streakBilling', { action });
        const url = new URL(result.url);
        if (!['https://checkout.stripe.com', 'https://billing.stripe.com'].includes(url.origin))
          throw Error('Invalid billing destination');
        location.assign(url.href);
      },
    };
    return account;
  }
  async function start() {
    $('gate-flame').innerHTML = Flame.drawing('', 0);
    if (!cfg.native && 'serviceWorker' in navigator && ['http:', 'https:'].includes(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    try {
      if (cfg.mode === 'preview') return await preview();
      if (cfg.mode !== 'google') throw Error('Account configuration unavailable.');
      return await google();
    } catch (err) {
      message('Unable to open your account. Check your connection and retry.');
      $('retry-login').hidden = false;
      $('retry-login').onclick = () => location.reload();
      console.warn('Account initialization failed', err.code || err.name);
      return new Promise(() => {});
    }
  }
  return { start };
})();

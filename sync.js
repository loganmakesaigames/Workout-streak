// Codes for preview profiles. A code signs in on any device and keeps them all in step. It never
// leaves the devices: it unlocks the data and names the online record, so the database only ever
// holds something nobody can read or look up without the code.
const Sync = (() => {
  const cfg = window.STREAK_CONFIG?.sync;
  // No I, L, O, U, 0 or 1, because they are easy to mix up when typing from another screen.
  const letters = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
  const size = 12;
  // The first codes had 16 characters and still work.
  const sizes = [12, 16];
  const encode = new TextEncoder();
  const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const pack = (bytes) => {
    let str = '';
    for (let i = 0; i < bytes.length; i += 8192) str += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(str);
  };
  const unpack = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));

  function newCode() {
    let code = '';
    while (code.length < size) {
      const n = crypto.getRandomValues(new Uint8Array(1))[0];
      if (n < 240) code += letters[n % letters.length];
    }
    return code;
  }
  const show = (code) => code.replace(/(.{4})(?=.)/g, '$1-');
  function clean(text) {
    const code = String(text).toUpperCase().replace(/[^A-Z0-9]/g, '');
    return sizes.includes(code.length) && [...code].every((c) => letters.includes(c)) ? code : '';
  }
  async function derive(code) {
    const material = await crypto.subtle.importKey('raw', encode.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: encode.encode('streak-sync-v1'), iterations: 600000, hash: 'SHA-256' },
        material,
        512,
      ),
    );
    return { code, key: pack(bits.subarray(0, 32)), id: hex(bits.subarray(32)) };
  }

  // Joins two copies. Each day and the routine keep whichever version was changed last.
  function combine(mine, theirs) {
    const days = {};
    let pull = false,
      push = false;
    for (const k of new Set([...Object.keys(mine.days || {}), ...Object.keys(theirs.days || {})])) {
      const a = mine.days?.[k],
        b = theirs.days?.[k];
      const when = (d) => (d ? +d.u || 0 : -1);
      days[k] = when(b) > when(a) ? b : a;
      if (when(b) > when(a)) pull = true;
      if (when(a) > when(b)) push = true;
    }
    const newer = (+theirs.pu || 0) > (+mine.pu || 0);
    if (newer) pull = true;
    if ((+mine.pu || 0) > (+theirs.pu || 0)) push = true;
    const plan = newer ? theirs : mine;
    return { pull, push, data: { v: 2, ex: plan.ex, book: plan.book, goals: plan.goals, pu: +plan.pu || 0, days } };
  }

  class SyncError extends Error {
    constructor(code) {
      super(code);
      this.code = code;
    }
  }
  function store(link) {
    const root = `projects/${cfg.project}/databases/(default)/documents`;
    const name = `${root}/streak-sync/${link.id}`;
    const base = (cfg.url || 'https://firestore.googleapis.com') + '/v1/';
    const key = crypto.subtle.importKey('raw', unpack(link.key), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const algorithm = (iv) => ({ name: 'AES-GCM', iv, additionalData: encode.encode(link.id) });
    async function call(path, options) {
      let res;
      try {
        res = await fetch(base + path, { cache: 'no-store', referrerPolicy: 'no-referrer', ...options });
      } catch {
        throw new SyncError('offline');
      }
      if (res.ok || res.status === 404) return res;
      const status = (await res.json().catch(() => null))?.error?.status;
      // Another device saved first. The caller reads again and retries.
      if (res.status === 409 || res.status === 412 || status === 'FAILED_PRECONDITION' || status === 'ABORTED')
        throw new SyncError('changed');
      throw new SyncError(res.status === 429 ? 'busy' : 'refused');
    }
    return {
      // Asks only when the record last changed, which costs almost no data.
      async version() {
        const res = await call(name + '?mask.fieldPaths=v');
        return res.status === 404 ? '' : (await res.json()).updateTime;
      },
      async read() {
        const res = await call(name);
        if (res.status === 404) return null;
        const doc = await res.json();
        try {
          const plain = await crypto.subtle.decrypt(
            algorithm(unpack(doc.fields.iv.stringValue)),
            await key,
            unpack(doc.fields.data.stringValue),
          );
          return { version: doc.updateTime, data: JSON.parse(new TextDecoder().decode(plain)) };
        } catch {
          throw new SyncError('unreadable');
        }
      },
      async write(data, version) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const cipher = await crypto.subtle.encrypt(algorithm(iv), await key, encode.encode(JSON.stringify(data)));
        // Saved only if nobody else has saved since `version` was read.
        const res = await call(root + ':commit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            writes: [
              {
                update: {
                  name,
                  fields: {
                    v: { integerValue: '1' },
                    iv: { stringValue: pack(iv) },
                    data: { stringValue: pack(new Uint8Array(cipher)) },
                  },
                },
                currentDocument: version ? { updateTime: version } : { exists: false },
              },
            ],
          }),
        });
        if (res.status === 404) throw new SyncError('refused');
        return (await res.json()).writeResults[0].updateTime;
      },
      remove: () => call(name, { method: 'DELETE' }),
    };
  }

  const ready = () => !!cfg?.project && !!window.crypto?.subtle;
  // Checks a typed code and works out its key, without needing a connection.
  async function openLink(text) {
    const code = clean(text);
    if (!code) throw new SyncError('code');
    return derive(code);
  }
  async function fetchCopy(from) {
    const saved = await store(from).read();
    if (!saved) throw new SyncError('missing');
    return saved.data;
  }

  // `app` is the open profile: snapshot() returns its data, adopt(data) takes in newer data,
  // link is its code, if it has one, and keep(link) saves a new one.
  function attach(app) {
    if (!ready()) return null;
    const slot = 'streak-preview-' + app.uid + '-sync';
    let link = app.link || null,
      remote = null,
      version = '',
      running = null,
      again = false,
      waiting = false, // a change here that isn't online yet
      timer = 0,
      last = 0,
      problem = '';
    // The first version kept the code outside the encrypted record. Move it in.
    try {
      const old = app.keep && JSON.parse(localStorage.getItem(slot));
      if (!link && old?.id && old.key) app.keep((link = old));
      if (old) localStorage.removeItem(slot);
    } catch {}
    if (link) remote = store(link);
    const changed = () => app.changed?.(me.state());

    async function round() {
      const target = remote;
      if (version && !waiting && (await target.version()) === version) return void (last = Date.now());
      for (let tries = 0; ; tries++) {
        const saved = await target.read();
        if (target !== remote) return;
        // Someone deleted the online copy from another device, which ends sync here too.
        if (!saved && link.live) {
          use(null);
          throw new SyncError('ended');
        }
        waiting = false;
        const { pull, push, data } = combine(app.snapshot(), saved?.data || {});
        try {
          if (push || !saved) version = await target.write(data, saved?.version);
          else version = saved.version;
        } catch (err) {
          waiting = true;
          if (err.code === 'changed' && tries < 4) continue;
          throw err;
        }
        if (target !== remote) return;
        if (pull) await app.adopt(data);
        last = Date.now();
        if (!link.live) app.keep((link = { ...link, live: true }));
        return;
      }
    }
    // One round at a time. A change made during a round starts another when it ends.
    function run() {
      if (!remote) return Promise.resolve();
      if (running) {
        again = true;
        return running;
      }
      running = round()
        .then(
          () => (problem = ''),
          (err) => (problem = err.code || 'refused'),
        )
        .finally(() => {
          running = null;
          clearTimeout(timer);
          // Quicker while someone is looking, slower in the background, and gentle after a problem.
          if (remote) timer = setTimeout(run, again ? 50 : problem ? 60000 : document.hidden ? 120000 : 30000);
          again = false;
          changed();
        });
      return running;
    }
    function use(next) {
      link = next;
      version = '';
      last = 0;
      problem = '';
      waiting = false;
      remote = link && store(link);
      app.keep(link);
    }
    const me = {
      state: () => ({ on: !!link, code: link ? show(link.code) : '', last, problem, busy: !!running }),
      run,
      // Called after every saved change.
      touch() {
        waiting = true;
        return run();
      },
      async start() {
        if (!link) use(await derive(newCode()));
        await run();
        // Nothing was saved online, so there is no code to hand out yet.
        if (!version) {
          const why = problem || 'refused';
          use(null);
          changed();
          throw new SyncError(why);
        }
        return me.state();
      },
      async join(text) {
        const next = await openLink(text);
        await fetchCopy(next);
        use(next);
        await run();
        return me.state();
      },
      async stop(erase) {
        if (erase && remote) await remote.remove();
        clearTimeout(timer);
        use(null);
        changed();
      },
    };
    document.addEventListener('visibilitychange', run);
    addEventListener('online', run);
    addEventListener('focus', run);
    run();
    return me;
  }

  const WHY = {
    offline: 'No connection. Your changes are saved here and sync when you’re back online.',
    code: 'That code isn’t complete. It has 12 letters and numbers.',
    ended: 'The online copy was deleted from another device, so sync is off. Your workouts are still here.',
    missing: 'No device uses that code. Check it for typos.',
    unreadable: 'The online copy couldn’t be opened. Stop syncing, then start again with a new code.',
    busy: 'Sync is busy. It tries again by itself.',
    refused: 'Sync isn’t available right now. Your changes are saved on this device.',
  };
  const explain = (code) => WHY[code] || WHY.refused;
  return { attach, combine, clean, show, newCode, derive, explain, ready, link: openLink, fetch: fetchCopy, current: null };
})();

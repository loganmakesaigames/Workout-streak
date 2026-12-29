// Help is available both before sign-in and inside Settings.
document.addEventListener('click', (event) => {
  const key = event.target.closest('[data-info]')?.dataset.info;
  if (!['help', 'terms', 'privacy'].includes(key)) return;
  const dialog = document.createElement('dialog');
  const title = { help: 'Help & support', terms: 'Terms of use', privacy: 'Privacy policy' }[key];
  dialog.className = 'help-dialog';
  dialog.setAttribute('aria-label', title);
  dialog.innerHTML =
    '<div class="modal-head"><h2>' +
    title +
    '</h2><button aria-label="Close" class="round">×</button></div><iframe title="' +
    title +
    '" src="support.html#' +
    key +
    '"></iframe>';
  document.body.append(dialog);
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
});
function runStreak(account) {
  const $ = (s) => document.querySelector(s),
    $$ = (s) => document.querySelectorAll(s);
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const pad = (n) => String(n).padStart(2, '0');
  const key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = (k) => {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const mon = (d) => add(d, -((d.getDay() + 6) % 7));
  const tk = () => key(new Date());
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = motionPreference.matches;
  const CROSS = '<svg class="icon x" aria-hidden="true"><use href="#i-x"/></svg>';
  const TITLES = { today: 'Today', prog: 'Progress', set: 'Settings' };
  // Right after an update a browser can briefly pair this file with an older page that has no sync.
  const Link = typeof Sync !== 'undefined' && $('#sync-panel') ? Sync : null;
  const LS = 'streak-' + (account.preview ? 'preview-' : 'google-') + account.uid,
    DAYKEY = /^\d{4}-\d\d-\d\d$/;
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // Exercise order: power moves while fresh, then big lower-body lifts, then upper-body compounds
  // (chest and back before shoulders, alternating push and pull), then small muscles, core, cardio last.
  // [label, group, size within group, movement pattern]
  const TYPES = {
    power: ['Power', 0, 0, 'power'],
    legs: ['Legs', 1, 0, 'legs'],
    push: ['Push', 2, 0, 'push'],
    pull: ['Pull', 2, 0, 'pull'],
    shoulders: ['Shoulders', 2, 1, 'push'],
    other: ['Other', 3, 0, 'other'],
    iso: ['Isolation', 4, 0, 'iso'],
    core: ['Core', 5, 0, 'core'],
    cardio: ['Cardio', 6, 0, 'cardio'],
  };
  const RULES = [
    [
      'power',
      /\b(box jumps?|jump squats?|squat jumps?|broad jumps?|tuck jumps?|jumping lunges?|plyo\w*|clap push[- ]?ups?|explosive|power cleans?|cleans?|snatch\w*|ball slams?|slams?|med(icine)? ball|kettlebell swings?|kb swings?|swings?|skaters?)\b/,
    ],
    [
      'core',
      /\b(sit[- ]?ups?|crunch\w*|planks?|leg raises?|knee raises?|flutter kicks?|russian twists?|mountain climbers?|dead ?bugs?|v[- ]?ups?|hollow\w*|ab wheel|roll[- ]?outs?|toe touch\w*|bird ?dogs?|supermans?|abs?|core|obliques?|side bends?|l[- ]?sits?)\b/,
    ],
    [
      'shoulders',
      /\b(shoulder press\w*|overhead press\w*|ohp|military press\w*|arnold\w*|push press\w*|pike push[- ]?ups?|handstand\w*)\b/,
    ],
    [
      'iso',
      /\b(curls?|hammer\w*|concentration|preacher|triceps?|skull ?crushers?|kickbacks?|extensions?|lateral raises?|side raises?|front raises?|rear delts?|reverse fl(y|ies|yes)|fl(y|ies|yes)|raises?|shrugs?|calf|calves|wrists?|forearms?|pullovers?|wall sits?)\b/,
    ],
    ['pull', /\b(rows?|pull[- ]?ups?|chin[- ]?ups?|pull ?downs?|lat pull\w*|face pulls?|renegade\w*)\b/],
    [
      'legs',
      /\b(squats?|deadlifts?|rdls?|romanian|lunges?|step[- ]?ups?|hip thrusts?|glute bridges?|bridges?|good mornings?|thrusters?|leg press\w*|pistols?|bulgarian|sumo|goblet)\b/,
    ],
    ['push', /\b(push[- ]?ups?|press[- ]?ups?|bench\w*|floor press\w*|chest press\w*|dips?|press\w*)\b/],
    [
      'cardio',
      /\b(run\w*|jog\w*|sprints?|jumping jacks?|jump ?rope|skipping|high knees|burpees?|bike|biking|cycling|cardio|stairs?|walk\w*|swim\w*|elliptical|treadmill)\b/,
    ],
  ];
  const detect = (n) => {
    const match = Catalog.match(n).item;
    if (match) return match.type;
    const s = String(n).toLowerCase();
    for (const [t, r] of RULES) if (r.test(s)) return t;
    return 'other';
  };
  const typeOf = (e) => (e.type && e.type !== 'auto' && TYPES[e.type] ? e.type : detect(e.name));
  function order(list) {
    const items = list
      .map((e, i) => {
        const T = TYPES[typeOf(e)];
        return { e, i, g: T[1], s: T[2], p: T[3] };
      })
      .sort((a, b) => a.g - b.g || a.s - b.s || a.i - b.i);
    const out = [];
    while (items.length) {
      let j = 0;
      const prev = out.length ? out[out.length - 1].p : '';
      if (items[0].p === prev) {
        const k = items.findIndex((x) => x.g === items[0].g && x.p !== prev);
        if (k > 0) j = k;
      }
      out.push(items.splice(j, 1)[0]);
    }
    return out.map((x) => x.e);
  }

  // Original default routine. Keep IDs stable across versions.
  const DEF = [
    ['squat', 'Goblet squats', '25 lb', 20],
    ['curl', 'Bicep curls', 'each arm', 20],
    ['press', 'Shoulder presses', '', 20],
    ['push', 'Push-ups', '', 10],
    ['sit', 'Sit-ups', '', 20],
  ].map(([id, name, note, reps]) => ({ id, name, note, reps, start: reps, type: 'auto' }));
  const fresh = () => DEF.map((e) => ({ ...e }));
  const S = {
    book: Training.restore(null, fresh()),
    get ex() {
      return Training.active(this.book).ex;
    },
    set ex(value) {
      Training.active(this.book).ex = value;
    },
    goals: [{ from: '', goal: 3 }],
    days: {},
    pu: 0,
    ready: false,
  };
  let shown = tk(),
    dirty = false,
    tt = 0;

  const note = (m, e) => {
    const n = $('#note');
    n.textContent = m;
    n.dataset.err = e ? '1' : '';
  };
  const toast = (m) => {
    const t = $('#toast');
    t.textContent = m;
    t.hidden = false;
    clearTimeout(tt);
    tt = setTimeout(() => {
      t.hidden = true;
    }, 2800);
  };
  const goalFor = (wk) => {
    let g = 3;
    for (const e of S.goals) if (e.from <= wk) g = e.goal;
    return g;
  };
  const cleanDay = (k, d) => ({
    date: k,
    done: Object.fromEntries(
      Object.entries(d.done).filter(([id, n]) => Number.isInteger(n) && n >= 1 && n <= 49950),
    ),
    labels: d.labels || {},
    ...(Array.isArray(d.finished)
      ? { finished: d.finished.filter((id) => typeof id === 'string') }
      : d.complete && !d.quick
        ? { finished: ['main'] }
        : {}),
    complete: !!d.complete,
    quick: !!d.quick && !!d.complete,
    u: +d.u || 0,
  });

  function apply(v) {
    if (Array.isArray(v.ex)) {
      const rows = Training.exercises(v.ex);
      if (rows.length) S.book = Training.restore(v.book, rows);
    }
    if (Array.isArray(v.goals) && v.goals.length)
      S.goals = v.goals
        .map((g) => ({ from: String(g.from || ''), goal: clamp(Math.round(+g.goal) || 3, 1, 7) }))
        .sort((a, b) => (a.from < b.from ? -1 : 1));
    if (v.days && typeof v.days === 'object') {
      const days = {};
      for (const k in v.days) {
        const d = v.days[k];
        if (DAYKEY.test(k) && d && d.done && typeof d.done === 'object') days[k] = cleanDay(k, d);
      }
      S.days = days;
    }
    if ('pu' in v) S.pu = +v.pu || 0;
  }

  // Merge workouts saved by the original app into an account that was made without importing them.
  // Nothing already in the account is removed, and the original record is left in place.
  function adopt(old) {
    const names = new Map(Training.exercises(old.ex).map((e) => [e.id, e]));
    const finished = (d) => d.finished || (d.complete && !d.quick ? ['main'] : []);
    for (const [k, raw] of Object.entries(old.days || {})) {
      if (!DAYKEY.test(k) || !raw?.done || typeof raw.done !== 'object') continue;
      const was = cleanDay(k, raw),
        now = S.days[k];
      for (const id in was.done)
        if (!was.labels[id] && names.has(id))
          was.labels = { ...was.labels, [id]: { name: names.get(id).name, note: names.get(id).note } };
      if (!now) {
        S.days[k] = was;
        continue;
      }
      const list = [...new Set([...finished(was), ...finished(now)])];
      S.days[k] = {
        ...was,
        ...now,
        done: { ...was.done, ...now.done },
        labels: { ...was.labels, ...now.labels },
        finished: list,
        complete: was.complete || now.complete,
        quick: (was.quick || now.quick) && !list.length,
        u: Math.max(was.u, now.u),
      };
    }
    const untouched =
      S.book.items.length === 1 &&
      S.ex.length === DEF.length &&
      DEF.every((e, i) => S.ex[i].id === e.id && S.ex[i].name === e.name && S.ex[i].reps === e.reps);
    const rows = [...names.values()];
    if (rows.length && untouched) S.book = Training.restore(old.book, rows);
    else if (rows.length) Training.make(S.book, 'Earlier workout', rows);
    if (Array.isArray(old.goals)) {
      const goals = new Map(old.goals.map((g) => [String(g.from || ''), g.goal]));
      for (const g of S.goals) if (g.from || !goals.has('')) goals.set(g.from, g.goal);
      apply({ goals: [...goals].map(([from, goal]) => ({ from, goal })) });
    }
    S.pu = Date.now();
    account.plus = true;
  }

  // Streak = workouts done since the last week that missed its goal.
  // The current week never resets (it is still in progress), nor does the first week.
  function stats() {
    const t = tk(),
      cur = mon(new Date()),
      ck = key(cur);
    const done = new Set(Object.keys(S.days).filter((k) => S.days[k].complete && k <= t));
    const ks = Object.keys(S.days).sort();
    const first = mon(parse(ks.length && ks[0] < t ? ks[0] : t));
    const cnt = (w) => {
      let n = 0;
      for (let i = 0; i < 7; i++) if (done.has(key(add(w, i)))) n++;
      return n;
    };
    let s = 0,
      best = 0;
    for (let w = first; w <= cur; w = add(w, 7)) {
      const n = cnt(w),
        wk = key(w);
      if (wk === ck || +w === +first || n >= goalFor(wk)) {
        s += n;
        best = Math.max(best, s);
      } else {
        best = Math.max(best, s + n);
        s = 0;
      }
    }
    return {
      s,
      best,
      total: done.size,
      week: cnt(cur),
      goal: goalFor(ck),
      first: +first === +cur,
      done,
      cur,
      t,
    };
  }
  const doneToday = () => {
    const d = S.days[tk()];
    return d ? S.ex.filter((e) => d.done[e.id] != null).length : 0;
  };

  const icon = (id) => `<svg class="icon ${id}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const prefsKey = LS + '-prefs';
  function read(k) {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  }
  function write(k, v) {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  }
  const styles = Flame.colors;
  const prefs = { skin: 0, rest: 60, sound: false, ...read(prefsKey) };
  if (!Number.isInteger(prefs.skin) || !styles[prefs.skin]) prefs.skin = 0;
  if (![0, 30, 45, 60, 90, 120, 180].includes(prefs.rest)) prefs.rest = 60;
  function applyPrefs() {
    const [name] = styles[prefs.skin];
    document.documentElement.style.cssText = Flame.theme(prefs.skin);
    $('#skin-name').textContent = name;
    $('#rest-time').value = prefs.rest;
    $('#sound-status').textContent = prefs.sound ? 'On' : 'Off';
    for (const b of [$('#audio'), $('#sound-pref')]) b.setAttribute('aria-pressed', !!prefs.sound);
    $('#audio').innerHTML = icon(prefs.sound ? 'volume-2' : 'volume-x');
    $('#audio').title = prefs.sound ? 'Mute sounds' : 'Enable sounds';
    write(prefsKey, prefs);
  }
  let audioCtx;
  function primeSound() {
    if (!prefs.sound) return;
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    } catch {}
  }
  function chime(type) {
    if (!prefs.sound) return;
    primeSound();
    if (!audioCtx) return;
    const notes = { check: [740], rep: [440], done: [554, 830], alarm: [784, 1047, 784] };
    notes[type].forEach((hz, i) => {
      const a = audioCtx,
        t = a.currentTime + i * 0.105,
        o = a.createOscillator(),
        g = a.createGain();
      o.type = 'sine';
      o.frequency.value = hz;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (type === 'rep' ? 0.08 : 0.22));
      o.connect(g);
      g.connect(a.destination);
      o.start(t);
      o.stop(t + 0.3);
    });
  }
  function toggleSounds() {
    prefs.sound = !prefs.sound;
    applyPrefs();
    chime('check');
  }
  $('#audio').onclick = toggleSounds;
  $('#sound-pref').onclick = toggleSounds;
  $('#rest-time').onchange = (e) => {
    prefs.rest = Number(e.target.value);
    applyPrefs();
  };
  applyPrefs();

  const G = $('#guy'),
    modal = $('#modal'),
    content = $('#content');
  G.innerHTML = Flame.drawing();

  // A stride lasts a full left-right cycle. Angles are absolute, so a shin can
  // fold back independently and the sole can level out before ground contact.
  const toon = G.querySelector('.toon');
  const part = (name) => toon.querySelector('.' + name);
  const [body, head, crest, ties, eyes, sparks, forward, back, wind] = [
    'stride',
    'head',
    'plume',
    'ties',
    'eyes',
    'embers',
    'drive',
    'swing',
    'wind',
  ].map(part);
  const legs = ['near-leg', 'far-leg'].map((name) => {
    const thigh = part(name);
    return [thigh, thigh.querySelector('.calf'), thigh.querySelector('.shoe')];
  });
  // thigh, shin, foot angle (degrees)
  const frames = [
    [-10, 103, 2],
    [15, 69, -9],
    [56, 86, 2],
    [105, 118, 36],
    [142, 184, 61],
    [89, 222, 83],
    [37, 185, 64],
    [-4, 143, 23],
  ];
  function placeLeg(nodes, phase) {
    const [thigh, calf, shoe] = nodes;
    const i = Math.floor(phase);
    const start = frames[i % 8],
      end = frames[(i + 1) % 8];
    const [a, b, c] = start.map((angle, j) => angle + (end[j] - angle) * (phase - i));
    thigh.setAttribute('transform', 'translate(116 172) rotate(' + a + ')');
    calf.setAttribute('transform', 'translate(49 0) rotate(' + (b - a) + ')');
    shoe.setAttribute('transform', 'translate(48 0) rotate(' + (c - b) + ')');
  }
  let visible = true,
    stepping = false,
    previous = 0,
    blinkAt = 2400,
    playAt = 0,
    duration = 1,
    moodT = 0,
    shownS = null;
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
  }).observe(toon);
  const rotate = (angle, x, y) => 'rotate(' + angle.toFixed(2) + ' ' + x + ' ' + y + ')';
  const move = (x, y) => 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')';
  let frame;
  function animateFlame(now) {
    frame = requestAnimationFrame(animateFlame);
    if (!visible || document.hidden || modal.open || $('#v-today').hidden || now - previous < 25) return;
    previous = now;
    const { sin, cos, PI } = Math,
      t = now / 1000,
      pose = toon.dataset.pose;
    const p = clamp((now - playAt) / duration, 0, 1);
    const resting = pose === 'rest',
      run = pose === 'sprint' || pose === 'cheer';
    const ramp = Math.min(1, 10 * p, 10 * (1 - p));
    const power = run ? ramp * ramp * (3 - 2 * ramp) : 0;
    const drive = pose === 'lift' ? sin(p * PI) ** 2 : 0;
    // Start and finish on the same pose, letting the runner lean in first.
    const cycle = run ? clamp((p - 0.06) / 0.88, 0, 1) * (pose === 'cheer' ? 2 : 3) : 0;
    const kick = (power * (1 - cos(cycle * PI * 2))) / 2;
    // Reserve room for full extension. Hips are lowest at mid-stance.
    const scale = 1 - power * 0.145;
    const drop = power * (12 + 3 * cos(cycle * PI * 4));
    const breath = sin(t * (resting ? 2.5 : 3.7));
    const bob = (resting ? 4 : 2) * breath - drop - drive * 7;
    body.setAttribute(
      'transform',
      move(2 * sin(t * 2.1) + power * 9, bob) +
        rotate(-drive * 5, 140, 155) +
        'translate(148 100) scale(' +
        scale +
        ') translate(-148 -100)',
    );
    head.setAttribute(
      'transform',
      rotate(1.4 * breath + drive * 5 + (resting ? 6 : 0) - 3 * power, 157, 128),
    );
    crest.setAttribute('transform', rotate(2.3 * sin(t * 6.5) + 1.8 * sin(t * 4) + 6 * power, 164, 84));
    ties.setAttribute('transform', rotate(4 * sin(t * 9) + power * 6 * sin(t * 19), 107, 90));
    sparks.setAttribute('transform', move(5 * sin(t * 4) + power * 3, 3 * sin(t * 6) + bob + power * 16));
    wind.setAttribute('transform', move(-power * 22 - 4 * breath, bob));
    if (now > blinkAt + 160) blinkAt = now + 2900 + Math.random() * 3300;
    const blink = clamp(1 - Math.abs(now - blinkAt - 80) / 80, 0, 0.94);
    eyes.setAttribute('transform', move(0, 105 * blink) + 'scale(1 ' + (1 - blink) + ')');
    forward.setAttribute('transform', rotate(139 * kick + breath * 2 - 18 * drive, 166, 135));
    back.setAttribute('transform', rotate(12 - 154 * kick - breath * 2 - 7 * drive, 120, 130));
    if (run || stepping) {
      placeLeg(legs[0], cycle * 8);
      placeLeg(legs[1], cycle * 8 + 4);
      stepping = run;
    }
  }
  function syncMotion() {
    cancelAnimationFrame(frame);
    reduce = motionPreference.matches;
    if (!reduce) frame = requestAnimationFrame(animateFlame);
    else {
      for (const node of [body, head, crest, ties, eyes, sparks, forward, wind])
        node.removeAttribute('transform');
      back.setAttribute('transform', rotate(12, 120, 130));
      placeLeg(legs[0], 0);
      placeLeg(legs[1], 4);
    }
  }
  motionPreference.addEventListener('change', syncMotion);
  syncMotion();
  function idleFlame() {
    toon.dataset.pose = clock ? 'rest' : '';
  }
  function setNum(s) {
    if (s === shownS) return;
    const el = $('#num');
    el.textContent = s;
    el.dataset.digits = String(s).length;
    if (shownS !== null && !reduce)
      el.animate(
        [
          { opacity: 0.5, translate: '0 6px' },
          { opacity: 1, translate: '0' },
        ],
        240,
      );
    shownS = s;
  }
  function react(action, ms = 1250) {
    clearTimeout(moodT);
    playAt = performance.now();
    duration = ms;
    toon.dataset.pose = action;
    moodT = setTimeout(() => {
      idleFlame();
      moodT = 0;
    }, ms);
  }
  function poke() {
    react('sprint', 1750);
    chime('rep');
  }

  function dayName(k) {
    return parse(k).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  }
  const stripes = [1, 10, 25];
  function hero(st) {
    setNum(st.s);
    // Derive stripes from history so they travel with an existing backup.
    stripes.forEach((goal, i) =>
      document.body.style.setProperty('--stripe-' + (i + 1), st.total >= goal ? 1 : 0),
    );
    $('#meta').textContent = 'Best ' + st.best + ' ' + (st.best === 1 ? 'day' : 'days');
    $('#wk').innerHTML = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      .map((name, j) => {
        const date = add(st.cur, j),
          k = key(date),
          d = st.done.has(k),
          partial = Object.keys(S.days[k]?.done || {}).length > 0;
        return `<button class="d${d ? ' done' : partial ? ' part' : ''}${k === st.t ? ' now' : ''}${k > st.t ? ' fut' : ''}" ${k > st.t ? 'disabled' : ''} data-date="${k}" aria-label="${dayName(k)}${d ? ', completed' : partial ? ', partial' : ''}"><span>${name}</span><i>${d ? icon('check') : date.getDate()}</i></button>`;
      })
      .join('');
    $('#msg').innerHTML = `<strong>${st.week}</strong> / ${st.goal} workout${st.goal === 1 ? '' : 's'}`;
    $('#goalUnit').textContent = st.goal === 1 ? 'workout a week' : 'workouts a week';
    $('#gm').disabled = st.goal === 1;
    $('#gp').disabled = st.goal === 7;
  }
  function illustrate(e) {
    const override = Moves.has(e.art) ? e.art : '';
    const key = override || Catalog.match(e.name).item?.id;
    const fallback = {
      legs: 'air',
      power: 'jumpSquat',
      shoulders: 'press',
      pull: 'row',
      push: 'push',
      iso: 'curl',
      cardio: 'run',
      core: 'plank',
    };
    return Moves(key || fallback[typeOf(e)]);
  }
  function picture(e) {
    return '<span class="pic">' + illustrate(e) + '</span>';
  }
  function details(e) {
    const label =
      e.type && e.type !== 'auto'
        ? TYPES[typeOf(e)][0]
        : Catalog.match(e.name).item?.label || TYPES[typeOf(e)][0];
    return [label, e.note].filter(Boolean).map(esc).join(' · ');
  }
  function repControl(e) {
    return `<div class="rep"><button class="pm act" data-d="-1" aria-label="One less rep, ${esc(e.name)}">${icon('minus')}</button><span class="n"><b>${e.reps}</b><small>reps</small></span><button class="pm act" data-d="1" aria-label="One more rep, ${esc(e.name)}">${icon('plus')}</button></div>`;
  }
  function buildList() {
    $('#list').innerHTML = order(S.ex)
      .map(
        (e) => `<li class="ex" data-id="${esc(e.id)}">
 <div class="exercise-info">
 <button class="pic-button" data-log aria-label="Log sets for ${esc(e.name)}">${picture(e)}</button>
 <button class="exercise act" aria-pressed="false"><span class="nm">${esc(e.name)}</span></button>
 <button class="sets-link" data-log aria-label="Log or edit sets for ${esc(e.name)}"></button>
 </div>
 ${repControl(e)}<button class="tick act" aria-pressed="false" aria-label="Mark ${esc(e.name)} complete"><span class="box">${icon('check')}</span></button></li>`,
      )
      .join('');
  }
  function refreshReps(root, e) {
    root.querySelector('.n b').textContent = e.reps;
    root.querySelector('.n small').textContent = e.reps === 1 ? 'rep' : 'reps';
    root.querySelector('[data-d="-1"]').disabled = e.reps <= 1;
    root.querySelector('[data-d="1"]').disabled = e.reps >= 999;
  }
  function list() {
    const d = S.days[tk()];
    let c = 0;
    for (const li of $('#list').children) {
      const e = S.ex.find((x) => x.id === li.dataset.id);
      if (!e) continue;
      const on = !!d && d.done[e.id] != null;
      if (on) c++;
      li.classList.toggle('on', on);
      li.querySelectorAll('.tick,.exercise').forEach((b) => b.setAttribute('aria-pressed', on));
      refreshReps(li, e);
      const meta = d?.labels?.[e.id],
        sets = Training.cleanSets(meta?.sets);
      li.classList.toggle('has-sets', !!sets.length);
      li.querySelector('.sets-link').textContent = sets.length
        ? sets.length + ' set' + (sets.length === 1 ? '' : 's') + ' · Edit'
        : (e.note ? e.note + ' · ' : '') + 'Log sets';
      if (sets.length) {
        const reps = Training.total(sets);
        li.querySelector('.n b').textContent = reps;
        li.querySelector('.n small').textContent = reps === 1 ? 'rep' : 'reps';
      }
    }
    $('#cnt').innerHTML = `<b>${c}</b> of ${S.ex.length} done`;
    $('#bar i').style.width = (c / S.ex.length) * 100 + '%';
    const finished = c === S.ex.length;
    $('#start').classList.toggle('finished', finished);
    $('#start').innerHTML = finished
      ? icon('circle-check') + 'View workout summary'
      : (c ? 'Continue workout' : 'Start workout') + icon('arrow');
  }
  function medals(st) {
    const tests = [
      ['flag', 'First spark', 'Finish your first workout', st.total >= 1],
      [
        'target',
        'On target',
        'Reach a weekly goal',
        Array.from(new Set([...st.done].map((d) => key(mon(parse(d)))))).some(
          (w) =>
            Array.from({ length: 7 }, (_, i) => st.done.has(key(add(parse(w), i)))).filter(Boolean).length >=
            goalFor(w),
        ),
      ],
      ['flame', 'Steady burn', 'Build a 7-day streak', st.best >= 7],
      ['trophy', 'Quarter century', 'Complete 25 workouts', st.total >= 25],
    ];
    $('#achieved').textContent = tests.filter((t) => t[3]).length + ' / ' + tests.length;
    $('#medals').innerHTML = tests
      .map(
        ([id, title, detail, won]) =>
          `<div class="badge${won ? ' won' : ''}">${icon(id)}<span>${title}<small>${detail}</small></span>${won ? icon('check') : ''}</div>`,
      )
      .join('');
  }
  const rowOf = (id) => [...$('#list').children].find((li) => li.dataset.id === id);
  function floater(li, dl) {
    if (!li) return;
    const b = li.querySelector('.n b');
    b.classList.remove('bump');
    void b.offsetWidth;
    b.classList.add('bump');
    if (reduce) return;
    const f = document.createElement('i');
    f.className = 'fl' + (dl < 0 ? ' dn' : '');
    f.textContent = dl > 0 ? '+1' : '−1';
    li.querySelector('.n').append(f);
    setTimeout(() => f.remove(), 800);
  }

  function hist(st) {
    const start = add(st.cur, -77);
    let h = '<span></span>' + ['M', '', 'W', '', 'F', '', 'S'].map((l) => `<span>${l}</span>`).join('');
    for (let w = 0; w < 12; w++) {
      const m = add(start, w * 7),
        lab = m.getDate() <= 7 || (w === 0 && add(m, 7).getDate() > 7);
      h += `<span>${lab ? m.toLocaleDateString('en-US', { month: 'short' }) : ''}</span>`;
      for (let j = 0; j < 7; j++) {
        const k = key(add(m, j)),
          d = S.days[k];
        const c = k > st.t ? 'f' : d && d.complete ? 'c' : d && Object.keys(d.done).length ? 'p' : '';
        h += `<button data-date="${k}" aria-label="${dayName(k)} ${c === 'c' ? 'complete' : c === 'p' ? 'partial' : ''}" title="${dayName(k)}" class="${c}${k === st.t ? ' t' : ''}" ${c === 'f' ? 'disabled' : ''}></button>`;
      }
    }
    $('#grid').innerHTML = h;
    $('#tot').textContent = st.total
      ? 'Select a day to see what you logged.'
      : 'Your workout history will fill in here.';
  }

  function trend() {
    const ks = Object.keys(S.days)
      .filter((k) => k <= tk())
      .sort();
    $('#trend').innerHTML = order(S.ex)
      .map((e) => {
        const pts = ks
          .filter((k) => S.days[k].done[e.id] != null)
          .map((k) => +S.days[k].done[e.id])
          .filter((n) => n > 0)
          .slice(-24);
        const lo = Math.min(...pts),
          hi = Math.max(...pts),
          y = (p) => (hi === lo ? 15 : 26 - ((p - lo) / (hi - lo)) * 22),
          first = pts[0],
          last = pts[pts.length - 1],
          up = pts.length > 1 ? last - first : null,
          detail =
            pts.length > 1
              ? first + ' → ' + last + ' reps'
              : pts.length
                ? last + ' reps logged'
                : 'Target · ' + e.reps + ' reps';
        const line =
          pts.length > 1
            ? `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map((p, i) => `${((i / (pts.length - 1)) * 100).toFixed(1)},${y(p).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--hot2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`
            : '<span class="tw">—</span>';
        return `<li><button data-id="${esc(e.id)}"><div><span class="nm">${esc(e.name)}</span><span class="sub">${detail}</span></div>${line}<b class="${up > 0 ? 'up' : ''}">${up == null ? '' : up > 0 ? '+' + up : up}</b>${icon('chevron-right')}</button></li>`;
      })
      .join('');
  }

  // Routine library and repeating weekly schedule
  const currentRoutine = () => Training.active(S.book);
  let newRoutine = false;
  let reportSpan = 4;
  function uniqueName(base) {
    let name = base.slice(0, 32),
      i = 2;
    while (S.book.items.some((r) => r.name.toLowerCase() === name.toLowerCase()))
      name = base.slice(0, 26) + ' ' + i++;
    return name;
  }
  function setRoutine(id) {
    S.book.active = id;
    S.book.chosen = tk();
    buildList();
    buildEditor();
    savePlan();
    render();
  }
  function scheduleForToday() {
    if (!S.ready || !account.plus || dirty) return;
    const planned = Training.scheduled(S.book, new Date(), tk(), S.days[tk()]);
    if (!planned) return;
    S.book.active = planned;
    S.book.chosen = tk();
    buildList();
    buildEditor();
    savePlan();
  }
  function routineBar() {
    $('#workout-title').textContent = currentRoutine().name;
    const idx = Training.dayIndex(new Date());
    const scheduled = S.book.week[idx] === S.book.active;
    $('#date').textContent =
      (scheduled ? 'Scheduled · ' : '') +
      new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    $('#plan-week').classList.toggle('planned', S.book.week.some(Boolean));
    for (const day of $$('#wk .d')) {
      const name = S.book.items.find(
        (r) => r.id === S.book.week[Training.dayIndex(parse(day.dataset.date))],
      )?.name;
      if (name) {
        day.classList.add('booked');
        day.title = name;
        day.setAttribute('aria-label', day.getAttribute('aria-label') + ', ' + name);
        day.disabled = false;
      }
    }
  }
  function canSwitch() {
    if (!account.plus) return false;
    if (dirty) {
      show('set');
      $('#editor').scrollIntoView({ block: 'start' });
      toast('Save or cancel your routine edits first.');
      return false;
    }
    return true;
  }
  function editorFor(rows, name) {
    closePanel();
    show('set');
    newRoutine = true;
    $('#routine-name').value = uniqueName(name);
    $('#ed').innerHTML = rows.map((e) => erow({ ...e, id: Training.id() })).join('');
    setDirty(true);
    $('#editor').scrollIntoView({ block: 'start' });
    $('#routine-name').focus({ preventScroll: true });
    $('#routine-name').select();
  }
  function miniMoves(items) {
    return (
      '<span class="mini-moves" aria-hidden="true">' + items.slice(0, 2).map(illustrate).join('') + '</span>'
    );
  }
  function libraryPanel(tab = 'saved') {
    if (!canSwitch()) return;
    const saved = tab === 'saved';
    const rows = saved ? S.book.items : Training.templates;
    const list = rows
      .map((row, i) => {
        const ex = saved ? row.ex : row.moves;
        const desc =
          (saved ? '' : row.equipment + ' · ') + ex.length + ' exercise' + (ex.length === 1 ? '' : 's');
        const active = saved && row.id === S.book.active;
        return `<button class="routine-item" data-pick="${i}">${miniMoves(ex)}<span><b>${esc(row.name)}</b><small>${esc(desc)}</small></span>${icon(active ? 'circle-check' : 'chevron-right')}</button>`;
      })
      .join('');
    openPanel(
      'workouts',
      'Workouts',
      `<div class="switcher" role="group" aria-label="Workouts">
      <button data-library="saved" aria-pressed="${saved}">Saved (${S.book.items.length})</button>
      <button data-library="templates" aria-pressed="${!saved}">Templates</button></div>
      <div class="workout-picker">${list}</div>
      <button class="primary" id="new-routine">${icon('plus')}New workout</button>`,
    );
    for (const b of $$('#content [data-library]')) b.onclick = () => libraryPanel(b.dataset.library);
    $('#new-routine').onclick = () => editorFor([], 'New workout');
    for (const b of $$('#content [data-pick]')) b.onclick = () => routineDetail(rows[+b.dataset.pick], saved);
  }
  function routineDetail(item, saved) {
    const rows = saved ? item.ex : Training.fromTemplate(item);
    const list = order(rows)
      .map(
        (e) =>
          `<div class="routine-move">${picture(e)}<b>${esc(e.name)}</b><span>${e.reps} reps</span></div>`,
      )
      .join('');
    openPanel(
      'routine-detail',
      item.name,
      `<button class="back-library" id="back-workouts">${icon('chevron-left')}${saved ? 'Saved workouts' : 'Templates'}</button>
      ${list}
      <button id="use-routine" class="primary">${saved ? 'Use today' : 'Save workout'} ${icon('arrow')}</button>
      <div class="row"><button id="copy-routine" class="btn grow">${icon(saved ? 'copy' : 'pencil')}${saved ? 'Duplicate' : 'Customize'}</button>
      ${saved && S.book.items.length > 1 ? '<button class="btn" id="delete-routine">Delete</button>' : ''}</div>`,
    );
    $('#back-workouts').onclick = () => libraryPanel(saved ? 'saved' : 'templates');
    $('#use-routine').onclick = () => {
      const r = saved ? item : Training.make(S.book, uniqueName(item.name), rows);
      closePanel();
      setRoutine(r.id);
      show('today');
      toast(saved ? 'Workout selected' : 'Saved to your workouts');
    };
    $('#copy-routine').onclick = () => editorFor(rows, saved ? item.name.slice(0, 26) + ' copy' : item.name);
    const remove = $('#delete-routine');
    if (remove)
      remove.onclick = () => {
        if (
          !confirm(
            'Delete “' +
              item.name +
              '” from your workouts and weekly plan? Logged workouts will stay in history.',
          )
        )
          return;
        S.book.items = S.book.items.filter((r) => r.id !== item.id);
        S.book.week = S.book.week.map((id) => (id === item.id ? '' : id));
        if (S.book.active === item.id) setRoutine(S.book.items[0].id);
        else {
          savePlan();
          render();
        }
        libraryPanel();
      };
  }
  function planWeek() {
    if (!canSwitch()) return;
    const today = Training.dayIndex(new Date());
    const rows = Training.days
      .map((name, i) => {
        const list = S.book.items
          .map(
            (r) =>
              `<option value="${r.id}" ${r.id === S.book.week[i] ? 'selected' : ''}>${esc(r.name)}</option>`,
          )
          .join('');
        return `<label class="weekday ${i === today ? 'current' : ''}">${name}<select data-weekday="${i}"><option value="">Unscheduled</option>${list}</select></label>`;
      })
      .join('');
    openPanel(
      'planner',
      'Plan your week',
      `<p class="fine">Choose a saved workout for each day. Your plan repeats weekly. Unscheduled days stay open.</p>
      ${rows}
      <button id="save-week" class="primary">Save weekly plan</button>
      <button class="textbtn full" id="clear-week">Clear schedule</button>`,
    );
    $('#clear-week').onclick = () => $$('[data-weekday]').forEach((el) => (el.value = ''));
    $('#save-week').onclick = () => {
      const before = S.book.week[today];
      S.book.week = Array.from($$('[data-weekday]'), (el) => el.value);
      const planned = S.book.week[today];
      closePanel();
      if (planned && planned !== before && !Object.keys(S.days[tk()]?.done || {}).length) setRoutine(planned);
      else {
        savePlan();
        render();
      }
      toast('Weekly plan saved');
    };
  }
  $('#routines').onclick = () => libraryPanel();
  $('#plan-week').onclick = planWeek;
  $('#routine-name').oninput = () => setDirty(true);

  // Actual sets are stored with the day's label. The checklist target remains
  // separate, so changing a routine won't rewrite a completed set.
  const setText = (sets, unit) =>
    sets.map((s) => (s.load == null ? s.reps + ' reps' : s.reps + ' × ' + s.load + ' ' + unit)).join('  ·  ');
  function historyFor(e) {
    const name = Training.identity(e.name);
    return Training.entries(S.days, tk(), S.book).filter(
      (log) => log.key === name || (log.id === e.id && log.name === 'Exercise'),
    );
  }
  function setDetails(day, id) {
    const label = day?.labels?.[id],
      sets = Training.cleanSets(label?.sets);
    return sets.length ? setText(sets, label.unit === 'kg' ? 'kg' : 'lb') : '';
  }
  function logSets(e, guided = false) {
    if (!account.plus || !e) return;
    const date = tk(),
      day = S.days[date],
      label = day?.labels?.[e.id];
    const logged = Training.cleanSets(label?.sets);
    const last = historyFor(e).find((row) => row.date !== date);
    const prior = last?.sets.length ? last.sets : last ? [{ reps: last.reps, load: null }] : [];
    const unit = label?.unit || last?.unit || read(LS + '-load-unit') || 'lb';
    const saving = day?.done[e.id] != null;
    openPanel(
      'sets',
      e.name,
      `<form id="sets-form">
      <div class="set-intro">${picture(e)}<div><b>Set log</b><small>${details(e) || 'Record the sets you completed.'}</small></div>
        <select id="set-unit" aria-label="Weight unit"><option ${unit === 'lb' ? 'selected' : ''}>lb</option><option ${unit === 'kg' ? 'selected' : ''}>kg</option></select></div>
      ${last ? `<div class="last-log"><div><b>Last time · ${parse(last.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</b><small>${setText(prior, last.unit)}</small></div><button type="button" id="copy-last">Use last</button></div>` : ''}
      <div class="set-row set-heading"><span>Set</span><span>Reps</span><span>Weight <small>(optional)</small></span></div>
      <div id="set-lines"></div>
      <button type="button" class="full btn" id="add-set">${icon('plus')}Add set</button>
      <div class="summary-line" id="set-summary" aria-live="polite"></div>
      <button type="submit" class="primary" id="save-sets">${icon('check')}${saving ? 'Update sets' : guided ? 'Save and continue' : 'Save & complete'}</button>
      <button type="button" class="textbtn full" id="leave-sets">${guided ? 'Back to exercise' : 'Cancel'}</button>
    </form>`,
    );
    const lines = $('#set-lines'),
      selector = $('#set-unit');
    const getRows = () =>
      [...lines.children].map((row) => ({
        reps: row.querySelector('.set-count').valueAsNumber,
        load:
          row.querySelector('.set-load').value === '' ? null : row.querySelector('.set-load').valueAsNumber,
      }));
    function total() {
      const rows = getRows();
      const reps = Training.total(rows);
      const weight = rows.reduce((sum, s) => sum + (s.load || 0) * s.reps, 0);
      $('#set-summary').textContent =
        Number.isFinite(reps) && reps > 0
          ? rows.length +
            ' set' +
            (rows.length === 1 ? '' : 's') +
            ' · ' +
            reps +
            ' reps' +
            (weight > 0
              ? ' · ' +
                weight.toLocaleString('en-US', { maximumFractionDigits: 2 }) +
                ' ' +
                selector.value +
                ' total'
              : '')
          : '';
    }
    function draw(rows) {
      lines.innerHTML = rows
        .map(
          ({ reps, load }, i) => `<div class="set-row">
        <b>${i + 1}</b>
        <input aria-label="Set ${i + 1} reps" class="set-count" type="number" inputmode="numeric" min="1" max="999" required value="${Number.isFinite(reps) ? reps : ''}"/>
        <input aria-label="Set ${i + 1} weight" class="set-load" type="number" inputmode="decimal" min="0" max="9999" step="0.01" value="${Number.isFinite(load) ? load : ''}" placeholder="—"/>
        <button type="button" aria-label="Remove set ${i + 1}" data-drop="${i}" ${rows.length === 1 ? 'disabled' : ''}>${icon('minus')}</button></div>`,
        )
        .join('');
      $('#add-set').disabled = rows.length >= 50;
      total();
    }
    lines.oninput = total;
    lines.onclick = (event) => {
      const remove = event.target.closest('[data-drop]');
      if (remove) draw(getRows().filter((_, i) => i !== +remove.dataset.drop));
    };
    selector.onchange = total;
    $('#add-set').onclick = () => {
      const rows = getRows();
      draw([...rows, { ...rows[rows.length - 1] }]);
      lines.lastElementChild.scrollIntoView({ block: 'nearest' });
    };
    if (last)
      $('#copy-last').onclick = () => {
        selector.value = last.unit;
        draw(prior);
      };
    $('#leave-sets').onclick = () => (guided ? focusNext() : closePanel());
    $('#sets-form').onsubmit = (event) => {
      event.preventDefault();
      if (!account.plus || date !== tk() || (guided && e.id !== nextExercise()?.id)) {
        closePanel();
        return;
      }
      const sets = Training.cleanSets(getRows());
      if (!sets.length) return;
      write(LS + '-load-unit', selector.value);
      const record = { sets, unit: selector.value };
      closePanel();
      toggle(e.id, record);
      if (guided && view !== 'win') {
        if (prefs.rest) startClock(prefs.rest, true);
        else focusNext();
      } else if (view !== 'win') toast('Sets saved');
    };
    draw(logged.length ? logged : [{ reps: day?.done[e.id] || e.reps, load: null }]);
  }

  function report(st) {
    const rows = Training.entries(S.days, tk(), S.book);
    const bands = Array.from({ length: reportSpan }, (_, i) => {
      const start = add(st.cur, 7 * (i + 1 - reportSpan)),
        until = key(add(start, 7)),
        from = key(start);
      const logs = rows.filter((o) => o.date >= from && o.date < until);
      return {
        from,
        logs,
        dates: new Set(logs.map((o) => o.date)),
        reps: logs.reduce((n, o) => n + o.reps, 0),
      };
    });
    const max = Math.max(1, ...bands.map((w) => w.reps)),
      all = bands.flatMap((w) => w.logs);
    const number = (n) => n.toLocaleString('en-US');
    $('#report-totals').innerHTML = [
      [number(bands.reduce((n, b) => n + b.dates.size, 0)), 'Days logged'],
      [number(all.reduce((n, row) => n + (row.sets.length || 1), 0)), 'Sets'],
      [number(all.reduce((n, row) => n + row.reps, 0)), 'Reps'],
    ]
      .map(([num, name]) => `<div><b>${num}</b><small>${name}</small></div>`)
      .join('');
    $('#week-bars').innerHTML = bands
      .map((w, i) => {
        const label = parse(w.from).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return `<button data-week="${i}" aria-label="Week of ${label}, ${w.reps} reps"><span><i style="height:${Math.round((w.reps / max) * 100)}%"></i></span><small>${parse(w.from).getMonth() + 1}/${parse(w.from).getDate()}</small></button>`;
      })
      .join('');
    $('#week-bars').onclick = (ev) => {
      const button = ev.target.closest('[data-week]');
      if (!button || !account.plus) return;
      const w = bands[+button.dataset.week];
      const list = [...w.dates]
        .sort()
        .map((date) => {
          const count = w.logs.filter((l) => l.date === date).reduce((n, l) => n + l.reps, 0);
          return `<button class="entry full" data-date="${date}">${dayName(date)}<b>${count} reps</b></button>`;
        })
        .join('');
      openPanel(
        'week-report',
        'Week of ' + parse(w.from).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        `<p class="fine">${w.reps} total reps from logged exercises</p>${list || '<p>No exercises logged this week.</p>'}`,
      );
    };
    $('#report-help').textContent = all.length
      ? number(bands.at(-1).reps) +
        ' reps this week · ' +
        number(bands.at(-2).reps) +
        ' last week. Tap a bar for daily totals.'
      : 'Log an exercise to start your report. One-tap check-ins count toward your streak only.';
    const groups = new Map();
    for (const row of rows) {
      const k = row.name === 'Exercise' ? row.id : row.key;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(row);
    }
    $('#records').innerHTML =
      [...groups]
        .map(([id, logs], i) => {
          const { weight, reps } = Training.best(logs);
          const best = weight ? weight.value + ' ' + weight.unit : reps.value + ' reps';
          return `<button class="record-item" data-record="${i}"><span>${esc(logs[0].name)}<small>${weight ? 'Heaviest set' : 'Most reps in a set'}</small></span><strong>${best}</strong>${icon('chevron-right')}</button>`;
        })
        .join('') || '<p class="fine">Your best sets will appear here.</p>';
    $('#records').onclick = (ev) => {
      const button = ev.target.closest('[data-record]');
      if (!button || !account.plus) return;
      const logs = [...groups.values()][+button.dataset.record];
      const { weight, reps } = Training.best(logs);
      const info = (log) => (log.sets.length ? setText(log.sets, log.unit) : log.reps + ' reps');
      openPanel(
        'record',
        logs[0].name,
        `<div class="summary">${icon('trophy')}<div><h3>Personal bests</h3>
        <p class="fine">${reps.value} reps in one set · ${dayName(reps.date)}</p>
        ${weight ? '<p class="fine">' + weight.value + ' ' + weight.unit + ' · ' + dayName(weight.date) + '</p>' : ''}</div></div>` +
          logs
            .map(
              (log) =>
                `<button class="entry full" data-date="${log.date}"><span>${dayName(log.date)}<small class="sub">${info(log)}</small></span>${icon('chevron-right')}</button>`,
            )
            .join(''),
      );
    };
  }
  $('#report-span').onchange = (ev) => {
    if (!account.plus) return;
    reportSpan = +ev.target.value;
    report(stats());
  };

  function render() {
    if (account.plus) scheduleForToday();
    const st = stats();
    $('#date').textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
    hero(st);
    renderCheckin(st);
    alerts.schedule();
    if (account.plus) {
      routineBar();
      list();
      if (!$('#v-prog').hidden) {
        trend();
        report(st);
      }
    }
    hist(st);
    medals(st);
    $('#s1').textContent = st.s;
    $('#s2').textContent = st.best;
    $('#s3').textContent = st.total;
    $('#gv').textContent = st.goal;
    document.body.classList.toggle('wait', !S.ready);
  }

  const snapshot = () => ({
    v: 2,
    ex: S.ex,
    book: Training.pack(S.book),
    goals: S.goals,
    days: S.days,
    pu: S.pu,
  });
  const pending = new Set();
  function persist(part, received) {
    const job = account.save(snapshot(), part);
    if (!received) Link?.current?.touch();
    pending.add(job);
    job.then(
      () => pending.delete(job),
      (e) => {
        pending.delete(job);
        note(
          account.preview && e.message?.startsWith('Another tab')
            ? e.message
            : 'Couldn’t save a change. Keep this page open and copy a backup in Settings.',
          1,
        );
      },
    );
    return job;
  }
  function savePlan() {
    S.pu = Date.now();
    persist('profile');
  }
  function saveDay(k) {
    if (S.days[k]) S.days[k].u = Date.now();
    persist(k);
  }
  async function flushAll() {
    await Promise.all([...pending]);
    await account.flush();
  }

  function goal(dl) {
    if (!S.ready) return;
    const wk = key(mon(new Date())),
      g = clamp(goalFor(wk) + dl, 1, 7);
    if (g === goalFor(wk)) return;
    S.goals = S.goals
      .filter((x) => x.from !== wk)
      .concat({ from: wk, goal: g })
      .sort((a, b) => (a.from < b.from ? -1 : 1));
    savePlan();
    render();
  }

  const topts = (e) =>
    `<option value="auto">Auto · ${TYPES[detect(e.name)][0]}</option>` +
    Object.keys(TYPES)
      .map((k) => `<option value="${k}"${e.type === k ? ' selected' : ''}>${TYPES[k][0]}</option>`)
      .join('');
  // The input text and a manually selected picture are independent. Never
  // change a stored exercise's ID, even when its name or artwork changes.
  const erow = (e) => `<div class="er" data-id="${esc(e.id)}" data-art="${esc(e.art || '')}">
    <button class="art-pick" type="button" title="Choose illustration" aria-label="Choose illustration for ${esc(e.name || 'new exercise')}">${illustrate(e)}</button>
    <input class="en" aria-label="Exercise name" maxlength="40" enterkeyhint="done" spellcheck="false" autocomplete="off" autocorrect="off" placeholder="Exercise name" value="${esc(e.name)}">
    <label class="rep-field"><input class="erp" aria-label="Reps" type="number" inputmode="numeric" min="1" max="999" value="${e.reps}"><span>reps</span></label>
    <button class="pm remove-ex" type="button" aria-label="Remove ${esc(e.name || 'exercise')}">${CROSS}</button>
    <div class="find-move" hidden></div>
    <input class="eo" aria-label="Detail" maxlength="40" placeholder="Note or weight" value="${esc(e.note)}">
    <select class="et" aria-label="Exercise type">${topts(e)}</select>
  </div>`;
  function draft(r) {
    return {
      name: r.querySelector('.en').value.trim(),
      art: r.dataset.art,
      type: r.querySelector('.et').value,
    };
  }
  function refreshArt(r) {
    const e = draft(r),
      button = r.querySelector('.art-pick');
    button.innerHTML = illustrate(e);
    button.setAttribute('aria-label', 'Choose illustration for ' + (e.name || 'new exercise'));
    button.classList.toggle('manual', !!e.art);
    r.querySelector('.remove-ex').setAttribute('aria-label', 'Remove ' + (e.name || 'exercise'));
    r.querySelector('.et option[value=auto]').textContent = 'Auto · ' + TYPES[detect(e.name)][0];
  }
  function feedback(r, html = '') {
    const host = r.querySelector('.find-move');
    host.hidden = !html;
    host.innerHTML = html;
  }
  function typing(r) {
    const { name } = draft(r);
    delete r.dataset.original;
    delete r.dataset.keep;
    r.dataset.typed = '1';
    refreshArt(r);
    if (name.length < 2) {
      feedback(r);
      return;
    }
    const hit = Catalog.match(name);
    const list = Catalog.search(name).slice(0, 3);
    if (!list.length) {
      feedback(
        r,
        '<button type="button" data-browse>Choose a picture for your own exercise ' +
          icon('chevron-right') +
          '</button>',
      );
      return;
    }
    const choices = list.filter((m) => m.name.toLowerCase() !== name.toLowerCase());
    feedback(
      r,
      choices
        .map(
          (m) =>
            `<button type="button" data-complete="${m.id}">${Moves(m.id)}<span>${esc(m.id === hit.item?.id && hit.suggestion ? hit.suggestion : m.name)}</span>${icon('arrow-up-right')}</button>`,
        )
        .join(''),
    );
  }
  function finishName(r) {
    if (!r.dataset.typed) return;
    delete r.dataset.typed;
    const { name } = draft(r),
      hit = Catalog.match(name);
    const field = r.querySelector('.en');
    if (hit.correction && !r.dataset.keep) {
      r.dataset.original = name;
      field.value = hit.correction;
      feedback(
        r,
        `<div class="correction"><span>Corrected “${esc(name)}”</span><button type="button" data-undo-name>Undo</button></div>`,
      );
    } else if (hit.suggestion && !r.dataset.keep) {
      feedback(
        r,
        `<button type="button" data-complete="${hit.item.id}">Use “${esc(hit.suggestion)}” instead?</button>`,
      );
    } else feedback(r);
    refreshArt(r);
  }
  function fillName(r, name) {
    const field = r.querySelector('.en');
    field.value = name;
    delete r.dataset.typed;
    delete r.dataset.original;
    feedback(r);
    refreshArt(r);
    setDirty(true);
  }
  function addRow(name = '') {
    if (!account.plus) return;
    const id = Training.id();
    $('#ed').insertAdjacentHTML('beforeend', erow({ id, name, note: '', reps: 10, type: 'auto' }));
    setDirty(true);
    const r = $('#ed').lastElementChild;
    if (!name) r.querySelector('.en').focus({ preventScroll: true });
    r.scrollIntoView({ block: 'center' });
    return r;
  }
  function browseArt(r = null) {
    if (!account.plus) return;
    const current = r ? draft(r) : null;
    const hasName = !!current?.name;
    const title = hasName ? 'Choose illustration' : 'Exercise library';
    const auto = current ? illustrate({ ...current, art: '' }) : '';
    openPanel(
      'library',
      title,
      `<div class="library">
      ${hasName ? `<button class="auto-art" type="button" data-auto>${auto}<span>Match automatically<small>${esc(current.name)}</small></span>${current.art ? '' : icon('check')}</button>` : ''}
      <div class="lib-input"><svg class="icon" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><input type="search" aria-label="Search exercises" placeholder="Search exercises" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="60"></div>
      <div class="lib-cats">${['All', ...Catalog.categories].map((c) => `<button type="button" data-cat="${c}" aria-pressed="${c === 'All'}">${c}</button>`).join('')}</div>
      <div class="lib-label"><span aria-live="polite" id="lib-count"></span><span>${hasName ? 'Changes the picture only' : 'Tap to add'}</span></div>
      <div class="lib-grid" aria-label="Exercise illustrations"></div>
    </div>`,
    );
    const library = $('.library'),
      field = library.querySelector('input'),
      grid = library.querySelector('.lib-grid');
    let filter = 'All',
      results,
      rendered;
    function more() {
      const page = results.slice(rendered, rendered + 36);
      rendered += page.length;
      grid.querySelector('.lib-more')?.remove();
      grid.insertAdjacentHTML(
        'beforeend',
        page
          .map(
            (item) =>
              `<button class="lib-tile" type="button" data-key="${item.id}" ${current?.art === item.id ? 'aria-pressed="true"' : ''}>${Moves(item.id)}<span>${esc(item.name)}</span></button>`,
          )
          .join(''),
      );
      if (rendered < results.length)
        grid.insertAdjacentHTML(
          'beforeend',
          '<button class="lib-more" type="button" data-more>Show more</button>',
        );
    }
    function refresh() {
      results = Catalog.search(field.value, filter);
      rendered = 0;
      grid.innerHTML = '';
      grid.scrollTop = 0;
      $('#lib-count').textContent = results.length + ' exercise' + (results.length === 1 ? '' : 's');
      if (results.length) more();
      else
        grid.innerHTML =
          '<div class="lib-empty"><strong>No matches here</strong><p>Try a shorter name or another category.</p><button class="btn" type="button" data-reset>Show all</button></div>';
    }
    function changeFilter(cat) {
      filter = cat;
      library
        .querySelectorAll('[data-cat]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
      refresh();
    }
    grid.onscroll = () => {
      if (grid.scrollHeight - grid.scrollTop - grid.clientHeight < 170 && rendered < results.length) more();
    };
    field.oninput = refresh;
    field.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        field.blur();
      }
    };
    library.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const data = b.dataset;
      if (data.cat) {
        changeFilter(data.cat);
        b.scrollIntoView({ block: 'nearest', inline: 'center' });
        return;
      }
      if ('reset' in data) {
        field.value = '';
        changeFilter('All');
        library.querySelector('.lib-cats').scrollLeft = 0;
        return;
      }
      if ('more' in data) {
        more();
        return;
      }
      if (!data.key && !('auto' in data)) return;
      const item = Catalog.byId.get(data.key);
      closePanel();
      if (!r) {
        addRow(item.name);
        return;
      }
      if (!hasName) {
        r.dataset.art = '';
        fillName(r, item.name);
      } else {
        r.dataset.art = item?.id || '';
        refreshArt(r);
        setDirty(true);
      }
      r.scrollIntoView({ block: 'nearest' });
    };
    refresh();
  }
  $('#browse').onclick = () => browseArt();
  $('#browse-count').textContent = Catalog.items.length + ' exercises';
  $('#browse-sample').innerHTML = ['backSquat', 'run', 'curl'].map((id) => Moves(id)).join('');
  function offerUndo(changes) {
    if (!changes.length) {
      toast('Routine saved');
      return;
    }
    toast(
      changes.length === 1
        ? 'Saved “' + changes[0].corrected + '”'
        : 'Saved ' + changes.length + ' spelling corrections',
    );
    clearTimeout(tt);
    const undo = document.createElement('button');
    undo.textContent = 'Undo spelling';
    undo.className = 'undo-spelling';
    $('#toast').append(undo);
    tt = setTimeout(() => {
      $('#toast').hidden = true;
    }, 7200);
    undo.onclick = () => {
      const d = S.days[tk()];
      let labels = false;
      for (const change of changes) {
        const ex = S.ex.find((e) => e.id === change.id && e.name === change.corrected);
        if (!ex) continue;
        ex.name = change.original;
        if (d?.labels?.[ex.id]) {
          d.labels[ex.id].name = ex.name;
          labels = true;
        }
        const r = [...$('#ed').children].find((row) => row.dataset.id === ex.id);
        if (r && draft(r).name === change.corrected) {
          r.querySelector('.en').value = ex.name;
          refreshArt(r);
        }
      }
      savePlan();
      if (labels) saveDay(tk(), 0);
      buildList();
      render();
      toast('Original spelling restored');
    };
  }

  function setDirty(d) {
    dirty = d;
    $('#eb').hidden = !d;
  }
  function buildEditor() {
    if (!account.plus) return;
    newRoutine = false;
    $('#routine-name').value = currentRoutine().name;
    $('#ed').innerHTML = order(S.ex).map(erow).join('');
    setDirty(false);
  }
  function saveEdit() {
    if (!S.ready || !account.plus) return;
    const workoutName = $('#routine-name').value.trim();
    if (
      !workoutName ||
      S.book.items.some(
        (r) => (newRoutine || r.id !== S.book.active) && r.name.toLowerCase() === workoutName.toLowerCase(),
      )
    ) {
      toast(workoutName ? 'Give this workout a different name' : 'Name your workout');
      $('#routine-name').focus();
      return;
    }
    for (const el of $$('#ed .en'))
      if (!el.value.trim()) {
        toast('Enter an exercise name');
        el.focus();
        return;
      }
    const changes = [];
    for (const row of $('#ed').children) {
      finishName(row);
      if (row.dataset.original)
        changes.push({ id: row.dataset.id, original: row.dataset.original, corrected: draft(row).name });
    }
    const ex = [...$('#ed').children]
      .map((r) => {
        const id = r.dataset.id,
          o = S.ex.find((x) => x.id === id),
          reps = clamp(parseInt(r.querySelector('.erp').value, 10) || 1, 1, 999),
          t = r.querySelector('.et').value;
        return {
          id,
          name: r.querySelector('.en').value.trim(),
          note: r.querySelector('.eo').value.trim(),
          reps,
          start: o ? o.start : reps,
          type: TYPES[t] ? t : 'auto',
          art: Moves.has(r.dataset.art) ? r.dataset.art : '',
        };
      })
      .filter((e) => e.name);
    if (!ex.length) {
      toast('Keep at least one exercise');
      return;
    }
    if (newRoutine) {
      const r = { id: Training.id(), name: workoutName, ex };
      S.book.items.push(r);
      S.book.active = r.id;
      S.book.chosen = tk();
      newRoutine = false;
    } else currentRoutine().name = workoutName;
    S.ex = ex;
    savePlan();
    const k = tk(),
      d = S.days[k];
    if (d && ex.some((e) => d.done[e.id] != null)) {
      for (const e of ex) {
        if (d.done[e.id] != null && !Training.cleanSets(d.labels?.[e.id]?.sets).length) {
          d.done[e.id] = e.reps;
          d.labels ??= {};
          d.labels[e.id] = { name: e.name, note: e.note, routine: workoutName };
        }
      }
      Training.syncCompletion(d, S.book);
      saveDay(k);
    }
    buildList();
    buildEditor();
    render();
    offerUndo(changes);
    show('today');
  }

  function backupUI() {
    $('#where').textContent = account.preview
      ? 'This preview lives in this browser. Copy a backup before clearing site data. Backups contain your workout history in plain text.'
      : 'Copy your streak and workouts to a private backup. Membership stays with your Streak account.';
    $('#who').textContent = account.name;
    $('#identity').textContent = account.preview ? 'Preview account · This browser only' : account.identity;
  }
  // ---- Sync between devices ----
  function syncAge(last) {
    const minutes = Math.floor((Date.now() - last) / 60000);
    if (!last) return 'Syncing…';
    return minutes < 1 ? 'Synced just now' : minutes < 60 ? `Synced ${minutes} min ago` : 'Synced earlier today';
  }
  function syncUI() {
    if (!Link) return;
    const sync = Link.current;
    $('#sync-panel').hidden = !sync;
    if (!sync) return;
    const { on, last, problem } = sync.state();
    $('#sync-text').textContent = on
      ? problem
        ? Link.explain(problem)
        : syncAge(last) + '. Sign in with your code on any device to see the same streak.'
      : problem === 'ended'
        ? Link.explain(problem)
        : 'Get a code to sign in without a password and keep the same streak on every device. Workouts are encrypted here before they’re sent.';
    $('#sync-new').hidden = $('#sync-join').hidden = on;
    $('#sync-show').hidden = $('#sync-stop').hidden = !on;
    $('#identity').textContent = on ? 'Signed in with a code' : 'Preview account · This browser only';
  }
  function syncCode(first) {
    openPanel(
      'sync',
      'Your code',
      `<p class="fine">${first === true ? 'This is how you sign in, so save it somewhere safe. A screenshot or a note works well.' : 'Type this on another device to open the same streak there. It’s also how you get back in here.'}</p>
      <output class="sync-code">${Link.current.state().code}</output>
      <p class="fine">Anyone with this code can see and change your workouts, so keep it to yourself.</p>
      <button class="btn full" id="copy-code">${icon('copy')}Copy code</button>`,
    );
    $('#copy-code').onclick = () =>
      navigator.clipboard.writeText(Link.current.state().code).then(
        () => toast('Code copied'),
        () => toast('Type the code by hand'),
      );
  }
  if (Link) {
    $('#sync-new').onclick = async (e) => {
      const button = e.currentTarget;
      button.disabled = true;
      try {
        await Link.current.start();
        syncCode();
      } catch (err) {
        toast(Link.explain(err.code));
      }
      button.disabled = false;
    };
    $('#sync-show').onclick = () => syncCode();
    $('#sync-join').onclick = () => {
      openPanel(
        'sync',
        'Enter a code',
        `<p class="fine">Type the code from your other device. Workouts from both devices are combined, and nothing is removed.</p>
        <form id="sync-form"><input id="sync-input" aria-label="Sync code" placeholder="ABCD-EFGH-JKMN-PQRS" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="24" />
        <p class="fine" id="sync-error" role="alert"></p>
        <button class="primary" id="sync-go">Start syncing</button></form>`,
      );
      $('#sync-input').focus();
      $('#sync-form').onsubmit = async (event) => {
        event.preventDefault();
        $('#sync-go').disabled = true;
        $('#sync-error').textContent = 'Connecting…';
        try {
          await Link.current.join($('#sync-input').value);
          closePanel();
          toast('Your devices are in sync');
        } catch (err) {
          if (!$('#sync-error')) return;
          $('#sync-error').textContent = Link.explain(err.code);
          $('#sync-go').disabled = false;
        }
      };
    };
    $('#sync-stop').onclick = () => {
      openPanel(
        'sync',
        'Stop syncing',
        `<p class="fine">Your workouts stay on every device. You can also delete the online copy, which stops sync on your other devices too.</p>
        <button class="btn full" id="sync-off">Stop on this device</button>
        <button class="btn full" id="sync-erase">Stop everywhere and delete the online copy</button>`,
      );
      const stop = (erase) => async () => {
        try {
          await Link.current.stop(erase);
          closePanel();
          toast('Sync is off');
        } catch (err) {
          toast(Link.explain(err.code));
        }
      };
      $('#sync-off').onclick = stop(false);
      $('#sync-erase').onclick = stop(true);
    };
  }
  setInterval(() => !document.hidden && syncUI(), 30000);

  function membership() {
    const plus = account.plus;
    document.body.classList.toggle('free', !plus);
    $('#free-home').hidden = plus;
    $('#v-today').setAttribute('aria-labelledby', plus ? 'workout-title' : 'checkin-title');
    $('#membership').textContent = plus ? 'Pro' : 'Free';
    $('#membership-name').textContent = plus ? 'Streak Pro' : 'Streak Free';
    $('#manage-plan').textContent = plus ? 'Manage plan' : 'View plans';
    alerts.refresh();
    if (!plus && clock) resetClock();
    if (!plus && modal.open && !['plans', 'history', 'skin'].includes(view)) closePanel();
    if (view === 'plans' && modal.open && !$('#plan-action')?.disabled) plans();
    if (plus && !dirty) buildEditor();
    if (!plus && dirty) setDirty(false);
    render();
  }
  function renderCheckin(st) {
    const d = S.days[st.t],
      done = !!d?.complete;
    $('#short-date').textContent = $('#date').textContent;
    $('#checkin-title').textContent = done ? 'Checked in' : 'Today’s check-in';
    $('#checkin-copy').textContent = done
      ? st.week >= st.goal
        ? 'Weekly goal reached.'
        : st.week + ' of ' + st.goal + ' workouts this week.'
      : 'One tap counts today toward your weekly goal.';
    $('#checkin').innerHTML = done
      ? icon('circle-check') + 'Workout logged'
      : 'Log today’s workout' + icon('check');
    $('#checkin').disabled = done;
    $('#quick-status').innerHTML = d?.quick
      ? '<button class="textbtn" id="undo-log">Undo check-in</button>'
      : '';
    $('#already-counted').hidden = !d?.quick;
  }
  function checkin(undo) {
    if (!S.ready) return;
    const k = tk(),
      day = S.days[k];
    if (undo ? !day?.quick : account.plus || day?.complete) return;
    S.days[k] = {
      ...day,
      date: k,
      done: day?.done || {},
      labels: day?.labels || {},
      complete: !undo,
      quick: !undo,
      u: Date.now(),
    };
    saveDay(k);
    render();
    if (!undo) {
      react('cheer');
      chime('check');
    }
    toast(undo ? 'Check-in removed' : 'Workout logged');
  }
  $('#checkin').onclick = () => checkin(false);
  $('#quick-status').onclick = (e) => {
    if (e.target.closest('#undo-log')) checkin(true);
  };
  $('#undo-quick').onclick = () => checkin(true);
  async function restorePlan(button) {
    button.disabled = true;
    try {
      const state = await account.restore();
      if (modal.open) closePanel();
      toast(state === 'restored' ? 'Purchases restored' : 'No active Apple purchase found');
    } catch {
      if (modal.open) closePanel();
      toast('Check the original account and retry restore.');
    } finally {
      button.disabled = false;
    }
  }
  $('#restore-plan').hidden = !account.store;
  $('#restore-plan').onclick = (e) => restorePlan(e.currentTarget);
  if (account.linkProvider) {
    const link = $('#link-account');
    link.hidden = false;
    link.textContent = 'Link ' + account.linkProvider + ' sign-in';
    link.onclick = async () => {
      if (
        !confirm(
          'Link ' +
            account.linkProvider +
            ' to this Streak profile? Both sign-ins will share your identity, workouts and membership.',
        )
      )
        return;
      link.disabled = true;
      try {
        await account.link();
      } catch {
        toast('Couldn’t link accounts. Check the sign-in you selected.');
        link.disabled = false;
      }
    };
  }
  $('#delete-account').hidden = !account.canDelete;
  $('#delete-account').onclick = () => {
    const title = account.preview ? 'Delete preview profile' : 'Delete account';
    openPanel(
      'delete',
      title,
      `<p class="fine">This permanently removes ${esc(account.name)}’s ${account.preview ? 'profile and workouts in this browser' : 'account, cloud workouts and saved plans'}. Copy a backup in Settings first if you want to keep your history.</p>
      ${account.preview ? '' : '<p class="fine">Apple subscriptions continue until canceled in Apple settings. ' + (window.STREAK_CONFIG.webSales ? 'Deleting immediately cancels any website subscription and ends access.' : '') + '</p>'}
      <label class="name-field">Type DELETE to confirm<input id="confirm-delete" autocomplete="off" autocapitalize="characters" /></label>
      <p class="fine" id="delete-error" role="alert" hidden></p>
      <button id="delete-now" class="primary" disabled>Delete permanently</button>
      <button class="textbtn full" data-action="close">Keep account</button>`,
    );
    const input = $('#confirm-delete'),
      remove = $('#delete-now'),
      msg = $('#delete-error');
    input.oninput = () => (remove.disabled = input.value !== 'DELETE');
    remove.onclick = async () => {
      if (input.value !== 'DELETE' || remove.disabled) return;
      remove.disabled = input.disabled = true;
      try {
        await flushAll();
        await account.remove();
      } catch {
        msg.hidden = false;
        msg.textContent = account.subscription?.needsPortal
          ? 'Your website membership is still linked. Please manage it on the website or contact support.'
          : 'Deletion could not finish. Check your connection and verify the original sign-in.';
        input.disabled = remove.disabled = false;
      }
    };
  };

  function plans() {
    const plus = account.plus;
    const preview = account.preview;
    const sub = account.subscription;
    const apple = account.store;
    const canSell = apple
      ? !sub?.needsPortal && (!plus || sub?.appleActive)
      : account.webSales && (!sub?.appleActive || sub?.needsPortal);
    const manage = plus || sub?.needsPortal;
    const action = apple
      ? manage
        ? 'Manage subscription'
        : 'Subscribe monthly'
      : preview
        ? plus
          ? 'Switch to Free'
          : 'Try Pro for free'
        : plus || sub?.needsPortal
          ? 'Manage subscription'
          : 'Continue to checkout';
    const renewal =
      plus && sub?.cancelAtEnd && sub.until
        ? 'Access ends ' + sub.until.toDate().toLocaleDateString() + '.'
        : '';
    openPanel(
      'plans',
      'Your plan',
      `
      <section class="plan-option ${plus ? '' : 'current'}">
        <div class="spread"><h3>Free</h3><strong>$0</strong></div>
        <p>One-tap check-ins, streak history, weekly goals and reminders.</p>
        ${plus ? '' : '<span>Current plan</span>'}
      </section>
      <section class="plan-option ${plus ? 'current' : ''}">
        <div class="spread"><h3>Streak Pro</h3><strong><span id="plan-price">${apple ? '…' : '$2.99'}</span> <small>/ month</small></strong></div>
        <p>Everything in Free, plus guided workouts, rest timers and 207 illustrated exercises.</p>
        <div class="plan-benefits">
          <div>${icon('calendar-days')}<span><b>Plan your week</b>Save routines or start with 8 templates.</span></div>
          <div>${icon('dumbbell')}<span><b>Pick up where you left off</b>Log reps and weight. Reuse your last sets.</span></div>
          <div>${icon('chart-no-axes-column')}<span><b>See your progress</b>Compare weeks and track personal bests.</span></div>
        </div>
        ${plus ? '<span>Current plan</span>' : ''}
      </section>
      <p class="fine" id="pay-info">${apple && canSell ? renewal || 'Renews monthly through Apple until canceled. Manage in Apple subscription settings.' : !preview && !canSell ? (sub?.appleActive ? 'Manage this subscription in Apple settings.' : manage ? 'Manage your plan with the original provider.' : 'Purchases are unavailable in this build.') : preview ? 'Preview only. No card, charges or automatic renewal. Switch back anytime.' : renewal || (sub?.needsPortal ? 'Manage your existing subscription in Stripe.' : 'USD 2.99 per month. Renews monthly until canceled. Manage or cancel through Stripe in Settings.')}</p>
      <p class="legal-links"><button data-info="privacy">Privacy policy</button><button data-info="terms">Terms of use</button></p>
      ${apple ? '<button class="btn full" id="restore-store">Restore purchases</button>' : ''}
      <button class="primary" id="plan-action" ${!preview && !canSell ? 'hidden' : ''}>${action}${icon('arrow')}</button>
      <p class="fine" id="pay-error" role="alert" hidden></p>
      <button class="textbtn" data-action="close">${plus ? 'Keep Pro' : 'Stay on Free'}</button>`,
    );
    const buttonNow = $('#plan-action');
    if (apple) {
      $('#restore-store').onclick = (e) => restorePlan(e.currentTarget);
      const price = $('#plan-price');
      if (!manage) buttonNow.disabled = true;
      account
        .getPrice()
        .then((v) => {
          price.textContent = v;
          if (!manage) buttonNow.disabled = false;
        })
        .catch(() => {
          price.textContent = 'Unavailable';
        });
    }
    $('#plan-action').onclick = async (event) => {
      const button = event.currentTarget;
      if (dirty && !confirm('Changing plans will discard unsaved routine edits. Continue?')) return;
      button.disabled = true;
      try {
        await flushAll();
        if (preview) {
          account.plus = !plus;
          try {
            await persist('membership');
          } catch (error) {
            account.plus = plus;
            throw error;
          }
          closePanel();
          buildEditor();
          membership();
          show('today');
          toast(account.plus ? 'Pro preview on · No charge' : 'Switched to Free');
        } else {
          if (apple) {
            const outcome = await account.storeAction();
            closePanel();
            toast(
              {
                purchased: 'Pro activated',
                pending: 'Waiting for approval',
                canceled: 'Purchase canceled',
                active: 'Already subscribed',
                restored: 'Purchases restored',
                empty: 'No current subscription',
                managed: 'Subscription settings closed',
              }[outcome] || 'Checking membership',
            );
          } else if (canSell) await account.billing(manage ? 'portal' : 'checkout');
        }
      } catch {
        if ($('#pay-error')) {
          $('#pay-error').hidden = false;
          $('#pay-error').textContent = preview
            ? 'Couldn’t save the change. Check storage and retry.'
            : apple
              ? 'Couldn’t verify this purchase. Use Restore purchases with the original account.'
              : 'Couldn’t open checkout. Try again in a moment.';
          button.disabled = false;
        }
      }
    };
  }
  for (const selector of ['#membership', '#manage-plan', '#compare']) $(selector).onclick = plans;
  // Say how to get back in before signing out, because neither a password nor a code can be reset.
  function leaving() {
    const code = Link?.current?.state().code;
    openPanel(
      'signout',
      'Sign out',
      code
        ? `<p class="fine">You’ll need this code to get back in. Save it first.</p><output class="sync-code">${code}</output><button class="primary" id="leave">Sign out</button>`
        : `<p class="fine">You’ll need your password to get back in, and it can’t be reset. If you’re not sure you remember it, get a code first.</p>${Link?.current ? '<button class="primary" id="leave-code">Get a code</button>' : ''}<button class="btn full" id="leave">Sign out anyway</button>`,
    );
    $('#leave').onclick = () => {
      closePanel();
      signOut();
    };
    if ($('#leave-code'))
      $('#leave-code').onclick = () => {
        closePanel();
        $('#sync-new').click();
      };
  }
  $('#signout').onclick = () => (account.preview ? leaving() : signOut());
  async function signOut() {
    if (dirty && !confirm('Sign out and discard unsaved routine edits?')) return;
    $('#signout').disabled = true;
    try {
      try {
        await flushAll();
      } catch {
        if (!confirm('Some edits are unsaved. Sign out anyway?')) {
          $('#signout').disabled = false;
          return;
        }
      }
      await account.signOut();
    } catch {
      $('#signout').disabled = false;
      toast('Check your connection and try signing out again.');
    }
  }

  function show(v) {
    for (const k in TITLES) {
      const el = $('#v-' + k);
      el.hidden = k !== v;
      if (k === v && !reduce) {
        el.classList.remove('vin');
        void el.offsetWidth;
        el.classList.add('vin');
      }
    }
    $$('.tb').forEach((b) => {
      const on = b.dataset.v === v;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    document.title = TITLES[v] + ' — Streak';
    if (v === 'set' && account.plus && !dirty) buildEditor();
    if (v === 'prog' && account.plus) {
      trend();
      report(stats());
    }
    window.scrollTo(0, 0);
  }

  // Local UI state stays separate from workout records and the account sync queue.
  let view = '',
    focused = '',
    guideDate = '',
    beforeDialog = null;
  function openPanel(id, title, html) {
    const initial = !modal.open;
    if (initial) beforeDialog = document.activeElement;
    view = id;
    $('#modal-title').textContent = title;
    content.innerHTML = html;
    if (initial) modal.showModal();
    modal.scrollTop = 0;
    $('#close').focus({ preventScroll: true });
  }
  function closePanel() {
    if (view === 'between' && clock) {
      clock.guide = false;
      saveClock();
    }
    view = '';
    focused = '';
    modal.close();
    if (beforeDialog?.isConnected) beforeDialog.focus({ preventScroll: true });
  }
  $('#close').onclick = closePanel;
  modal.oncancel = (e) => {
    e.preventDefault();
    closePanel();
  };
  modal.onclick = (e) => {
    if (e.target === modal) {
      const r = modal.getBoundingClientRect();
      if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)
        closePanel();
    }
  };
  function customize() {
    openPanel(
      'skin',
      'Flame style',
      `<div class="skin-grid">${styles.map(([name], i) => `<button data-skin="${i}" aria-pressed="${i === prefs.skin}"><span class="buddy">${Flame.drawing('', i)}</span>${name}</button>`).join('')}</div><button class="primary" data-action="close">Done</button>`,
    );
  }
  $('#skin-pref').onclick = customize;
  $('#paint').onclick = customize;
  function inspect(k) {
    const d = S.days[k],
      entries = Object.entries(d?.done || {}),
      sum = entries.reduce((s, [id, v]) => s + Number(v), 0);
    const planned =
      account.plus &&
      k >= tk() &&
      S.book.items.find((r) => r.id === S.book.week[Training.dayIndex(parse(k))]);
    const preview = planned
      ? '<div class="planned-list"><b>Scheduled · ' +
        esc(planned.name) +
        '</b><p class="fine">' +
        order(planned.ex)
          .map((e) => esc(e.name))
          .join(' · ') +
        '</p></div>'
      : '';
    const title =
      planned && k > tk()
        ? 'Upcoming workout'
        : d?.complete
          ? 'Workout complete'
          : entries.length
            ? 'In progress'
            : k === tk()
              ? 'Ready when you are'
              : 'No exercises logged';
    const rows = entries
      .map(([id, reps]) => {
        const info = d.labels?.[id] || S.ex.find((e) => e.id === id) || DEF.find((e) => e.id === id);
        return `<div class="entry"><span>${esc(info?.name || 'Past exercise')}<small class="sub">${[info?.routine, info?.note, setDetails(d, id)].filter(Boolean).map(esc).join(' · ')}</small></span><b>${Number(reps)} reps</b></div>`;
      })
      .join('');
    openPanel(
      'history',
      dayName(k),
      `<div class="summary">${icon(d?.complete ? 'circle-check' : 'calendar-days')}<div><h3>${title}</h3><p class="fine">${entries.length ? entries.length + ' exercise' + (entries.length === 1 ? '' : 's') + ' · ' + sum + ' reps' : d?.quick ? 'One-tap check-in' : planned ? planned.ex.length + ' exercises planned' : 'No exercises logged'}</p></div></div>${preview}${rows}${account.plus && k === tk() && nextExercise() ? '<button class="primary" data-action="begin">' + (entries.length ? 'Continue' : 'Start') + ' workout</button>' : ''}`,
    );
  }
  function repLog(id) {
    if (!account.plus) return;
    const e = S.ex.find((ex) => ex.id === id);
    if (!e) return;
    const ks = Object.keys(S.days)
      .filter((k) => S.days[k].done[id] != null && k <= tk())
      .sort()
      .reverse();
    openPanel(
      'log',
      e.name,
      `<div class="summary">${icon('dumbbell')}<div><h3>${ks.length ? S.days[ks[0]].done[id] + ' reps last time' : 'No reps logged yet'}</h3><p class="fine">Current target · ${e.reps} reps</p></div></div>` +
        (ks
          .map(
            (k) =>
              `<button class="entry full" data-date="${k}"><span>${dayName(k)} ${k.slice(0, 4)}<small class="sub">${setDetails(S.days[k], id)}</small></span><b>${Number(S.days[k].done[id])} reps</b></button>`,
          )
          .join('') || '<p class="fine">Check this exercise off to log your first entry.</p>'),
    );
  }
  for (const el of [$('#wk'), $('#grid')])
    el.onclick = (e) => {
      const k = e.target.closest('[data-date]')?.dataset.date;
      if (k) inspect(k);
    };
  $('#trend').onclick = (e) => {
    const id = e.target.closest('[data-id]')?.dataset.id;
    if (id) repLog(id);
  };
  function win(firstToday) {
    const st = stats(),
      goalHit = st.week >= st.goal,
      stripe = firstToday ? stripes.indexOf(st.total) : -1;
    const rows = Training.entries(S.days, st.t, S.book);
    const activeIds = new Set(S.ex.map((e) => e.id));
    const session = rows.filter((log) => log.date === st.t && activeIds.has(log.id));
    const setCount = session.reduce((n, row) => n + (row.sets.length || 1), 0);
    const records = Training.improvements(rows, st.t, activeIds);
    const highlights = records.length
      ? '<div class="best-summary"><strong>' +
        icon('trophy') +
        'New personal best' +
        (records.length > 1 ? 's' : '') +
        '</strong>' +
        records.map((r) => '<div>' + esc(r.name) + '<b>' + esc(r.value) + '</b></div>').join('') +
        '</div>'
      : '';

    chime('done');
    openPanel(
      'win',
      'Workout complete',
      `<div class="center congrats"><span class="buddy">${Flame.drawing('cheer')}</span><h3 class="streak-line"><span style="color:var(--warm)">${st.s}</span> day streak</h3>
 <p class="fine">${esc(currentRoutine().name)} · ${setCount} set${setCount === 1 ? '' : 's'} · ${session.reduce((n, row) => n + row.reps, 0)} reps</p>
 ${highlights}
 <h3>${goalHit ? 'Weekly goal reached' : st.week + ' of ' + st.goal + ' workouts this week'}</h3>
 ${stripe >= 0 ? '<p class="fine">' + ['First', 'Second', 'Third'][stripe] + ' stripe earned · ' + st.total + ' workout' + (st.total === 1 ? '' : 's') + '</p>' : ''}</div>
 <button class="primary" data-action="close">Done</button>`,
    );
  }
  function toggle(id, record = null) {
    if (!account.plus) return;
    const e = S.ex.find((x) => x.id === id);
    if (!e || !S.ready) return;
    const k = tk(),
      o = S.days[k],
      d = { ...o, date: k, done: { ...o?.done }, labels: { ...o?.labels }, u: 0 },
      on = !!record || d.done[id] == null,
      editing = !!record && o?.done?.[id] != null;
    if (on) {
      d.done[id] = record ? Training.total(record.sets) : e.reps;
      d.labels[id] = { name: e.name, note: e.note, routine: currentRoutine().name, ...record };
    } else {
      if (
        Training.cleanSets(d.labels[id]?.sets).length &&
        !confirm('Remove today’s logged sets for ' + e.name + '?')
      )
        return;
      delete d.done[id];
      delete d.labels[id];
    }
    const detailed = Training.syncCompletion(d, S.book);
    S.days[k] = d;
    saveDay(k, 0);
    render();
    if (editing) return;
    if (on) {
      if (detailed) {
        if (clock) resetClock();
        react('cheer');
        win(!o?.complete);
      } else {
        react('cheer');
        chime('check');
      }
    } else react('', 200);
  }
  function bump(id, dl) {
    if (!account.plus) return;
    const e = S.ex.find((x) => x.id === id);
    if (!e || !S.ready) return;
    if (Training.cleanSets(S.days[tk()]?.labels?.[id]?.sets).length) return logSets(e);
    const r = clamp(e.reps + dl, 1, 999);
    if (r === e.reps) return;
    e.reps = r;
    const k = tk(),
      d = S.days[k];
    if (d && d.done[id] != null) {
      S.days[k] = { ...d, done: { ...d.done, [id]: r } };
      saveDay(k, 400);
    }
    savePlan();
    render();
    floater(rowOf(id), dl);
    if (view === 'focus') {
      refreshReps(content, e);
      floater(content, dl);
    }
    react('lift', 540);
    chime('rep');
  }

  // The deadline is absolute so a sleeping tab doesn't slow down a rest.
  const clockKey = LS + '-timer';
  let clock = account.plus ? read(clockKey) : null,
    selected = prefs.rest || 60;
  if (!clock || !Number.isFinite(clock.total) || clock.total <= 0 || !(clock.end > 0 || clock.left > 0))
    clock = null;
  if (clock) clock.guide = false;
  // The page owns the timer. No remote push service or device registration.
  const alerts = (() => {
    const settingsKey = LS + '-alerts';
    const sentKey = LS + '-daily-sent';
    const valid = (time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
    function settings() {
      const saved = read(settingsKey);
      return {
        rest: saved?.rest === true,
        daily: saved?.daily === true,
        time: valid(saved?.time) ? saved.time : '18:00',
      };
    }
    let options = settings();
    let lastSent = read(sentKey);
    const device = window.StreakAlerts;
    let grantedNative = false;
    function schedule() {
      if (!device || !S.ready) return;
      device
        .plan({
          uid: account.uid,
          time: options.daily ? options.time : null,
          end: account.plus && options.rest ? clock?.end : 0,
          done: !!S.days[tk()]?.complete,
        })
        .catch(() => {
          status.textContent = 'Could not schedule reminders. Check notification permissions.';
        });
    }
    const supported =
      !device &&
      window.isSecureContext &&
      'Notification' in window &&
      'serviceWorker' in navigator &&
      typeof window.ServiceWorkerRegistration?.prototype.showNotification === 'function' &&
      typeof Notification.requestPermission === 'function' &&
      (!ios || standalone);
    const status = $('#alert-status');
    const input = $('#alert-time');
    function refresh() {
      for (const name of ['rest', 'daily']) $('#alert-' + name).setAttribute('aria-pressed', options[name]);
      $('#daily-options').hidden = !options.daily;
      input.value = options.time;
      const granted = supported && Notification.permission === 'granted';
      const denied = supported && Notification.permission === 'denied';
      $('#test-alert').hidden = !options.daily && !(options.rest && account.plus);
      $('#test-alert').textContent = supported && !granted && !denied ? 'Enable phone alerts' : 'Test alert';
      if (device) {
        $('#calendar-alert').hidden = true;
        $('#test-alert').textContent = grantedNative ? 'Test alert' : 'Allow notifications';
        status.textContent = grantedNative
          ? 'Reminders are scheduled on this iPhone.'
          : 'Allow notifications to get reminders on this iPhone.';
        schedule();
      } else if (ios && !standalone)
        status.textContent =
          'For phone alerts, add Streak to your Home Screen in Safari, then launch it from there.';
      else if (!supported) status.textContent = 'This browser supports in-app alerts only.';
      else if (denied)
        status.textContent =
          'Phone alerts are blocked. Allow notifications in your device or browser settings. In-app alerts still work.';
      else if (granted)
        status.textContent = 'Keep Streak open for alerts. Your phone may delay them in the background.';
      else
        status.textContent =
          options.rest || options.daily
            ? 'In-app alerts are on. Enable phone alerts to see device notifications.'
            : 'Turn on an alert to allow notifications on this device.';
    }
    async function ask() {
      if (device) {
        try {
          grantedNative = await device.enable();
        } catch {
          grantedNative = false;
        }
        refresh();
        if (!grantedNative) status.textContent = 'Allow notifications for Streak in iPhone Settings.';
        return;
      }
      if (supported && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {}
      }
      refresh();
    }
    async function send(tag, title, body) {
      if (!supported || Notification.permission !== 'granted') return false;
      try {
        const worker = await navigator.serviceWorker.getRegistration();
        if (!worker?.active) return false;
        await worker.showNotification(title, {
          body,
          tag: 'streak-' + tag,
          icon: new URL('icon-192.png', worker.scope).href,
        });
        return true;
      } catch {
        status.textContent = 'Phone alert unavailable. In-app alerts still work.';
        return false;
      }
    }
    for (const name of ['rest', 'daily']) {
      $('#alert-' + name).onclick = () => {
        options[name] = !options[name];
        write(settingsKey, options);
        refresh();
        if (options[name]) ask();
      };
    }
    input.onchange = () => {
      if (valid(input.value)) options.time = input.value;
      else input.value = options.time;
      write(settingsKey, options);
      schedule();
    };
    $('#test-alert').onclick = async () => {
      await ask();
      if (device) {
        if (grantedNative) await device.test().catch(() => toast('Phone alert unavailable'));
        return;
      }
      const sent = await send('test', 'Streak', 'Your workout alerts are ready.');
      toast(sent ? 'Test notification sent' : 'Test alert · In-app reminders work here');
    };
    function target() {
      const date = new Date();
      const [h, m] = options.time.split(':').map(Number);
      date.setHours(h, m, 0, 0);
      return date;
    }
    function check() {
      if (device || !options.daily || !S.ready || lastSent === tk()) return;
      const elapsed = Date.now() - target().getTime();
      if (elapsed < 0 || elapsed >= 5 * 60000) return;
      const today = tk();
      if (read(sentKey) === today || S.days[today]?.complete) return;
      // Skip an active workout. Only one reminder per local day, including reloads.
      if (clock || modal.open) return;
      if (document.hidden && (!supported || Notification.permission !== 'granted')) return;
      lastSent = today;
      write(sentKey, today);
      const message = 'Your workout is ready when you are.';
      send('daily', 'Workout reminder', message).then((sent) => {
        if (!sent || !document.hidden) toast(message);
      });
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        refresh();
        check();
      }
    });
    window.addEventListener('storage', (event) => {
      if (event.key === settingsKey) {
        options = settings();
        refresh();
      }
      if (event.key === sentKey) lastSent = read(sentKey);
    });
    setInterval(check, 15000);
    setTimeout(check, 1000);
    $('#calendar-alert').onclick = () => {
      // A floating local time keeps the same hour across daylight saving changes.
      const start = target();
      if (start.getTime() <= Date.now() || S.days[tk()]?.complete) start.setDate(start.getDate() + 1);
      const stamp = new Date()
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d+Z$/, 'Z');
      const date = key(start).replaceAll('-', '') + 'T' + options.time.replace(':', '') + '00';
      const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Streak//Workout reminder//EN',
        'BEGIN:VEVENT',
        'UID:daily-workout@loganmakesaigames.github.io',
        'DTSTAMP:' + stamp,
        'DTSTART:' + date,
        'DURATION:PT5M',
        'RRULE:FREQ=DAILY',
        'TRANSP:TRANSPARENT',
        'SUMMARY:Streak workout',
        'URL:https://loganmakesaigames.github.io/Workout-streak/',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'TRIGGER:PT0S',
        'DESCRIPTION:Streak workout',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
        '',
      ];
      const link = document.createElement('a');
      link.download = 'Streak-reminder.ics';
      link.href = URL.createObjectURL(
        new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }),
      );
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    };
    function checkDevice() {
      device
        ?.permitted()
        .then((granted) => {
          grantedNative = granted;
          refresh();
        })
        .catch(() => {});
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) checkDevice();
    });
    checkDevice();
    refresh();
    return {
      refresh,
      schedule,
      rest(end) {
        if (device) return;
        if (options.rest && Date.now() - end < 120000) {
          send('rest', 'Rest complete', 'Your rest timer has finished.');
        }
      },
    };
  })();

  const timeText = (s) => pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  const remaining = () =>
    clock ? Math.max(0, Math.ceil((clock.end ? clock.end - Date.now() : clock.left) / 1000)) : selected;
  function saveClock() {
    write(clockKey, clock);
    alerts.schedule();
    paintClock();
    if (!moodT) idleFlame();
  }
  function startClock(sec, guide = false) {
    if (!account.plus) return;
    primeSound();
    clock = { total: sec, end: Date.now() + sec * 1000, left: 0, guide };
    saveClock();
    timerPanel();
  }
  function resetClock() {
    clock = null;
    saveClock();
  }
  function pauseClock() {
    if (!clock) return;
    if (clock.end) {
      clock.left = Math.max(1, clock.end - Date.now());
      clock.end = 0;
    } else {
      clock.end = Date.now() + clock.left;
      clock.left = 0;
      primeSound();
    }
    saveClock();
    timerPanel();
  }
  function paintClock() {
    const n = remaining();
    if (clock && n === 0) {
      const saved = read(clockKey);
      if (saved && saved.end !== clock.end) {
        clock = saved;
        return;
      }
      if (saved) alerts.rest(clock.end);
      const next = clock.guide && view === 'between' && modal.open;
      clock = null;
      write(clockKey, null);
      idleFlame();
      chime('alarm');
      if (next) focusNext();
      else if (view === 'timer') timerPanel('Rest complete');
      else if (!modal.open) {
        toast('Rest complete');
        react('lift', 680);
      }
    }
    const label = clock ? (clock.end ? '' : 'Ⅱ ') + timeText(n) : 'Rest timer';
    if ($('#timer span').textContent !== label) $('#timer span').textContent = label;
    $('#timer').classList.toggle('active', !!clock);
    $('#timer').classList.toggle('paused', !!clock && !clock.end);
    if (view === 'timer' || view === 'between') {
      const ring = $('.clock');
      if (!ring) return;
      const t = timeText(remaining());
      if (ring.querySelector('strong').textContent !== t) ring.querySelector('strong').textContent = t;
      ring.style.setProperty('--portion', (clock ? (remaining() / clock.total) * 100 : 100) + '%');
    }
  }
  function timerPanel(title) {
    if (!account.plus) return;
    const guided = !!clock?.guide,
      up = nextExercise();
    openPanel(
      guided ? 'between' : 'timer',
      title || (guided ? 'Rest break' : 'Rest timer'),
      `<div class="center">
  <div class="clock"><span class="buddy">${Flame.drawing('rest')}</span><strong></strong></div>
  ${guided && up ? `<p class="fine">Up next</p><h3>${esc(up.name)} · ${up.reps} reps</h3>` : ''}
  ${
    clock
      ? `<div class="actions"><button class="btn" data-action="pause">${clock.end ? icon('pause') + 'Pause' : icon('play') + 'Resume'}</button><button class="btn" data-action="extend">${icon('plus')}15 sec</button></div>
  ${guided ? '<button class="primary" data-action="skip">Skip rest ' + icon('skip-forward') + '</button>' : '<button class="primary" data-action="close">Keep timer running</button><button class="textbtn" data-action="reset">' + icon('rotate-ccw') + 'Reset timer</button>'}`
      : `<div class="choices">${[30, 45, 60, 90, 120, 180].map((sec) => `<button aria-pressed="${selected === sec}" data-sec="${sec}">${sec < 60 ? sec + 's' : Math.floor(sec / 60) + ':' + pad(sec % 60)}</button>`).join('')}</div><button class="primary" data-action="timer-start">${icon('play')}Start timer</button>`
  }
 </div>`,
    );
    paintClock();
  }
  idleFlame();
  setInterval(() => {
    if (clock) paintClock();
  }, 250);
  $('#timer').onclick = () => timerPanel();
  const nextExercise = () => order(S.ex).find((e) => S.days[tk()]?.done[e.id] == null);
  function begin() {
    if (!account.plus) return;
    if (!S.ready) return;
    if (!nextExercise()) {
      inspect(tk());
      return;
    }
    primeSound();
    guideDate = tk();
    if (clock && remaining() > 0) {
      clock.guide = true;
      saveClock();
      timerPanel();
      return;
    }
    focusNext();
  }
  function focusNext() {
    if (!account.plus) return;
    if (guideDate !== tk()) {
      closePanel();
      render();
      toast('A new day has started');
      return;
    }
    const e = nextExercise();
    if (!e) {
      inspect(tk());
      return;
    }
    focused = e.id;
    const last = historyFor(e).find((row) => row.date !== tk());
    react('lift', 540);
    openPanel(
      'focus',
      `Exercise ${doneToday() + 1} of ${S.ex.length}`,
      `<div class="center large">
 <div class="bar"><i style="width:${(100 * doneToday()) / S.ex.length}%"></i></div>
 ${picture(e)}<h3 class="nm">${esc(e.name)}</h3><p class="fine">${details(e)}</p>
 ${repControl(e)}
 ${last ? '<p class="fine">Last time · ' + (last.sets.length ? setText(last.sets, last.unit) : last.reps + ' reps') + '</p>' : ''}
 <button class="btn full" data-action="logsets">${icon('dumbbell')} Log sets & weight</button>
 <button class="primary" data-action="done">${icon('check')}${doneToday() + 1 === S.ex.length ? 'Finish workout' : 'Complete exercise'}</button>
 <button class="textbtn" data-action="close">Back to checklist</button>
 </div>`,
    );
    refreshReps(content, e);
  }
  function completeCurrent() {
    if (!account.plus) return;
    if (guideDate !== tk() || !focused || focused !== nextExercise()?.id) {
      focusNext();
      return;
    }
    toggle(focused);
    if (view === 'win') return;
    if (prefs.rest) startClock(prefs.rest, true);
    else focusNext();
  }
  $('#start').onclick = begin;
  content.onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const { skin, d, sec, action, date } = b.dataset;
    if (skin != null) {
      prefs.skin = Number(skin);
      applyPrefs();
      content.querySelectorAll('[data-skin]').forEach((el) => el.setAttribute('aria-pressed', el === b));
      react('cheer');
      chime('rep');
    }
    if (d && view === 'focus') bump(focused, Number(d));
    if (sec) {
      selected = Number(sec);
      content.querySelectorAll('[data-sec]').forEach((el) => el.setAttribute('aria-pressed', el === b));
      paintClock();
    }
    if (date) inspect(date);
    switch (action) {
      case 'begin':
        begin();
        break;
      case 'close':
        closePanel();
        break;
      case 'timer-start':
        startClock(selected);
        break;
      case 'reset':
        resetClock();
        timerPanel();
        break;
      case 'skip':
        resetClock();
        focusNext();
        break;
      case 'pause':
        pauseClock();
        break;
      case 'extend':
        if (clock && clock.total < 3600) {
          clock.total += 15;
          if (clock.end) clock.end += 15000;
          else clock.left += 15000;
          saveClock();
        }
        break;
      case 'logsets':
        logSets(nextExercise(), true);
        break;
      case 'done':
        completeCurrent();
        break;
    }
  };
  $('#list').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const id = b.closest('.ex').dataset.id;
    if (b.hasAttribute('data-log')) logSets(S.ex.find((e) => e.id === id));
    else if (b.dataset.d) bump(id, +b.dataset.d);
    else toggle(id);
  };
  $('#edit').onclick = () => {
    show('set');
    $('#editor').scrollIntoView({ block: 'start' });
    $('#add').focus({ preventScroll: true });
  };
  $('#weekly').onclick = () => {
    show('set');
    $('#goal-panel').scrollIntoView({ block: 'start' });
  };
  $('#home').onclick = () => show('today');
  let installEvent;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e;
    $('#install-btn').hidden = false;
  });
  $('#install-btn').onclick = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    installEvent = null;
    $('#install-btn').hidden = true;
  };
  addEventListener('appinstalled', () => {
    $('#install').hidden = true;
  });
  paintClock();

  $('.tabs').addEventListener('click', (ev) => {
    const b = ev.target.closest('.tb');
    if (b) show(b.dataset.v);
  });
  $('#poke').addEventListener('click', poke);
  $('#gm').addEventListener('click', () => goal(-1));
  $('#gp').addEventListener('click', () => goal(1));
  $('#ed').addEventListener('input', (ev) => {
    setDirty(true);
    if (!ev.isComposing && ev.target.matches('.en')) typing(ev.target.closest('.er'));
  });
  $('#ed').addEventListener('change', (ev) => {
    setDirty(true);
    if (ev.target.matches('.et')) refreshArt(ev.target.closest('.er'));
  });
  $('#ed').addEventListener('keydown', (ev) => {
    if (ev.target.matches('.en') && ev.key === 'Enter' && !ev.isComposing) {
      ev.preventDefault();
      ev.target.blur();
    }
  });
  $('#ed').addEventListener('focusout', (ev) => {
    if (!ev.target.matches('.en')) return;
    const row = ev.target.closest('.er');
    if (ev.relatedTarget?.closest('.find-move')) return;
    // Keep the pointer target in place until mobile browsers deliver click.
    setTimeout(() => {
      if (row.isConnected && ev.target !== document.activeElement) finishName(row);
    }, 180);
  });
  $('#ed').addEventListener('mousedown', (ev) => {
    if (ev.target.closest('.find-move button')) ev.preventDefault();
  });
  $('#ed').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const r = b.closest('.er'),
      data = b.dataset;
    if (b.matches('.remove-ex')) {
      r.remove();
      setDirty(true);
      return;
    }
    if (b.matches('.art-pick') || 'browse' in data) {
      finishName(r);
      browseArt(r);
      return;
    }
    if ('undoName' in data) {
      r.dataset.keep = '1';
      fillName(r, r.dataset.original);
    } else if (data.complete) {
      const hit = Catalog.match(draft(r).name);
      const label =
        (hit.item?.id === data.complete && hit.suggestion) || Catalog.byId.get(data.complete).name;
      r.dataset.art = '';
      fillName(r, label);
      r.querySelector('.en').blur();
    }
  });
  $('#add').addEventListener('click', () => addRow());

  $('#cx').addEventListener('click', buildEditor);
  $('#sv').addEventListener('click', saveEdit);
  $('#bk').addEventListener('click', async () => {
    const txt = JSON.stringify({ app: 'workout-streak', ...snapshot() });
    try {
      await navigator.clipboard.writeText(txt);
      $('#bt').hidden = true;
      toast('Backup copied');
    } catch (e) {
      const t = $('#bt');
      t.value = txt;
      t.hidden = false;
      t.focus();
      t.select();
      toast('Copy the text below');
    }
  });
  $('#rs').addEventListener('click', () => {
    const w = $('#rw');
    w.hidden = !w.hidden;
    if (!w.hidden) $('#rt').focus();
  });
  $('#rpaste').addEventListener('click', async () => {
    try {
      $('#rt').value = await navigator.clipboard.readText();
    } catch (e) {
      toast('Long-press the box and tap Paste');
    }
  });
  $('#rgo').addEventListener('click', async () => {
    let v = null;
    try {
      v = JSON.parse($('#rt').value);
    } catch (e) {}
    if (
      !v ||
      !Array.isArray(v.ex) ||
      !v.ex.length ||
      v.ex.some((e) => !e || !e.name || !e.id) ||
      !v.days ||
      Array.isArray(v.days) ||
      typeof v.days !== 'object' ||
      !Array.isArray(v.goals) ||
      v.goals.some((g) => !g) ||
      Object.keys(v.days).some((k) => !DAYKEY.test(k) || !v.days[k]?.done)
    ) {
      toast('That doesn’t look like a backup');
      return;
    }
    const partial = !account.preview && !account.plus;
    if (
      !window.confirm(
        partial
          ? 'Restore completed check-ins and weekly goals? Detailed routines stay in the backup.'
          : account.preview
            ? 'Replace your current routine and workout history with this backup?'
            : 'Restore this routine and merge its workout dates into your account?',
      )
    )
      return;
    const original = snapshot();
    if (!account.preview) {
      const days = { ...S.days };
      for (const [k, d] of Object.entries(v.days)) {
        if (!partial) days[k] = d;
        else if (d.complete && !days[k]?.complete)
          days[k] = {
            ...days[k],
            done: days[k]?.done || {},
            labels: days[k]?.labels || {},
            complete: true,
            quick: true,
          };
      }
      v = { ...v, days, ex: partial ? S.ex : v.ex, book: partial ? Training.pack(S.book) : v.book };
    }
    apply(v);
    const now = Date.now();
    S.pu = now;
    for (const k in S.days) S.days[k].u = now;
    try {
      await persist();
    } catch {
      apply(original);
      toast('Restore could not finish. Check your backup.');
      return;
    }
    buildList();
    buildEditor();
    render();
    $('#rw').hidden = true;
    $('#rt').value = '';
    toast('Backup restored');
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (tk() !== shown) {
        shown = tk();
        if (modal.open) closePanel();
        render();
      }
      paintClock();
    }
  });
  setInterval(() => {
    if (tk() !== shown) {
      shown = tk();
      if (modal.open) closePanel();
      render();
    }
  }, 30000);

  apply(account.data || {});
  const adopting = !!account.earlier;
  if (adopting) adopt(account.earlier);
  if (!window.StreakNative && !standalone && location.protocol !== 'file:') {
    $('#instt').textContent = ios
      ? 'In Safari, tap Share, then Add to Home Screen.'
      : 'Choose Install app or Add to Home Screen in your browser.';
    $('#install').hidden = false;
  }
  S.ready = true;
  buildList();
  backupUI();
  membership();
  $('#gate').hidden = true;
  document.body.classList.remove('locked');
  if (adopting) {
    render();
    persist('profile').then(
      () => {
        account.adopted();
        toast('Your earlier workouts are back');
      },
      () => {},
    );
  }
  account.watch?.(membership, () => note('Couldn’t verify Pro. Your free streak is available.', 1));
  // Takes in changes from another device. Returns whether anything here changed.
  function receive(kind, data) {
    if (kind === 'profile') {
      if (+data.pu <= S.pu) return false;
      if (dirty) {
        note('Another device changed your routine. Reload before editing to keep its changes.', 1);
        return false;
      }
      apply(data);
      buildList();
      buildEditor();
    } else {
      let changed = false;
      for (const [k, day] of Object.entries(data)) {
        if (!DAYKEY.test(k) || !day?.done || (S.days[k] && (+day.u || 0) <= (S.days[k].u || 0))) continue;
        S.days[k] = cleanDay(k, day);
        changed = true;
      }
      if (!changed) return false;
    }
    if (modal.open && !['plans', 'delete', 'sync', 'signout'].includes(view)) closePanel();
    render();
    return true;
  }
  account.sync?.(receive, () => note('Sync paused. Check your connection and reload.', 1));
  if (account.preview && Link) {
    Link.current = Link.attach({
      uid: account.uid,
      link: account.link,
      keep(link) {
        account.link = link;
        persist('link', true);
      },
      snapshot,
      changed: syncUI,
      async adopt({ days, ...plan }) {
        const profile = receive('profile', plan);
        if (receive('days', days) || profile) await persist('sync', true);
      },
    });
    syncUI();
    if (account.fresh) syncCode(true);
  }
  const returned = new URL(location.href);
  if (!account.preview && returned.searchParams.has('billing')) {
    const result = returned.searchParams.get('billing');
    history.replaceState(null, '', location.pathname);
    toast(
      result === 'cancel'
        ? 'Checkout canceled'
        : account.plus
          ? 'Streak Pro is active'
          : 'Checking your membership…',
    );
  }
}
Accounts.start()
  .then(runStreak)
  .catch((error) => {
    console.error(error);
    document.getElementById('gmsg').textContent = 'Couldn’t open Streak. Reload to try again.';
  });

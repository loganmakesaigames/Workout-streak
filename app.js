{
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
  const LS = 'workout-streak-v1',
    DAYKEY = /^\d{4}-\d\d-\d\d$/;
  // Inside Claude the page runs in a frame and saves to the Claude account. On its own (the home screen app)
  // it saves on the phone, and with config.js filled in, to the person's Google account through Firebase.
  const framed =
    !!window.claude &&
    (() => {
      try {
        return window.self !== window.top;
      } catch (e) {
        return true;
      }
    })();
  const standalone =
    !framed && (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches);
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const CFG = window.STREAK_CONFIG || {};
  const cloudOn = !framed && !!(CFG.firebase && CFG.firebase.apiKey && CFG.googleClientId);
  const FBV = 'https://www.gstatic.com/firebasejs/13.4.0/';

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
    ex: fresh(),
    goals: [{ from: '', goal: 3 }],
    days: {},
    pu: 0,
    ready: false,
    mode: 'off',
    uid: null,
    email: '',
    mirrorUid: null,
  };
  const Q = {},
    CT = {};
  let planRef = null,
    daysCol = null,
    FB = null,
    shown = tk(),
    timer = 0,
    lt = 0,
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
      Object.entries(d.done).filter(([id, n]) => typeof n === 'number' && n >= 1 && n <= 999),
    ),
    labels: d.labels || {},
    complete: !!d.complete,
    u: +d.u || 0,
  });

  function apply(v) {
    if (Array.isArray(v.ex)) {
      const ex = v.ex
        .filter((e) => e && e.id && e.name)
        .map((e) => ({
          id: String(e.id).slice(0, 40),
          name: String(e.name).slice(0, 40),
          art: Moves.has(e.art) ? e.art : '',
          note: String(e.note || '').slice(0, 40),
          reps: clamp(Math.round(+e.reps) || 1, 1, 999),
          start: clamp(Math.round(+e.start) || Math.round(+e.reps) || 1, 1, 999),
          type: Object.hasOwn(TYPES, e.type) ? e.type : 'auto',
        }));
      if (ex.length) S.ex = ex.filter((e, i) => ex.findIndex((x) => x.id === e.id) === i);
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
  $('#gate-flame').innerHTML = Flame.drawing();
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
 <button class="exercise act" aria-pressed="false">${picture(e)}<span><span class="nm">${esc(e.name)}</span><span class="sub">${details(e)}</span></span></button>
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
    const ks = Object.keys(S.days).sort();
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
          up = e.reps - e.start;
        const line =
          pts.length > 1
            ? `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map((p, i) => `${((i / (pts.length - 1)) * 100).toFixed(1)},${y(p).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--hot2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`
            : '<span class="tw">—</span>';
        return `<li><button data-id="${esc(e.id)}"><div><span class="nm">${esc(e.name)}</span><span class="sub">${e.start} → ${e.reps} reps</span></div>${line}<b class="${up > 0 ? 'up' : ''}">${up > 0 ? '+' + up : up}</b>${icon('chevron-right')}</button></li>`;
      })
      .join('');
  }

  function render() {
    const st = stats();
    $('#date').textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
    hero(st);
    list();
    hist(st);
    trend();
    medals(st);
    $('#s1').textContent = st.s;
    $('#s2').textContent = st.best;
    $('#s3').textContent = st.total;
    $('#gv').textContent = st.goal;
    document.body.classList.toggle('wait', !S.ready);
  }

  // Saving. Claude account: one write at a time per document. Google account: Firestore keeps its own
  // offline queue, so writes are sent without waiting. Phone: one small record, also kept as a copy when signed in.
  function save(p, data, ms) {
    const q = Q[p] || (Q[p] = { busy: false, next: null, t: 0 });
    q.next = JSON.parse(JSON.stringify(data));
    clearTimeout(q.t);
    q.t = setTimeout(() => flush(p), ms);
  }
  async function flush(p, again) {
    const q = Q[p];
    clearTimeout(q.t);
    if (q.busy || !q.next) return;
    const data = q.next;
    q.next = null;
    q.busy = true;
    let ok = true;
    try {
      await (p === 'plan' ? planRef : daysCol.doc(p.slice(5))).set(data);
    } catch (err) {
      ok = false;
      if (err && err.code === 'unavailable' && !again) {
        q.busy = false;
        if (!q.next) q.next = data;
        q.t = setTimeout(() => flush(p, 1), 700 + Math.random() * 900);
        return;
      }
      note(
        err && err.code === 'quota_exceeded'
          ? 'Storage is full, so that change wasn’t saved.'
          : 'Couldn’t save that change — check your connection.',
        1,
      );
    }
    q.busy = false;
    if (ok && $('#note').dataset.err) note('');
    if (q.next) flush(p);
  }
  function saveLocal() {
    clearTimeout(lt);
    lt = 0;
    try {
      localStorage.setItem(
        LS,
        JSON.stringify({ v: 2, uid: S.uid, ex: S.ex, goals: S.goals, days: S.days, pu: S.pu }),
      );
    } catch (e) {
      note('Couldn’t save on this device — storage may be full.', 1);
    }
  }
  const queueLocal = () => {
    clearTimeout(lt);
    lt = setTimeout(saveLocal, 150);
  };
  const planBody = () => ({ ex: S.ex, goals: S.goals, u: S.pu, v: 2 });
  const cloudRef = (p) =>
    p === 'plan' ? FB.F.doc(FB.db, 'users', S.uid) : FB.F.doc(FB.db, 'users', S.uid, 'days', p.slice(5));
  const syncErr = () => note('Couldn’t sync to your account — your changes are saved on this phone.', 1);
  function cloudWrite(p) {
    if (!FB || !S.uid) return;
    const data = p === 'plan' ? planBody() : S.days[p.slice(5)];
    if (!data) return;
    FB.F.setDoc(cloudRef(p), JSON.parse(JSON.stringify(data))).catch(syncErr);
  }
  function cloudSet(p, ms) {
    clearTimeout(CT[p]);
    CT[p] = setTimeout(() => {
      delete CT[p];
      cloudWrite(p);
    }, ms);
  }
  function pushMany(paths) {
    if (!FB || !S.uid) return;
    for (let i = 0; i < paths.length; i += 400) {
      const b = FB.F.writeBatch(FB.db);
      for (const p of paths.slice(i, i + 400)) {
        const data = p === 'plan' ? planBody() : S.days[p.slice(5)];
        if (data) b.set(cloudRef(p), JSON.parse(JSON.stringify(data)));
      }
      b.commit().catch(syncErr);
    }
  }
  function savePlan() {
    S.pu = Date.now();
    if (S.mode === 'db') save('plan', { ex: S.ex, goals: S.goals, v: 1 }, 500);
    else if (S.mode === 'cloud') {
      queueLocal();
      cloudSet('plan', 500);
    } else if (S.mode === 'local') queueLocal();
  }
  function saveDay(k, ms) {
    if (S.days[k]) S.days[k].u = Date.now();
    if (S.mode === 'db') save('days/' + k, S.days[k], ms);
    else if (S.mode === 'cloud') {
      queueLocal();
      cloudSet('days/' + k, ms);
    } else if (S.mode === 'local') queueLocal();
  }
  const flushAll = () => {
    for (const p in Q) flush(p);
    for (const p in CT) {
      clearTimeout(CT[p]);
      delete CT[p];
      cloudWrite(p);
    }
    if (lt) saveLocal();
  };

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
    const id = 'x' + Date.now().toString(36);
    $('#ed').insertAdjacentHTML('beforeend', erow({ id, name, note: '', reps: 10, type: 'auto' }));
    setDirty(true);
    const r = $('#ed').lastElementChild;
    if (!name) r.querySelector('.en').focus({ preventScroll: true });
    r.scrollIntoView({ block: 'center' });
    return r;
  }
  function browseArt(r = null) {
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
    $('#ed').innerHTML = order(S.ex).map(erow).join('');
    setDirty(false);
  }
  function saveEdit() {
    if (!S.ready) return;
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
    S.ex = ex;
    savePlan();
    const k = tk(),
      d = S.days[k];
    if (d) {
      for (const e of ex) {
        if (d.done[e.id] != null) {
          d.done[e.id] = e.reps;
          d.labels ??= {};
          d.labels[e.id] = { name: e.name, note: e.note };
        }
      }
      saveDay(k, 0);
      const c = ex.every((x) => d.done[x.id] != null);
      if (c !== d.complete) {
        S.days[k] = { ...d, complete: c };
        saveDay(k, 0);
      }
    }
    buildList();
    buildEditor();
    render();
    offerUndo(changes);
    show('today');
  }

  function backupUI() {
    $('#where').textContent =
      S.mode === 'db'
        ? 'Your workouts are saved to your Claude account. Copy a backup to move them into the phone app.'
        : S.mode === 'cloud'
          ? `Your workouts are saved to your Google account${S.email ? ' (' + S.email + ')' : ''}. A backup is an extra copy you can keep in Notes.`
          : S.mode === 'local'
            ? cloudOn
              ? 'You’re not signed in, so your workouts are only saved on this phone.'
              : 'Your workouts are saved in this browser. Copy a backup before switching devices or clearing browser data.'
            : 'Saving is off in this view.';
    $('#rs').hidden = S.mode !== 'local' && S.mode !== 'cloud';
    $('#accw').hidden = !cloudOn;
    $('#who').textContent =
      S.mode === 'cloud' ? `Signed in as ${S.email || 'your Google account'}` : 'Not signed in.';
    $('#signin').hidden = S.mode === 'cloud';
    $('#signout').hidden = S.mode !== 'cloud';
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
    if (v === 'set' && !dirty) buildEditor();
    window.scrollTo(0, 0);
  }

  // ---------- Google account (Firebase) ----------
  const homeUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
  const rnd = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  function gate(state, msg) {
    $('#gate').hidden = state === 'off';
    $('#gmsg').textContent = msg || '';
    $('#gbtn').disabled = state === 'busy';
    $('#gbtn').textContent = state === 'busy' ? 'Signing you in…' : 'Continue with Google';
    $('#gskip').hidden = state !== 'error';
    $('#gnote').hidden = !Object.keys(S.days).length || !!S.mirrorUid;
  }
  // Google sends the person back to this page with a signed ID token. iPhone home screen apps can't finish
  // a sign-in popup, so this uses a full-page redirect and hands the token to Firebase.
  function google() {
    const st = { nonce: rnd(), state: rnd() };
    try {
      localStorage.setItem(LS + '-oauth', JSON.stringify(st));
    } catch (e) {}
    const p = new URLSearchParams({
      client_id: CFG.googleClientId,
      redirect_uri: homeUrl(),
      response_type: 'id_token',
      scope: 'openid email profile',
      nonce: st.nonce,
      state: st.state,
      prompt: 'select_account',
    });
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + p;
  }
  function takeHash() {
    if (!/(^|[#&])(id_token|error)=/.test(location.hash)) return null;
    const q = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, '', homeUrl());
    let st = {};
    try {
      st = JSON.parse(localStorage.getItem(LS + '-oauth') || '{}');
      localStorage.removeItem(LS + '-oauth');
    } catch (e) {}
    if (q.get('error'))
      return {
        err: q.get('error') === 'access_denied' ? 'Sign-in was cancelled.' : 'Google said: ' + q.get('error'),
      };
    const t = q.get('id_token');
    if (!t || !st.state || q.get('state') !== st.state) return { err: 'Sign-in didn’t finish. Try again.' };
    try {
      const b = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      if (JSON.parse(atob(b)).nonce !== st.nonce) throw 0;
    } catch (e) {
      return { err: 'Sign-in didn’t finish. Try again.' };
    }
    return { token: t };
  }
  async function loadFB() {
    const [A, Au, F] = await Promise.all([
      import(FBV + 'firebase-app.js'),
      import(FBV + 'firebase-auth.js'),
      import(FBV + 'firebase-firestore.js'),
    ]);
    const app = A.initializeApp(CFG.firebase);
    const auth = Au.initializeAuth(app, {
      persistence: [Au.indexedDBLocalPersistence, Au.browserLocalPersistence],
    });
    const db = F.initializeFirestore(app, { localCache: F.persistentLocalCache() });
    return { Au, F, auth, db };
  }
  // Newest copy wins, item by item, so nothing done on this phone or another one gets lost.
  function merge(c) {
    const up = [];
    if (Array.isArray(c.ex) && (+c.u || 0) >= (S.pu || 0)) {
      apply({ ex: c.ex, goals: c.goals });
      S.pu = +c.u || 0;
    } else up.push('plan');
    const cd = c.days || {};
    for (const k in cd) {
      const d = cd[k];
      if (!DAYKEY.test(k) || !d || !d.done || typeof d.done !== 'object') continue;
      const l = S.days[k];
      if (!l || (+d.u || 0) > (l.u || 0)) S.days[k] = cleanDay(k, d);
    }
    for (const k in S.days) {
      const d = cd[k];
      if (!d || (S.days[k].u || 0) > (+d.u || 0)) up.push('days/' + k);
    }
    return up;
  }
  async function enterCloud(u) {
    if (S.mirrorUid && S.mirrorUid !== u.uid) {
      S.ex = fresh();
      S.goals = [{ from: '', goal: 3 }];
      S.days = {};
      S.pu = 0;
    }
    const firstTime = !S.mirrorUid;
    S.uid = u.uid;
    S.email = u.email || '';
    S.mode = 'cloud';
    S.ready = true;
    S.mirrorUid = u.uid;
    gate('off');
    buildList();
    render();
    backupUI();
    saveLocal();
    const { F, db } = FB;
    try {
      const [ps, ds] = await Promise.all([
        F.getDoc(F.doc(db, 'users', u.uid)),
        F.getDocs(F.collection(db, 'users', u.uid, 'days')),
      ]);
      const c = { days: {} };
      if (ps.exists()) Object.assign(c, ps.data());
      ds.forEach((s) => {
        c.days[s.id] = s.data();
      });
      const up = merge(c);
      pushMany(up);
      saveLocal();
      buildList();
      render();
      if (firstTime && up.length > 1) toast('Your workouts are now saved to your account');
    } catch (e) {
      note('Can’t reach your account right now — showing what’s saved on this phone.', 1);
    }
  }
  async function signOutNow() {
    if (!FB) return;
    if (!navigator.onLine) {
      toast('Connect to the internet to sign out');
      return;
    }
    flushAll();
    try {
      await Promise.race([FB.F.waitForPendingWrites(FB.db), new Promise((_, r) => setTimeout(r, 8000))]);
    } catch (e) {
      toast('Still saving — try again in a moment');
      return;
    }
    await FB.Au.signOut(FB.auth);
    try {
      localStorage.removeItem(LS);
    } catch (e) {}
    location.reload();
  }
  function useLocal() {
    S.mode = 'local';
    S.ready = true;
    gate('off');
    buildList();
    render();
    backupUI();
  }

  async function startPhone() {
    try {
      const v = JSON.parse(localStorage.getItem(LS) || 'null');
      if (v) {
        apply(v);
        S.mirrorUid = v.uid || null;
      }
    } catch (e) {}
    try {
      navigator.storage.persist().catch(() => {});
    } catch (e) {}
    if (!standalone && location.protocol !== 'file:') {
      $('#instt').textContent = ios
        ? 'In Safari, tap Share, then Add to Home Screen.'
        : 'Choose Install app or Add to Home Screen from the browser menu, if available.';
      $('#install').hidden = false;
    }
    if (
      'serviceWorker' in navigator &&
      (location.protocol === 'https:' ||
        location.hostname === 'localhost' ||
        location.hostname === '127.0.0.1')
    )
      navigator.serviceWorker.register('sw.js').catch(() => {});
    buildList();
    render();
    if (!cloudOn) {
      S.mode = 'local';
      S.ready = true;
      render();
      backupUI();
      return;
    }
    const ret = takeHash();
    gate(ret && ret.token ? 'busy' : 'on', ret && ret.err);
    try {
      FB = await loadFB();
    } catch (e) {
      gate('error', 'Couldn’t load sign-in — check your connection.');
      return;
    }
    let pending = !!(ret && ret.token);
    FB.Au.onAuthStateChanged(FB.auth, (u) => {
      if (u) {
        if (S.uid !== u.uid) enterCloud(u);
      } else if (!pending && S.mode !== 'local')
        gate($('#gmsg').textContent ? 'error' : 'on', $('#gmsg').textContent);
    });
    if (pending) {
      try {
        await FB.Au.signInWithCredential(FB.auth, FB.Au.GoogleAuthProvider.credential(ret.token));
      } catch (e) {
        gate('error', 'Google sign-in isn’t working yet (' + ((e && e.code) || 'error') + ').');
      }
      pending = false;
    }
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
    const title = d?.complete
      ? 'Workout complete'
      : entries.length
        ? 'In progress'
        : k === tk()
          ? 'Ready when you are'
          : 'No exercises logged';
    const rows = entries
      .map(([id, reps]) => {
        const info = d.labels?.[id] || S.ex.find((e) => e.id === id) || DEF.find((e) => e.id === id);
        return `<div class="entry"><span>${esc(info?.name || 'Past exercise')}<small class="sub">${esc(info?.note || '')}</small></span><b>${Number(reps)} reps</b></div>`;
      })
      .join('');
    openPanel(
      'history',
      dayName(k),
      `<div class="summary">${icon(d?.complete ? 'circle-check' : 'calendar-days')}<div><h3>${title}</h3><p class="fine">${entries.length} exercise${entries.length === 1 ? '' : 's'} · ${sum} reps</p></div></div>${rows}${k === tk() && !d?.complete ? '<button class="primary" data-action="begin">' + (entries.length ? 'Continue' : 'Start') + ' workout</button>' : ''}`,
    );
  }
  function repLog(id) {
    const e = S.ex.find((ex) => ex.id === id);
    if (!e) return;
    const ks = Object.keys(S.days)
      .filter((k) => S.days[k].done[id] != null && k <= tk())
      .sort()
      .reverse();
    openPanel(
      'log',
      e.name,
      `<div class="summary">${icon('dumbbell')}<div><h3>${e.reps} reps</h3><p class="fine">Started at ${e.start} reps</p></div></div>` +
        (ks
          .map(
            (k) =>
              `<button class="entry full" data-date="${k}"><span>${dayName(k)} ${k.slice(0, 4)}</span><b>${Number(S.days[k].done[id])} reps</b></button>`,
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
  function win() {
    const st = stats(),
      goalHit = st.week >= st.goal,
      stripe = stripes.indexOf(st.total);
    chime('done');
    openPanel(
      'win',
      'Workout complete',
      `<div class="center congrats"><span class="buddy">${Flame.drawing('cheer')}</span><h3 class="streak-line"><span style="color:var(--warm)">${st.s}</span> day streak</h3>
 <p class="fine">${S.ex.length} exercise${S.ex.length === 1 ? '' : 's'} · ${S.ex.reduce((sum, e) => sum + Number(S.days[st.t].done[e.id]), 0)} reps</p>
 <h3>${goalHit ? 'Weekly goal reached' : st.week + ' of ' + st.goal + ' workouts this week'}</h3>
 ${stripe >= 0 ? '<p class="fine">' + ['First', 'Second', 'Third'][stripe] + ' stripe earned · ' + st.total + ' workout' + (st.total === 1 ? '' : 's') + '</p>' : ''}</div>
 <button class="primary" data-action="close">Done</button>`,
    );
  }
  function toggle(id) {
    const e = S.ex.find((x) => x.id === id);
    if (!e || !S.ready) return;
    const k = tk(),
      o = S.days[k],
      d = { date: k, done: { ...o?.done }, labels: { ...o?.labels }, complete: false, u: 0 },
      on = d.done[id] == null;
    if (on) {
      d.done[id] = e.reps;
      d.labels[id] = { name: e.name, note: e.note };
    } else {
      delete d.done[id];
      delete d.labels[id];
    }
    d.complete = S.ex.every((x) => d.done[x.id] != null);
    S.days[k] = d;
    saveDay(k, 0);
    render();
    if (on) {
      if (d.complete) {
        if (clock) resetClock();
        react('cheer');
        win();
      } else {
        react('cheer');
        chime('check');
      }
    } else react('', 200);
  }
  function bump(id, dl) {
    const e = S.ex.find((x) => x.id === id);
    if (!e || !S.ready) return;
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
  let clock = read(clockKey),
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
    const supported =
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
      $('#test-alert').hidden = !options.daily && !options.rest;
      $('#test-alert').textContent = supported && !granted && !denied ? 'Enable phone alerts' : 'Test alert';
      if (ios && !standalone)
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
    };
    $('#test-alert').onclick = async () => {
      await ask();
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
      if (!options.daily || !S.ready || lastSent === tk()) return;
      const elapsed = Date.now() - target().getTime();
      if (elapsed < 0 || elapsed >= 5 * 60000) return;
      const today = tk();
      if (read(sentKey) === today || S.days[today]?.complete || read(LS)?.days?.[today]?.complete) return;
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
    refresh();
    return {
      rest(end) {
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
    paintClock();
    if (!moodT) idleFlame();
  }
  function startClock(sec, guide = false) {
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
    react('lift', 540);
    openPanel(
      'focus',
      `Exercise ${doneToday() + 1} of ${S.ex.length}`,
      `<div class="center large">
 <div class="bar"><i style="width:${(100 * doneToday()) / S.ex.length}%"></i></div>
 ${picture(e)}<h3 class="nm">${esc(e.name)}</h3><p class="fine">${details(e)}</p>
 ${repControl(e)}
 <button class="primary" data-action="done">${icon('check')}${doneToday() + 1 === S.ex.length ? 'Finish workout' : 'Complete exercise'}</button>
 <button class="textbtn" data-action="close">Back to checklist</button>
 </div>`,
    );
    refreshReps(content, e);
  }
  function completeCurrent() {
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
      case 'done':
        completeCurrent();
        break;
    }
  };
  $('#list').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const id = b.closest('.ex').dataset.id;
    if (b.dataset.d) bump(id, +b.dataset.d);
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
    const txt = JSON.stringify({ app: 'workout-streak', v: 2, ex: S.ex, goals: S.goals, days: S.days });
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
  $('#rgo').addEventListener('click', () => {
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
    if (!window.confirm('Replace your current routine and workout history with this backup?')) return;
    apply(v);
    const now = Date.now();
    S.pu = now;
    for (const k in S.days) S.days[k].u = now;
    saveLocal();
    if (S.mode === 'cloud') pushMany(['plan', ...Object.keys(S.days).map((k) => 'days/' + k)]);
    buildList();
    buildEditor();
    render();
    $('#rw').hidden = true;
    $('#rt').value = '';
    toast('Backup restored');
  });
  $('#gbtn').addEventListener('click', google);
  $('#signin').addEventListener('click', google);
  $('#gskip').addEventListener('click', useLocal);
  $('#signout').addEventListener('click', signOutNow);
  addEventListener('pagehide', flushAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushAll();
    else {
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

  async function boot() {
    if (!framed) return startPhone();
    buildList();
    render();
    note('Loading your progress…');
    timer = setTimeout(() => {
      if (!S.ready) note('Can’t reach your saved progress yet — check your connection.', 1);
    }, 10000);
    const off = (m) => {
      clearTimeout(timer);
      S.ready = true;
      S.mode = 'off';
      note(m, 1);
      render();
      backupUI();
    };
    try {
      let c = window.claude;
      for (let i = 0; !(c && c.use) && i < 30; i++) {
        await new Promise((r) => setTimeout(r, 100));
        c = window.claude;
      }
      const db = c && c.use ? await c.use('db') : null,
        u = db ? await c.use('user') : null,
        uid = u ? await u.id() : null;
      if (!db || !uid) return off('Saving is off in this view, so checks and reps here won’t be kept.');
      planRef = db.doc('data/users/' + uid + '/plan');
      daysCol = planRef.collection('days');
      const [p, ds] = await Promise.all([planRef.get(), daysCol.limit(1000).get()]);
      const v = p.exists ? { ...(p.data() || {}) } : {},
        days = {};
      for (const s of ds.docs) days[s.id] = s.data();
      v.days = days;
      apply(v);
      clearTimeout(timer);
      S.ready = true;
      S.mode = 'db';
      note(
        p.metadata.fromCache || ds.metadata.fromCache
          ? 'Offline right now — showing your last saved copy.'
          : '',
      );
      buildList();
      render();
      backupUI();
    } catch (err) {
      off('Couldn’t load your saved progress, so changes won’t be saved this visit.');
    }
  }
  boot();
}

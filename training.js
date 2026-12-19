// A routine owns its exercise IDs. Switching routines never reuses another
// routine's check marks. History comparisons use exercise names across routines.
const Training = (() => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const templates = [
    ['No equipment', 'Bodyweight', 'air kneePush bridge birdDog'],
    ['Upper body', 'Dumbbells', 'dbRow floorPress press hammer'],
    ['Lower body', 'Bodyweight', 'air reverse calf bridge'],
    ['Core', 'Bodyweight', 'bug birdDog heelTaps crunch'],
    ['Push', 'Gym', 'machinePress seatPress latRaise pushdown'],
    ['Pull', 'Gym', 'latPull seatedRow face dbCurl'],
    ['Full body', 'Dumbbells', 'dbSquat dbRow floorPress dbRdl'],
    ['Mobility', 'No equipment', 'circles cat spinal legSwing'],
  ].map(([name, equipment, ids]) => ({
    name,
    equipment,
    moves: ids.split(' ').map((id) => Catalog.byId.get(id)),
  }));
  const id = () =>
    'r' + Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => n.toString(36)).join('');
  const active = (book) => book.items.find((r) => r.id === book.active);
  const dayIndex = (date) => (date.getDay() + 6) % 7;
  function exercises(rows) {
    if (!Array.isArray(rows)) return [];
    const seen = new Set();
    return rows
      .filter((e) => e && typeof e.name === 'string' && e.name.trim() && e.id)
      .map((e) => ({
        id: String(e.id).slice(0, 40),
        name: e.name.trim().slice(0, 40),
        art: Moves.has(e.art) ? e.art : '',
        note: String(e.note || '').slice(0, 40),
        reps: Math.min(999, Math.max(1, Math.round(+e.reps) || 1)),
        start: Math.min(999, Math.max(1, Math.round(+e.start) || Math.round(+e.reps) || 1)),
        type: ['power', 'legs', 'push', 'pull', 'shoulders', 'other', 'iso', 'core', 'cardio'].includes(
          e.type,
        )
          ? e.type
          : 'auto',
      }))
      .filter((e) => !seen.has(e.id) && seen.add(e.id) && !Object.hasOwn(Object.prototype, e.id));
  }
  function restore(saved, rows) {
    const items = [];
    const ids = new Set();
    if (Array.isArray(saved?.items)) {
      for (const r of saved.items) {
        if (!r || typeof r.id !== 'string' || !/^[a-zA-Z0-9_-]{1,40}$/.test(r.id) || ids.has(r.id)) continue;
        const ex = exercises(r.id === saved.active ? rows : r.ex);
        const name = String(r.name || '')
          .trim()
          .slice(0, 32);
        if (!name || !ex.length) continue;
        items.push({ id: r.id, name, ex });
        ids.add(r.id);
      }
    }
    if (!items.length) items.push({ id: 'main', name: 'My workout', ex: rows });
    return {
      items,
      active: ids.has(saved?.active) ? saved.active : items[0].id,
      week: days.map((_, i) => (ids.has(saved?.week?.[i]) ? saved.week[i] : '')),
      chosen: String(saved?.chosen || '').slice(0, 10),
    };
  }
  // The top-level ex array keeps backups compatible with the single-workout app.
  function pack(book) {
    const { active, week, chosen } = book;
    return {
      active,
      week,
      chosen,
      items: book.items.map((r) => (r.id === active ? { id: r.id, name: r.name } : r)),
    };
  }
  function make(book, name, fields) {
    const ex = fields.map((e) => ({ ...e, id: id() }));
    const routine = { id: id(), name, ex };
    book.items.push(routine);
    return routine;
  }
  function fromTemplate(t) {
    return t.moves.map((m) => ({ name: m.name, art: '', type: 'auto', note: '', reps: 10, start: 10 }));
  }
  function scheduled(book, date, today, log) {
    if (book.chosen === today || Object.keys(log?.done || {}).length) return;
    const planned = book.week[dayIndex(date)];
    if (planned && planned !== book.active && book.items.some((r) => r.id === planned)) return planned;
  }
  function syncCompletion(day, book) {
    const done = book.items.find((r) => r.id === book.active).ex.every((e) => day.done[e.id] != null);
    day.finished = (day.finished || []).filter((id) => id !== book.active);
    if (done) day.finished.push(book.active);
    day.quick = !!day.quick && !done;
    day.complete = day.quick || day.finished.length > 0;
    return done;
  }
  function cleanSets(rows) {
    if (!Array.isArray(rows) || !rows.length || rows.length > 50) return [];
    const valid = rows.every(
      (e) =>
        Number.isInteger(e?.reps) &&
        e.reps >= 1 &&
        e.reps <= 999 &&
        (e.load == null || (Number.isFinite(e.load) && e.load >= 0 && e.load <= 9999)),
    );
    return valid ? rows.map(({ reps, load }) => ({ reps, load: load ?? null })) : [];
  }
  const total = (sets) => sets.reduce((sum, row) => sum + row.reps, 0);
  function identity(name) {
    const item = Catalog.match(name);
    return (item.correction || String(name))
      .trim()
      .toLowerCase()
      .replace(/[-\s]+/g, ' ');
  }
  function entries(history, through, book) {
    const exercises = new Map(book?.items.flatMap((r) => r.ex.map((e) => [e.id, e.name])));
    const result = [];
    const names = new Map();
    for (const date of Object.keys(history).sort().reverse()) {
      if (date > through) continue;
      const day = history[date];
      for (const [id, reps] of Object.entries(day.done)) {
        const meta = day.labels?.[id] || {};
        const name = String(meta.name || exercises.get(id) || 'Exercise').slice(0, 40);
        if (!names.has(name)) names.set(name, identity(name));
        const sets = cleanSets(meta.sets);
        result.push({
          id,
          date,
          name,
          key: names.get(name),
          unit: meta.unit === 'kg' ? 'kg' : 'lb',
          reps,
          sets,
        });
      }
    }
    return result;
  }
  function best(logs) {
    let weight = null,
      reps = null;
    for (const entry of logs) {
      const unit = entry.unit;
      for (const row of entry.sets.length ? entry.sets : [{ reps: entry.reps, load: null }]) {
        if (!reps || row.reps > reps.value) reps = { value: row.reps, date: entry.date };
        const kg = row.load * (unit === 'lb' ? 0.45359237 : 1);
        if (kg > 0 && (!weight || kg > weight.kg)) weight = { value: row.load, kg, unit, date: entry.date };
      }
    }
    return { weight, reps };
  }
  // A first log sets a baseline. Only compare the same exercise against earlier days.
  function improvements(logs, today, ids) {
    const records = [];
    const byName = new Map();
    for (const log of logs) {
      if (!byName.has(log.key)) byName.set(log.key, []);
      byName.get(log.key).push(log);
    }
    for (const group of byName.values()) {
      const current = group.filter((row) => row.date === today && ids.has(row.id));
      if (!current.length) continue;
      const old = best(group.filter((row) => row.date < today));
      const next = best(current);
      if (old.weight && next.weight?.kg > old.weight.kg) {
        records.push({ name: current[0].name, value: next.weight.value + ' ' + next.weight.unit });
      } else if (old.reps && next.reps.value > old.reps.value) {
        records.push({ name: current[0].name, value: next.reps.value + ' reps' });
      }
    }
    return records;
  }
  return {
    improvements,
    days,
    templates,
    active,
    dayIndex,
    exercises,
    restore,
    pack,
    make,
    fromTemplate,
    scheduled,
    syncCompletion,
    cleanSets,
    total,
    entries,
    identity,
    best,
    id,
  };
})();

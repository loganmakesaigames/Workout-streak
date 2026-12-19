// Local exercise-name index. Punctuation and inflections are ignored for matching,
// but valid aliases and custom names are never silently replaced with a category.
const Catalog = (() => {
  const items = Moves.items,
    byId = new Map(items.map((item) => [item.id, item]));
  const categories = [...new Set(items.map((item) => item.category))];
  const clean = (s) =>
    String(s)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const short = {
    db: 'dumbbell',
    dbs: 'dumbbell',
    bb: 'barbell',
    kb: 'kettlebell',
    bw: 'bodyweight',
    ohp: 'overhead press',
    rdls: 'rdl',
    biceps: 'bicep',
    triceps: 'tricep',
    abs: 'ab',
    flies: 'fly',
    flyes: 'fly',
    pushups: 'push up',
    chinups: 'chin up',
    pullups: 'pull up',
    situps: 'sit up',
    pressups: 'press up',
    stepups: 'step up',
    pulldowns: 'pull down',
    pushdowns: 'push down',
  };
  function singular(w) {
    if (w === 'ups') return 'up';
    if (Object.hasOwn(short, w)) return short[w];
    if (/(ch|sh|x|ss)es$/.test(w)) return w.slice(0, -2);
    return w.length > 3 && !/(ss|us|is|pres)$/.test(w) && w.endsWith('s') ? w.slice(0, -1) : w;
  }
  function form(s) {
    return clean(s)
      .replace(/\b(dumb|bar|kettle) bells?\b/g, '$1bell')
      .replace(/\b(push|pull|chin|step|sit|press|v)ups?\b/g, '$1 up')
      .replace(/\b(pull|push)downs?\b/g, '$1 down')
      .split(' ')
      .map(singular)
      .join(' ');
  }
  const compact = (s) => s.replaceAll(' ', '');
  const exact = new Map(),
    terms = [],
    known = new Set(),
    rows = new Map();
  for (const item of items) {
    const row = [];
    for (const label of [item.name, ...item.aliases]) {
      const text = form(label),
        key = compact(text);
      if (!exact.has(key)) exact.set(key, item);
      if (row.some((t) => t.text === text)) continue;
      const words = text.split(' ');
      const term = { item, text, key, words, label };
      row.push(term);
      terms.push(term);
      words.forEach((w) => known.add(w));
    }
    rows.set(item.id, row);
  }
  // Bounded optimal string alignment distance handles neighboring transpositions
  // (e.g. "sqauts") as one typo, as well as missing, repeated and wrong letters.
  function distance(a, b, limit) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    const n = b.length;
    let prev2,
      prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let best = i;
      for (let j = 1; j <= n; j++) {
        let d = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
          d = Math.min(d, prev2[j - 2] + 1);
        cur.push(d);
        best = Math.min(best, d);
      }
      if (best > limit) return limit + 1;
      prev2 = prev;
      prev = cur;
    }
    return prev[n];
  }
  const cache = new Map();
  function match(input) {
    const name = String(input).trim();
    if (cache.has(name)) return cache.get(name);
    const answer = resolve(name);
    if (cache.size >= 256) cache.clear();
    cache.set(name, answer);
    return answer;
  }
  function resolve(name) {
    const text = form(name),
      key = compact(text),
      words = text.split(' ');
    if (!key) return {};
    if (exact.has(key)) return { item: exact.get(key) };
    const limit = key.length < 4 ? 0 : key.length < 8 ? 1 : key.length < 11 ? 2 : 3;
    let candidate = null,
      score = Infinity,
      ambiguous = false;
    for (const term of terms) {
      if (!limit || Math.abs(term.key.length - key.length) > limit || term.key.length < 4) continue;
      const d = distance(key, term.key, Math.min(limit, score));
      if (d > limit || d > score) continue;
      if (d < score) {
        score = d;
        candidate = term;
        ambiguous = false;
      } else if (candidate.item.id !== term.item.id) ambiguous = true;
    }
    if (candidate && !ambiguous) {
      const target = candidate.words;
      const conservative =
        words.length === target.length &&
        words.every((w, i) => {
          const t = target[i];
          if (w === t) return true;
          if (!t || known.has(w) || Math.min(w.length, t.length) < 3) return false;
          const delta = distance(w, t, 2);
          if (
            t.length <= 4 &&
            words.length === 1 &&
            !(w.length > t.length || (w[0] === t[0] && [...w].sort().join('') === [...t].sort().join('')))
          )
            return false;
          return delta <= 1 || (delta === 2 && t.length >= 7);
        });
      const label = candidate.label.charAt(0).toUpperCase() + candidate.label.slice(1);
      // Numbers, abbreviations inside custom names and uncertain matches are
      // useful for choosing a picture, never an invitation to erase detail.
      const correct =
        conservative &&
        key.length >= 5 &&
        !/[0-9/()@+&]/.test(name) &&
        label.length <= 40 &&
        words.every((w, i) => w === target[i] || w.length >= 4 || words.length > 1);
      return { item: candidate.item, correction: correct ? label : null, suggestion: label };
    }
    // Allow a trailing side, set count, weight or note without rewriting it.
    if (words.length > 1) {
      const trimmed = words
        .filter(
          (w) =>
            !/^([0-9]+[a-z0-9]*|lb|kg|lbs|left|right|each|per|reps?|set|x|second|minute|sec|min)$/.test(w),
        )
        .join(' ');
      if (trimmed && trimmed !== text) {
        const result = match(trimmed);
        if (result.item) return { item: result.item };
      }
    }
    // Match reordered words such as "curls dumbbell".
    const sorted = words.slice().sort().join(' ');
    const reordered = terms.find(
      (t) => t.words.length === words.length && t.words.slice().sort().join(' ') === sorted,
    );
    if (reordered) return { item: reordered.item };
    // Favor the most specific recognizable phrase, even with an added note.
    const wrapped = ' ' + text + ' ';
    let best,
      rank = 0;
    for (const t of terms) {
      if (t.key.length < 3 || !wrapped.includes(' ' + t.text + ' ')) continue;
      const r = t.words.length * 100 + t.key.length;
      if (r > rank) {
        rank = r;
        best = t.item;
      }
    }
    return { item: best };
  }
  function search(query, category = 'All') {
    const eligible = items.filter((i) => category === 'All' || category === i.category);
    const text = form(query);
    if (!text) return eligible;
    const key = compact(text),
      words = text.split(' '),
      hit = match(query).item;
    const result = [];
    for (const item of eligible) {
      let score = item === hit ? 1000 : 0;
      for (const t of rows.get(item.id)) {
        if (t.key === key) score = Math.max(score, 950);
        else if (t.key.startsWith(key)) score = Math.max(score, 850 - t.key.length);
        else if (t.key.includes(key)) score = Math.max(score, 700 - t.key.length);
        else if (words.every((w) => t.words.some((y) => y.startsWith(w))))
          score = Math.max(score, 600 - t.key.length);
        else if (
          words.every((w) =>
            t.words.some((y) => y.startsWith(w) || (w.length >= 4 && distance(w, y, 1) <= 1)),
          )
        )
          score = Math.max(score, 400 - t.key.length);
      }
      if (!score && form(item.label + ' ' + item.category).includes(text)) score = 200;
      if (score) result.push({ item, score });
    }
    return result.sort((a, b) => b.score - a.score).map((x) => x.item);
  }
  return { items, byId, categories, match, search };
})();

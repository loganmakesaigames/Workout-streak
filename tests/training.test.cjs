// Run with node --test tests/training.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInThisContext } = require('node:vm');

const source = ['moves.js', 'catalog.js', 'training.js']
  .map((file) => readFileSync(join(__dirname, '..', file), 'utf8'))
  .join('\n');
const T = runInThisContext('(()=>{' + source + '\nreturn Training;})()');
const start = () => T.restore(null, T.exercises([{ id: 'push', name: 'Push-ups', reps: 8 }]));

test('Legacy workout survives switching, packing and restoring alongside a template', () => {
  const book = start();
  for (const template of T.templates) {
    assert.ok(T.fromTemplate(template).every((e) => e.name));
  }
  const other = T.make(book, 'Upper', T.fromTemplate(T.templates[1]));
  book.active = other.id;
  book.week[0] = other.id;
  const restored = T.restore(JSON.parse(JSON.stringify(T.pack(book))), other.ex);
  assert.deepEqual(restored, book);
  assert.equal(restored.items[0].ex[0].id, 'push');
  assert.equal(T.active(restored).name, 'Upper');
});
test('A weekly assignment never displaces a manual choice or an in-progress log', () => {
  const book = start(),
    today = '2026-12-14',
    monday = new Date(2026, 11, 14);
  const alt = T.make(book, 'Core', T.fromTemplate(T.templates[3]));
  book.week[0] = alt.id;
  assert.equal(T.scheduled(book, monday, today), alt.id);
  assert.equal(T.scheduled(book, monday, today, { done: { push: 1 } }), undefined);
  book.chosen = today;
  assert.equal(T.scheduled(book, monday, today), undefined);
  assert.equal(T.scheduled(book, new Date(2026, 11, 21), '2026-12-21'), alt.id);
});
test('Partial, completed and undone workouts share a single day without losing other completions', () => {
  const book = start();
  const day = { done: {}, quick: true };
  assert.equal(T.syncCompletion(day, book), false);
  assert.equal(day.complete, true);
  day.done.push = 8;
  T.syncCompletion(day, book);
  assert.equal(day.quick, false);
  const other = T.make(book, 'Second', book.items[0].ex);
  book.active = other.id;
  const id = other.ex[0].id;
  assert.notEqual(id, 'push');
  assert.equal(T.syncCompletion(day, book), false);
  assert.equal(day.complete, true);
  day.done[id] = 6;
  T.syncCompletion(day, book);
  assert.deepEqual(day.finished, ['main', other.id]);
  delete day.done[id];
  T.syncCompletion(day, book);
  assert.deepEqual(day.finished, ['main']);
  assert.equal(day.complete, true);
});
test('Set validation rejects malformed data and preserves optional weights', () => {
  assert.deepEqual(T.cleanSets([{ reps: 4, load: -3 }]), []);
  assert.deepEqual(T.cleanSets([{ reps: 1.5 }]), []);
  assert.deepEqual(T.cleanSets([{ reps: 10 }]), [{ reps: 10, load: null }]);
  assert.equal(T.total(T.cleanSets([{ reps: 7, load: 7.5 }, { reps: 8 }])), 15);
});
test('Personal bests use individual sets and comparable weights, excluding check-ins and future dates', () => {
  const day = (unit, load) => ({
    done: { curl: 15 },
    labels: {
      curl: {
        name: 'Dumbbell curls',
        unit,
        sets: [
          { reps: 8, load },
          { reps: 7, load },
        ],
      },
    },
  });
  const history = {
    '2026-12-01': day('lb', 25),
    '2026-12-05': { quick: true, done: {} },
    '2026-12-08': day('kg', 12),
    '2026-12-15': day('kg', 14),
  };
  const logs = T.entries(history, '2026-12-08');
  assert.equal(logs.length, 2);
  assert.equal(T.best(logs).weight.value, 12);
  assert.equal(T.best(logs).reps.value, 8);
  const ids = new Set(['curl']);
  assert.deepEqual(T.improvements(logs, '2026-12-01', ids), []);
  assert.deepEqual(T.improvements(logs, '2026-12-08', ids), [{ name: 'Dumbbell curls', value: '12 kg' }]);
});

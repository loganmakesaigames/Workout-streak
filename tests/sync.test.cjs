// Run with node --test tests/sync.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInThisContext } = require('node:vm');

globalThis.window = globalThis;
const S = runInThisContext('(()=>{' + readFileSync(join(__dirname, '..', 'sync.js'), 'utf8') + '\nreturn Sync;})()');
const day = (u, extra) => ({ done: {}, complete: true, u, ...extra });

test('Codes survive spaces, dashes and lower case, and reject typos', () => {
  for (let i = 0; i < 50; i++) {
    const code = S.newCode();
    assert.match(code, /^[A-HJKMNP-TV-Z2-9]{12}$/);
    assert.equal(S.clean(' ' + S.show(code).toLowerCase().replace(/-/g, ' ') + ' '), code);
  }
  assert.equal(S.show('ABCDEFGHJKMNPQRS'), 'ABCD-EFGH-JKMN-PQRS');
  assert.equal(S.clean('abcd-efgh-jkmn-pqrs'), 'ABCDEFGHJKMNPQRS');
  for (const bad of ['', 'ABCD', 'ABCDEFGHJKMNPQR0', 'ABCDEFGHJKMNPQRSA']) assert.equal(S.clean(bad), '');
});

test('Each day keeps its latest version and nothing is lost', () => {
  const phone = { pu: 5, ex: ['phone'], goals: [1], days: { a: day(3), b: day(9), c: day(0) } };
  const laptop = { pu: 2, ex: ['laptop'], goals: [2], days: { a: day(4, { quick: true }), b: day(1), d: day(2) } };
  const r = S.combine(phone, laptop);
  assert.deepEqual(Object.keys(r.data.days).sort(), ['a', 'b', 'c', 'd']);
  assert.equal(r.data.days.a.quick, true);
  assert.equal(r.data.days.b.u, 9);
  assert.deepEqual(r.data.ex, ['phone']);
  assert.ok(r.pull && r.push);
  const other = S.combine(laptop, phone);
  assert.deepEqual(other.data, r.data);
  const again = S.combine(r.data, other.data);
  assert.ok(!again.pull && !again.push);
});

test('An undone check-in replaces the earlier one, and a new device takes everything', () => {
  const undone = S.combine({ days: { a: day(8, { complete: false }) } }, { days: { a: day(5) } });
  assert.equal(undone.data.days.a.complete, false);
  assert.ok(undone.push && !undone.pull);
  const fresh = S.combine({ pu: 0, ex: ['default'], days: {} }, { pu: 7, ex: ['mine'], goals: [4], days: { a: day(0) } });
  assert.deepEqual(fresh.data.ex, ['mine']);
  assert.ok(fresh.pull && !fresh.push);
  const first = S.combine({ pu: 0, days: { a: day(0) } }, {});
  assert.ok(first.push && !first.pull);
});

test('A code always gives the same key and record name, and neither reveals the code', async () => {
  const a = await S.derive('ABCDEFGHJKMNPQRS'), b = await S.derive('ABCDEFGHJKMNPQRS'), c = await S.derive('ABCDEFGHJKMNPQRT');
  assert.deepEqual(a, b);
  assert.match(a.id, /^[a-f0-9]{64}$/);
  assert.notEqual(a.id, c.id);
  assert.equal(Buffer.from(a.key, 'base64').length, 32);
  assert.ok(!a.id.includes(Buffer.from(a.key, 'base64').toString('hex')));
});

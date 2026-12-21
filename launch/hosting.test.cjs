const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const verify = require('../backend/check-hosting.cjs');

test('Only a cloud website matching the deployment target can publish', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'streak-hosting-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const project = 'demo-streak';
  const config = {
    mode: 'google',
    firebase: { projectId: project, authDomain: 'example.test', apiKey: 'test', appId: 'app' },
    native: false,
    emulator: false,
  };
  const set = (data) =>
    writeFileSync(join(folder, 'config.js'), 'window.STREAK_CONFIG=' + JSON.stringify(data) + ';\n');
  writeFileSync(join(folder, 'index.html'), '<script src="services.js"></script>');
  writeFileSync(join(folder, 'services.js'), '// fixture');
  set(config);
  verify(project, folder);
  assert.throws(() => verify('another-project', folder), /does not match/);
  for (const change of [{ mode: 'preview' }, { emulator: true }, { native: true }]) {
    set({ ...config, ...change });
    assert.throws(() => verify(project, folder), /cloud web build/);
  }
  set(config);
  writeFileSync(join(folder, 'services.js'), '');
  assert.throws(() => verify(project, folder), /Incomplete/);
});

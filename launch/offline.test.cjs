const { chromium } = require('playwright-core');
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

test('Offline files survive a reload without caching login callbacks or query strings', async () => {
  const worker = readFileSync(join(__dirname, '..', 'sw.js'));
  const server = http.createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.url.endsWith('/sw.js')) {
      res.setHeader('Content-Type', 'application/javascript');
      return res.end(worker);
    }
    res.setHeader('Content-Type', 'text/plain');
    res.end(req.url);
  });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    for (const prefix of ['/', '/Workout-streak/']) {
      const p = await browser.newPage();
      const base = 'http://127.0.0.1:' + server.address().port + prefix;
      await p.goto(base);
      await p.evaluate(async () => {
        await navigator.serviceWorker.register('./sw.js');
        await navigator.serviceWorker.ready;
      });
      await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 5000 });
      const paths = ['__/auth/handler?code=fixture', '__/auth/iframe', '?state=fixture', 'config.js?x=1'];
      const request = (urls) => Promise.all(urls.map((url) => fetch(url).then((r) => r.text()).catch(() => 'offline')));
      assert.deepEqual(await p.evaluate(request, paths), paths.map((path) => prefix + path));
      await p.context().setOffline(true);
      await p.reload({ waitUntil: 'domcontentloaded', timeout: 5000 });
      assert.equal(await p.textContent('body'), prefix);
      assert.deepEqual(await p.evaluate(request, ['config.js', ...paths]), [
        prefix + 'config.js', ...paths.map(() => 'offline'),
      ]);
      const urls = await p.evaluate(async () => {
        const stored = await Promise.all((await caches.keys()).map(async (key) => (await caches.open(key)).keys()));
        return stored.flat().map((req) => req.url);
      });
      assert.ok(urls.includes(base + 'config.js'));
      assert.ok(urls.every((url) => !url.includes('?') && !url.includes('/__/auth/')));
      await p.context().close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});

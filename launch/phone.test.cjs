const test = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
test('Two phones sync on Google emulator login and keep other accounts isolated', async () => {
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9198');
  const folder = path.resolve(__dirname, '../backend/www');
  assert.match(fs.readFileSync(path.join(folder, 'config.js'), 'utf8'), /"emulator":true/);
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const file = path.join(folder, url.pathname === '/' ? 'index.html' : url.pathname);
    if (!file.startsWith(folder + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      'Content-Type',
      {
        js: 'application/javascript',
        html: 'text/html',
        woff2: 'font/woff2',
        css: 'text/css',
        png: 'image/png',
        webmanifest: 'application/manifest+json',
      }[file.split('.').pop()] || 'text/plain',
    );
    fs.createReadStream(file).pipe(res);
  });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const errors = [];
  async function sign(email) {
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    p.setDefaultTimeout(9000);
    p.on('pageerror', (err) => errors.push(err.message));
    await p.goto('http://127.0.0.1:' + server.address().port + '/');
    const popup = p.waitForEvent('popup');
    await p.click('#gbtn');
    const chooser = await popup;
    await chooser.waitForLoadState();
    const existing = chooser.getByText(email, { exact: true });
    if (await existing.count()) await existing.first().click();
    else {
      await chooser.getByText('Add new account').first().click({ timeout: 4000 });
      await chooser.click('#autogen-button');
      await chooser.fill('#email-input', email);
      await chooser.click('#sign-in');
    }
    await p.waitForSelector('#checkin');
    return p;
  }
  try {
    const a = await sign('streak-phone@example.test'),
      b = await sign('streak-phone@example.test');
    await a.click('#checkin');
    await b.waitForSelector('#undo-log');
    assert.equal(await b.textContent('#num'), '1');
    await b.reload();
    await b.waitForSelector('#undo-log');
    const c = await sign('streak-other@example.test');
    assert.equal(await c.textContent('#num'), '0');
    await b.click('#undo-log');
    await a.waitForSelector('#undo-log', { state: 'hidden' });
    assert.equal(await a.textContent('#num'), '0');
    await c.click('#membership');
    assert.equal(await c.locator('#plan-action').isVisible(), false);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
});

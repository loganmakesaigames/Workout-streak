'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const { buildSync } = require('esbuild');
const root = path.resolve(__dirname, '..');
const mode = process.argv[2] || 'preview';
if (!['preview', 'cloud', 'release', 'emulator'].includes(mode)) throw Error('Unknown target');
const cloud = ['cloud', 'release'].includes(mode),
  release = mode === 'release';
const settings = cloud ? JSON.parse(fs.readFileSync(path.join(__dirname, 'project.local.json'), 'utf8')) : {};
const iosId = settings.googleIOSClientId;
const validIOS = /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(iosId);
if (
  cloud &&
  (!settings.firebase?.projectId ||
    !settings.firebase?.authDomain ||
    !settings.firebase?.apiKey ||
    !settings.firebase.appId)
)
  throw Error('Missing Firebase web configuration');
if (
  release &&
  (!validIOS ||
    !settings.apple ||
    !settings.store ||
    !settings.deletion ||
    !settings.supportEmail ||
    !settings.publisher ||
    !settings.approvedPolicies)
)
  throw Error('Finish iOS, account deletion, publisher, billing and policy setup first.');
const publicFields = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
const firebase = cloud
  ? Object.fromEntries(publicFields.map((field) => [field, settings.firebase[field]]))
  : mode === 'emulator'
    ? {
        apiKey: 'demo-key',
        projectId: 'demo-streak',
        authDomain: 'demo-streak.firebaseapp.com',
        appId: 'demo-app',
      }
    : null;
const config = firebase
  ? {
      mode: 'google',
      firebase,
      emulator: mode === 'emulator',
      apple: !!settings.apple,
      store: !!settings.store,
      webSales: !!settings.webSales,
      deletion: !!settings.deletion,
    }
  : { mode: 'preview', firebase: null };
if (iosId && !validIOS) throw Error('Invalid Google iOS client ID');
const override = path.join(__dirname, 'ios/App/App/Google.local.xcconfig');
fs.writeFileSync(
  override,
  validIOS
    ? 'STREAK_GOOGLE_CLIENT = ' +
        iosId +
        '\nSTREAK_GOOGLE_SCHEME = ' +
        iosId.split('.').reverse().join('.') +
        '\n'
    : '// No Google iOS client configured\n',
);
const files = [
  'index.html',
  'styles.css',
  'accounts.js',
  'app.js',
  'sync.js',
  'moves.js',
  'flame.js',
  'catalog.js',
  'training.js',
  'manifest.webmanifest',
  'Lucide-LICENSE.txt',
  'fonts',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'sw.js',
  'support.html',
];
for (const native of [false, true]) {
  const dir = path.join(root, native ? 'launch' : 'backend', 'www');
  fs.mkdirSync(dir, { recursive: true });
  const write = (file, s) => fs.writeFileSync(path.join(dir, file), s);
  for (const f of files) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  write('config.js', 'window.STREAK_CONFIG=' + JSON.stringify({ ...config, native }) + ';\n');
  // Only the unbundled browser version uses the remote SDK loader.
  const accountSource = fs.readFileSync(path.join(root, 'accounts.js'), 'utf8');
  const bundled = accountSource.replace(
    /const base = 'https:\/\/www\.gstatic\.com\/firebasejs\/[\s\S]*?const native\s*=\s*window.StreakNative;/,
    'const [App,Auth,F,Functions]=window.StreakSDK;\n    const native=window.StreakNative;',
  );
  if (bundled === accountSource) throw Error('Unexpected account loader');
  write('accounts.js', bundled);
  const marker = path.join(dir, 'release-ready.json');
  if (native && release) write('release-ready.json', '{}');
  else if (fs.existsSync(marker)) fs.unlinkSync(marker);
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  // Test builds can be shared by URL but should stay out of search results.
  const page = (source) =>
    cloud && !release
      ? source.replace('<head>', '<head>\n    <meta name="robots" content="noindex, nofollow" />')
      : source;
  if (cloud && !config.deletion) {
    html = html.replace(
      'Keep your streak across devices. A free account is created the first time you sign in.',
      'This test creates a real account and saves your workouts in the cloud. Use sample data. Account deletion in the app is still in development.',
    );
  }
  write(
    'index.html',
    page(html).replace(
      '<script src="accounts.js">',
      '<script src="services.js"></script>\n<script src="accounts.js">',
    ),
  );
  const hasContact = settings.supportEmail && settings.publisher;
  if (cloud || hasContact) {
    let help = fs.readFileSync(path.join(root, 'support.html'), 'utf8');
    if (cloud && !config.deletion) {
      help = help.replace(
        /(<h2>Delete your account<\/h2>\s*)<p>[\s\S]*?<\/p>/,
        '$1<p>For this cloud test, ask the person who invited you to delete your account and test records. Sign-out only ends the session on this device. Keep your account details out of public reports.</p>',
      );
    }
    if (hasContact) {
      if (
        !/^[a-z0-9+._-]+@[a-z0-9.-]+\.[a-z]+$/i.test(settings.supportEmail) ||
        /[<>&]/.test(settings.publisher)
      )
        throw Error('Check support address and publisher name');
      help = help.replace(
        /<!--contact-start-->[\s\S]*?<!--contact-end-->/,
        () =>
          '<p>' +
          settings.publisher +
          ' · <a href="mailto:' +
          settings.supportEmail +
          '">' +
          settings.supportEmail +
          '</a></p>',
      );
    }
    write('support.html', page(help));
  }
  buildSync({
    entryPoints: [path.join(__dirname, 'services.js')],
    outfile: path.join(dir, 'services.js'),
    bundle: true,
    format: 'iife',
    minify: true,
    target: 'safari15',
    define: { NATIVE_BUILD: String(native) },
  });
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  write('sw.js', sw.replace("'./config.js',", "'./config.js', './services.js',"));
  console.log(mode, '→', dir);
}

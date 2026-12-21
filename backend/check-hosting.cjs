'use strict';
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// The phone emulator and iOS sync also produce a website. Only publish a cloud
// build configured for the exact Firebase project selected by the deploy command.
function verifyHosting(project, dir) {
  const read = (name) => readFileSync(join(dir, name), 'utf8');
  const assignment = /^window\.STREAK_CONFIG=(.+);\s*$/.exec(read('config.js'));
  const cfg = assignment && JSON.parse(assignment[1]);
  if (!cfg || cfg.mode !== 'google' || cfg.emulator !== false || cfg.native !== false)
    throw Error('Hosting requires the cloud web build. Run npm run build:cloud in launch.');
  if (!project || project !== cfg.firebase?.projectId)
    throw Error('Selected Firebase project does not match the web build.');
  if (
    !cfg.firebase.apiKey ||
    !cfg.firebase.appId ||
    !cfg.firebase.authDomain ||
    !read('index.html').includes('src="services.js"') ||
    !read('services.js').length
  )
    throw Error('Incomplete cloud build. Rebuild before deploying.');
}

module.exports = verifyHosting;
if (require.main === module) {
  verifyHosting(process.env.GCLOUD_PROJECT, process.env.RESOURCE_DIR || join(__dirname, 'www'));
  console.log('Streak cloud web build matches the selected Firebase project.');
}

// Build: compile SCSS, sync shared engine to the website, package the extension zip.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const run = (c) => execSync(c, { cwd: root, stdio: 'inherit' });

run('npx sass --no-source-map --style=compressed extension/scss/ui.scss extension/css/ui.css');
run('npx sass --no-source-map --style=compressed web/scss/site.scss web/css/site.css');
fs.copyFileSync(path.join(root, 'extension/src/engine.js'), path.join(root, 'web/js/engine.js'));

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'extension/manifest.json'), 'utf8'));
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const zip = `dist/hotphrase-${manifest.version}.zip`;
if (fs.existsSync(path.join(root, zip))) fs.unlinkSync(path.join(root, zip));
// Only ship runtime files (no scss sources).
run(`cd extension && zip -qr ../${zip} manifest.json _locales icons css src popup.html options.html`);
console.log('built', zip);

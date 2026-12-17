const fs = require('fs');
const path = require('path');

const outDir = 'www';
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const filesToCopy = [
  'index.html',
  'main.js',
  'manifest.json',
  'icon.png',
  'service-worker.js',
  'links.json',
  'firebase-config.js',
  'cloud.js'
];

for (const file of filesToCopy) {
  if (fs.existsSync(file)) {
    fs.copyFileSync(file, path.join(outDir, file));
  }
}

console.log('www build complete');

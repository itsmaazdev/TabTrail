import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const publicDir = path.join(root, 'public');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  throw new Error('dist/index.html not found — run vite build first');
}

let html = fs.readFileSync(indexPath, 'utf8');

const cssMatch = html.match(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/i);
const jsMatch = html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"[^>]*><\/script>/i);

if (!cssMatch || !jsMatch) {
  throw new Error('Could not locate built CSS or JS bundle in dist/index.html');
}

const cssRel = cssMatch[1].replace(/^\//, '');
const jsRel = jsMatch[1].replace(/^\//, '');

const cssContent = fs.readFileSync(path.join(distDir, cssRel), 'utf8');
const jsContent = fs
  .readFileSync(path.join(distDir, jsRel), 'utf8')
  .replace(/<\/script/gi, '<\\/script');

const svgPath = path.join(publicDir, 'favicon.svg');
const svgDataUri = fs.existsSync(svgPath)
  ? `data:image/svg+xml,${encodeURIComponent(fs.readFileSync(svgPath, 'utf8').trim())}`
  : '';

// Remove external icon/manifest/asset links that won't resolve on file://
html = html
  .replace(/<link[^>]+href="\/favicon[^"]*"[^>]*>\s*/gi, '')
  .replace(/<link[^>]+href="\/apple-touch-icon\.png"[^>]*>\s*/gi, '')
  .replace(/<link[^>]+href="\/manifest\.webmanifest"[^>]*>\s*/gi, '')
  .replace(cssMatch[0], () => `<style>${cssContent}</style>`)
  .replace(jsMatch[0], () => '');

if (svgDataUri) {
  html = html.replace(
    '</head>',
    () => `  <link rel="icon" type="image/svg+xml" href="${svgDataUri}" />\n  </head>`,
  );
}

// Use replacer callback so `$&`, `$'`, or "$`" in minified JS never triggers String.replace substitution
html = html.replace(
  '</body>',
  () => `  <script type="module">${jsContent}</script>\n  </body>`,
);

fs.writeFileSync(path.join(distDir, 'TabTrail-offline.html'), html, 'utf8');
fs.writeFileSync(path.join(publicDir, 'TabTrail-offline.html'), html, 'utf8');
console.log(
  `Built standalone offline bundle (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB)`,
);

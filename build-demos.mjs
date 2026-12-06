// Build demo-*.html from thu.html without touching thu.html.
// Usage: node build-demos.mjs [--base https://raw.githack.com/lvtung-dev/thiep-0101/thiep-loi-chuc/]
// Default: relative asset paths (local serve). With --base: every relative
// src/href (img/, *.js, *.m4a, variants/...) is rewritten to BASE + path,
// so the file opens standalone on another machine (Mac comparison folder).
import { readFileSync, writeFileSync } from 'node:fs';

const VARIANTS = [
  ['loi-chuc', 'A'], ['loi-chuc', 'B'],
  ['phong-bi', 'A'], ['phong-bi', 'B'],
  ['duong-di', 'A'], ['duong-di', 'B'],
];

const args = process.argv.slice(2);
const baseIdx = args.indexOf('--base');
const BASE = baseIdx >= 0 ? args[baseIdx + 1] : '';
if (BASE && !BASE.endsWith('/')) throw new Error('--base must end with /');

let html = readFileSync('thu.html', 'utf8');

function build(phan, ab) {
  const dir = `variants/${phan}-${ab}`;
  let out = html;
  out = out.replace('</head>',
    `  <link rel="stylesheet" href="${dir}/variant.css">\n</head>`);
  // G7-load: chi phong-bi dung thu vien QR (56KB); loi-chuc/duong-di
  // khong goi qrcode() nen khong nap — bot 1 request + parse truoc DCL.
  const qrTag = phan === 'phong-bi'
    ? `  <script src="variants/shared/qrcode.js"></script>\n` : '';
  out = out.replace('</body>',
    qrTag + `  <script src="${dir}/variant.js"></script>\n</body>`);
  if (BASE) {
    const suffix = ab === 'A' || ab === 'B' ? '-githack' : '';
    out = out.replace(/(src|href)="((?!https?:|data:|#|\/\/)[^"]+)"/g,
      (m, attr, p) => `${attr}="${BASE}${p}"`);
    return { out, name: `demo-${phan}-${ab}${suffix}.html` };
  }
  return { out, name: `demo-${phan}-${ab}.html` };
}

for (const [phan, ab] of VARIANTS) {
  const { out, name } = build(phan, ab);
  if (!out.includes(`variants/${phan}-${ab}/variant.css`) ||
      !out.includes(`variants/${phan}-${ab}/variant.js`)) {
    throw new Error('inject failed for ' + name);
  }
  writeFileSync(name, out);
  console.log('wrote', name, out.length, 'bytes');
}

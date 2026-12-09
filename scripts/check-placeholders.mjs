// check-placeholders.mjs — FAIL nếu còn chuỗi giả hiển thị được trong thu.html.
//
// Chạy: node scripts/check-placeholders.mjs [thu.html]
//   Mặc định kiểm ../thu.html (gốc repo). Chỉ kiểm TĨNH (nguồn + cấu hình);
//   kiểm RENDER (chữ hiện trên trang, href/src) nằm trong scripts/gate.mjs.
//
// Chuỗi giả cấm xuất hiện trong nguồn: PLACEHOLDER-QR, 0900 000 000,
// 0900000000, 0000000000, "Giữ Chỗ". Tọa độ 0,0 chỉ kiểm trong giá trị
// cấu hình (chuỗi "0,0" còn xuất hiện hợp lệ ở chỗ khác, vd rgba(0,0,0,.6)).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = process.argv[2] ? path.resolve(process.argv[2]) : path.join(REPO, 'thu.html');

const BANNED_SOURCE = ['PLACEHOLDER-QR', '0900 000 000', '0900000000', '0000000000', 'Giữ Chỗ'];
const KEYS = ['bank', 'holder', 'account', 'qr', 'gate', 'car', 'bike', 'phone', 'coords'];

function failList(html) {
  const bad = [];
  for (const s of BANNED_SOURCE) {
    if (html.includes(s)) bad.push(`nguồn còn chuỗi giả ${JSON.stringify(s)}`);
  }
  const m = html.match(/var WEDDING_INFO = \{([\s\S]*?)\};/);
  if (!m) { bad.push('không tìm thấy var WEDDING_INFO'); return bad; }
  const body = m[1];
  const vals = {};
  for (const k of KEYS) {
    const km = body.match(new RegExp(`\\b${k}\\s*:\\s*(null|'([^']*)')`));
    if (!km) { bad.push(`WEDDING_INFO thiếu khóa ${k}`); continue; }
    vals[k] = km[2] === undefined ? null : km[2];
  }
  if (vals.coords && /^(0+(\.0+)?\s*,\s*0+(\.0+)?)$/.test(vals.coords.trim())) {
    bad.push(`coords là tọa độ giả ${JSON.stringify(vals.coords)}`);
  }
  for (const k of ['account', 'phone']) {
    if (vals[k] && /^0+$/.test(vals[k].replace(/[^0-9]/g, ''))) {
      bad.push(`${k} toàn số 0: ${JSON.stringify(vals[k])}`);
    }
  }
  for (const k of ['bank', 'holder']) {
    if (vals[k] && vals[k].includes('Giữ Chỗ')) bad.push(`${k} còn "Giữ Chỗ"`);
  }
  if (vals.qr && vals.qr.includes('PLACEHOLDER')) bad.push('qr còn PLACEHOLDER');
  if (vals.qr && !/^(data:image\/|https?:\/\/)/i.test(vals.qr)
    && !/^[^?#\s]+\.(png|jpg|jpeg|svg|webp)(\?.*)?$/i.test(vals.qr)) {
    bad.push(`qr không phải ảnh (phải là đường dẫn ảnh, data:image/ hoặc http(s)): ${JSON.stringify(vals.qr)}`);
  }
  return bad;
}

const html = fs.readFileSync(FILE, 'utf8');
const bad = failList(html);
if (bad.length) {
  for (const b of bad) console.log(`FAIL ${b}`);
  console.log(`CHECK-PLACEHOLDERS FAIL (${bad.length}) — ${FILE}`);
  process.exit(1);
}
console.log(`CHECK-PLACEHOLDERS PASS — ${FILE}`);

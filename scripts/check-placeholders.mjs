// Pre-push guard (G5, rubric-v2): phong bì mừng cưới chỉ được đẩy khi đã
// có QR thật, hoặc — khi còn giữ chỗ — variant.js phải có cơ chế ẩn
// phong bì lúc chạy. Script này kiểm tra NGỮ NGHĨA guard, không kiểm tra
// sự hiện diện chuỗi: nó đọc khối if early-return và bắt buộc trong khối
// đó phải có đủ (1) return sớm, (2) cờ hiddenForPlaceholder: true,
// (3) xuất cờ ra window.__pb*, và khối đó phải đứng TRƯỚC khi tạo DOM
// phong bì. Gỡ cả khối guard, gỡ return, lật cờ, hay dời guard xuống
// sau khi tạo DOM đều FAIL (exit 1).
// Usage: node scripts/check-placeholders.mjs
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const VARIANTS = [
  { file: 'variants/phong-bi-A/variant.js', global: '__pbA', section: 'pb-a' },
  { file: 'variants/phong-bi-B/variant.js', global: '__pbB', section: 'pb-b' },
];

function guardBlock(src, ifIdx) {
  const open = src.indexOf('{', ifIdx);
  if (open === -1) { return null; }
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') { depth++; }
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) { return src.slice(open, i + 1); }
    }
  }
  return null;
}

let fail = false;
for (const v of VARIANTS) {
  const src = readFileSync(v.file, 'utf8');
  const errors = [];
  const m = src.match(/qrPayload:\s*'([^']*)'/);
  const payload = m ? m[1] : null;
  if (payload === null) {
    errors.push('không tìm thấy qrPayload trong PLACEHOLDERS.');
  } else if (payload.indexOf('PLACEHOLDER') !== 0) {
    console.log(`${v.file}: qrPayload=${payload} (QR thật) — không cần guard, PASS.`);
    continue;
  }
  const decl = src.match(/(\w+)\s*=\s*PLACEHOLDERS\.qrPayload\.indexOf\(['"]PLACEHOLDER['"]\)\s*!==?\s*0/);
  if (!decl) {
    errors.push('không có biến cờ đọc PLACEHOLDERS.qrPayload.indexOf(\'PLACEHOLDER\').');
  } else {
    const flagName = decl[1];
    const guardIf = src.match(new RegExp('if\\s*\\(\\s*!' + flagName + '\\s*\\)'));
    if (!guardIf) {
      errors.push(`không có khối if (!${flagName}) early-return.`);
    } else {
      const block = guardBlock(src, guardIf.index);
      if (block === null) {
        errors.push(`không đọc được khối if (!${flagName}) (ngoặc nhọn lệch).`);
      } else {
        if (!/\breturn\s*;/.test(block)) {
          errors.push(`khối if (!${flagName}) thiếu return sớm.`);
        }
        if (!/hiddenForPlaceholder\s*:\s*true/.test(block)) {
          errors.push(`khối if (!${flagName}) không đặt hiddenForPlaceholder: true.`);
        }
        if (!new RegExp('window\\.' + v.global + '\\s*=').test(block)) {
          errors.push(`khối if (!${flagName}) không xuất cờ ra window.${v.global}.`);
        }
      }
      const sectionIdx = src.indexOf("el('section'");
      if (sectionIdx !== -1 && guardIf.index > sectionIdx) {
        errors.push(`khối if (!${flagName}) đứng SAU khi tạo DOM phong bì — guard tới muộn, phong bì đã render.`);
      }
      const insertIdx = src.indexOf('insertBefore(sec');
      if (insertIdx !== -1 && guardIf.index > insertIdx) {
        errors.push(`khối if (!${flagName}) đứng SAU insertBefore(sec) — phong bì đã gắn vào trang.`);
      }
    }
  }
  if (errors.length) {
    fail = true;
    console.error(`BLOCKED: ${v.file} (qrPayload=${payload}):`);
    for (const e of errors) { console.error('  - ' + e); }
  } else {
    console.log(`${v.file}: qrPayload=${payload} placeholder=true guard=OK (early-return + flag + export, trước khi tạo DOM).`);
  }
}

try {
  const out = execSync('grep -rn "PLACEHOLDER" variants/ --include="*.js" --include="*.css" || true', {
    encoding: 'utf8',
  });
  const lines = out.trim() ? out.trim().split('\n') : [];
  console.log(`grep PLACEHOLDER: ${lines.length} dòng trong variants/`);
  for (const line of lines) { console.log('  ' + line); }
} catch (e) {
  console.log('grep PLACEHOLDER: không chạy được grep, bỏ qua đối chiếu.');
}

if (fail) {
  console.error('check-placeholders: FAIL — phong bì còn hiện với QR giữ chỗ. Không đẩy.');
  process.exit(1);
}
console.log('check-placeholders: OK — phong bì ẩn khi còn giữ chỗ (hoặc đã có QR thật).');

// Pre-push guard (G5, rubric-v2): phong bì mừng cưới chỉ được đẩy khi đã
// có QR thật, hoặc — khi còn giữ chỗ — variant.js phải có cơ chế ẩn
// phong bì lúc chạy (không render .pb-a/.pb-b khi qrPayload bắt đầu bằng
// "PLACEHOLDER"). Script này là chốt chặn tĩnh: nó FAIL (exit 1) chỉ khi
// còn QR giữ chỗ MÀ KHÔNG có cơ chế ẩn — tức phong bì còn hiện với QR giả.
// Khi đã có QR thật, hoặc khi cơ chế ẩn còn nguyên, script PASS (exit 0).
// Kiểm tra chạy (DOM thật) thuộc về vòng đo: .pb-a-env/.pb-b-env phải
// absent khi qrPayload là giữ chỗ.
// Usage: node scripts/check-placeholders.mjs
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const VARIANTS = [
  { file: 'variants/phong-bi-A/variant.js', flag: 'hiddenForPlaceholder' },
  { file: 'variants/phong-bi-B/variant.js', flag: 'hiddenForPlaceholder' },
];

let fail = false;
for (const v of VARIANTS) {
  const src = readFileSync(v.file, 'utf8');
  const m = src.match(/qrPayload:\s*'([^']*)'/);
  const payload = m ? m[1] : null;
  const isPlaceholder = payload !== null && payload.indexOf('PLACEHOLDER') === 0;
  // Cơ chế ẩn: code phải kiểm tra tiền tố PLACEHOLDER và return sớm trước
  // khi tạo DOM phong bì (đánh dấu bằng flag hiddenForPlaceholder).
  const hasGuard =
    src.includes("indexOf('PLACEHOLDER')") && src.includes(v.flag);
  console.log(`${v.file}: qrPayload=${payload} placeholder=${isPlaceholder} hideGuard=${hasGuard}`);
  if (payload === null) {
    console.error(`BLOCKED: ${v.file} không tìm thấy qrPayload.`);
    fail = true;
  } else if (isPlaceholder && !hasGuard) {
    console.error(
      `BLOCKED: ${v.file} còn QR giữ chỗ mà không có cơ chế ẩn phong bì (G5) — phong bì sẽ hiện với QR giả.`
    );
    fail = true;
  }
}

// Đối chiếu bằng grep toàn thư mục variants/ (bằng chứng PLACEHOLDER còn ở đâu).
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

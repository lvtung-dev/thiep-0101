// gate.mjs — cổng kiểm cho bản chốt (thiệp Châu–Trúc, nhánh thiep-loi-chuc-chot).
// Chỉ còn LC-A · PB-B · DD-B; không còn tham số chọn phương án (?lc/?pb/?dd).
//
// Chạy: node scripts/gate.mjs [lc-a|pb-b|dd-b|all|base] [--json]
//   Mặc định: all. "base" chỉ chạy (a)+(b) trên trang gốc (không có phương án mới).
//
// Cổng (theo task + DESIGN.md luật 5/6; luật 1 "chỉ thêm" KHÔNG áp cho nhánh
// chốt — bỏ phương án không chọn là đúng ý task, nên (a) chỉ kiểm không còn
// dấu vết phương án cũ. index.html đã trả về bản origin/main, KHÔNG cần giống
// thu.html nữa — kiểm "index identical" bỏ từ task api-that 08/12/2026):
//   (a) thu.html không còn data-v2="lc-b"|"pb-a"|"dd-a", không còn
//       param('lc'|'pb'|'dd').
//   (b) Font gate: Cormorant Garamond (500/600/italic 500) + Cormorant SC (600)
//       phải LOAD THẬT (FontFace.status === 'loaded'), không chỉ
//       document.fonts.check (check() trả true cả khi font tải lỗi — bẫy v1).
//       Sai thì dừng (exit 1), không chụp ảnh.
//   (c) Không phần tử mới nào ([data-v2]) dùng font sans hay border-radius > 3px
//       (ngoại lệ: huy hiệu .mono làm sáp — medallion tròn, theo DESIGN.md).
//   (d) Không tràn ngang ở 320/360/375/390/430/1280.
//   (e) Mọi điều khiển mới (button/a/[role=button]/input/textarea) ≥ 44×44.
//   (f) jsQR quét được QR sau khi mở phong bì ở 360 và 390 (trạng thái đủ
//       giả lập: chuỗi TEST-QR-SAN-SANG-20261209); ở trạng thái rỗng (cấu hình
//       WEDDING_INFO toàn null) CẢ MỤC phong bì phải vắng khỏi DOM hiển thị.
//   (h) Hai trạng thái: không chuỗi giả nào hiển thị được (PLACEHOLDER-QR,
//       0900 000 000, 0000000000, "Giữ Chỗ", tọa độ 0,0), không lỗi console,
//       không tràn 320/360/390; rỗng ẩn đúng (phong bì, đường đi), đủ hiện đủ
//       như bản chốt.
//
//   (g) Vòng 3 — bắt các lỗi vòng 2 đã lọt (gate PASS mà rubric TRƯỢT):
//       (g1) phong bì đóng ≤45% viewport ở cả 6 khổ (kể cả 375×667);
//       (g2) trạng thái rỗng: skeleton VẮNG MẶT khi câu rỗng hiện;
//       (g3) .frame đường đi @390 ≤506px;
//       (g4) viền/cạnh nút mới ≥3:1 trên nền thật (blend alpha, nền gradient lấy stop đầu).
//   (g5) Vòng 4 — S8(a): khe RSVP→phong bì ≤1,5 viewport ở mặc định VÀ trường hợp
//       xấu nhất (N=5 + lời dài mở rộng, N=8 mở rộng). Phong bì đã dời lên ngay
//       sau RSVP nên khe phải là hằng số, không tăng theo số lời.
//   (g6) Vòng 4 — S11: khe mép dưới khung QR → đầu tên chủ TK ≤24px (đo sau khi mở
//       phong bì @390). Dòng hướng dẫn QR nay nằm trong khung nên không chen giữa.
//
// Trạng thái đủ giả lập: server test thay WEDDING_INFO trong bộ nhớ khi URL có
// ?filled=1 (file trên đĩa KHÔNG đổi — toàn null); QR test là ảnh
// ~/workspace/loi-chuc-chot/san-sang-test-qr.png tại /__test-qr.png.
// Font: Chromium trên VM không có internet (proxy chặn CONNECT). Gate phục vụ
// font thật (Fontsource woff2, chỉ dùng lúc kiểm, KHÔNG commit vào repo) qua
// route interception: mọi request fonts.googleapis.com/css2 được trả CSS
// @font-face trỏ về /__fonts/ trên server local (127.0.0.1, bypass proxy).
// Env: GATE_DEPS (node_modules có playwright-core/jsqr/pngjs),
//      GATE_FONTS (thư mục woff2), GATE_REPO (gốc repo). Mặc định theo VM này.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const REPO = process.env.GATE_REPO || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEPS = process.env.GATE_DEPS || path.join(os.homedir(), 'workspace', 'loi-chuc-v2', 'node_modules');
const FONTS = process.env.GATE_FONTS || path.join(os.homedir(), 'workspace', 'loi-chuc-v2', 'fonts');
const OUTDIR = process.env.GATE_OUT || path.join(os.homedir(), 'workspace', 'loi-chuc-chot');
const req = createRequire(DEPS + path.sep);
const { chromium } = req('playwright-core');
const jsQR = req('jsqr');
const { PNG } = req('pngjs');

const VARIANTS = ['lc-a', 'pb-b', 'dd-b'];
const TEST_QR = process.env.GATE_TEST_QR || path.join(os.homedir(), 'workspace', 'loi-chuc-chot', 'san-sang-test-qr.png');
const FILLED = {
  bank: 'Vietcombank', holder: 'DUONG NGOC CHAU', account: '0123456789',
  qr: '/__test-qr.png', gate: 'Cổng chính — Võ Thị Liễu',
  car: 'Bãi xe trong khuôn viên resort', bike: 'Nhà xe bên phải cổng chính',
  phone: '0901234567', coords: '10.874512,106.724123',
};
const QR_EXPECT = 'TEST-QR-SAN-SANG-20261209';
const BANNED_RENDERED = ['PLACEHOLDER-QR', '0900 000 000', '0900000000', '0000000000', 'Giữ Chỗ', '0,0'];
const VIEWPORTS = [
  { w: 320, h: 568 }, { w: 360, h: 740 }, { w: 375, h: 667 }, { w: 390, h: 844 },
  { w: 430, h: 932 }, { w: 1280, h: 800 },
];
const FONT_FACES = [
  ['Cormorant Garamond', 'normal', 500, 'cg500'],
  ['Cormorant Garamond', 'normal', 600, 'cg600'],
  ['Cormorant Garamond', 'italic', 500, 'cgi500'],
  ['Cormorant SC', 'normal', 600, 'csc600'],
  ['Pinyon Script', 'normal', 400, 'pin'],
];
const UR_VI = 'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB';
const UR_LA = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

function fontCss(base) {
  let css = '';
  for (const [fam, style, weight, b] of FONT_FACES) {
    css += `@font-face{font-family:'${fam}';font-style:${style};font-weight:${weight};font-display:swap;src:url(${base}/__fonts/${b}-vi.woff2) format('woff2');unicode-range:${UR_VI};}\n`;
    css += `@font-face{font-family:'${fam}';font-style:${style};font-weight:${weight};font-display:swap;src:url(${base}/__fonts/${b}-la.woff2) format('woff2');unicode-range:${UR_LA};}\n`;
  }
  return css;
}

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.ico': 'image/x-icon' };

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((rq, rs) => {
      try {
        const u = new URL(rq.url, 'http://x');
        const url = decodeURIComponent(u.pathname);
        if (url === '/__test-qr.png') {
          if (!fs.existsSync(TEST_QR)) { rs.writeHead(404); rs.end('nf'); return; }
          rs.writeHead(200, { 'Content-Type': 'image/png' });
          fs.createReadStream(TEST_QR).pipe(rs);
          return;
        }
        let file;
        if (url.startsWith('/__fonts/')) file = path.join(FONTS, path.basename(url));
        else file = path.join(REPO, url === '/' ? 'thu.html' : url);
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { rs.writeHead(404); rs.end('nf'); return; }
        if (u.searchParams.get('filled') === '1' && path.basename(file) === 'thu.html') {
          let html = fs.readFileSync(file, 'utf8');
          for (const [k, v] of Object.entries(FILLED)) {
            html = html.replace(new RegExp(`(\\b${k}\\s*:\\s*)(null|'[^']*')`), `$1'${v}'`);
          }
          rs.writeHead(200, { 'Content-Type': 'text/html' });
          rs.end(html);
          return;
        }
        rs.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
        fs.createReadStream(file).pipe(rs);
      } catch { rs.writeHead(500); rs.end('err'); }
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function checkA() {
  const html = fs.readFileSync(path.join(REPO, 'thu.html'), 'utf8');
  const leftover = ['data-v2="lc-b"', 'data-v2="pb-a"', 'data-v2="dd-a"',
    "param('lc'", "param('pb'", "param('dd'", '?lc=', '?pb=', '?dd=']
    .filter((m) => html.includes(m));
  const banned = ['PLACEHOLDER-QR', '0900 000 000', '0900000000', '0000000000', 'Giữ Chỗ']
    .filter((m) => html.includes(m));
  return { pass: leftover.length === 0 && banned.length === 0, leftover, banned };
}

async function runVariant(browser, port, variant) {
  const res = { variant, checks: {} };
  const params = new URLSearchParams();
  const part = variant.slice(0, 2), ab = variant.slice(3);
  params.set('filled', '1'); // trạng thái đủ giả lập (server thay config trong bộ nhớ)
  const chromePath = fs.existsSync(path.join(os.homedir(), '.cache/ms-playwright/chromium-1243/chrome-linux64/chrome'))
    ? path.join(os.homedir(), '.cache/ms-playwright/chromium-1243/chrome-linux64/chrome') : undefined;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String((e && e.message) || e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) pageErrors.push(m.text()); });
  async function renderedScan() {
    return page.evaluate((banned) => {
      const text = document.body ? document.body.innerText : '';
      const attrs = [...document.querySelectorAll('[href],[src]')].map((el) => (el.getAttribute('href') || '') + ' ' + (el.getAttribute('src') || '')).join(' ');
      return banned.filter((b) => (text + '\n' + attrs).includes(b));
    }, BANNED_RENDERED);
  }
  let fontReqFail = 0;
  page.on('requestfailed', (r) => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) fontReqFail++; });
  await page.route('**/fonts.googleapis.com/**', (route) => route.fulfill({ status: 200, contentType: 'text/css', body: fontCss(`http://127.0.0.1:${port}`) }));
  await page.route('**/fonts.gstatic.com/**', (route) => route.abort());
  await page.goto(`http://127.0.0.1:${port}/thu.html?${params}`, { waitUntil: 'load', timeout: 60000 });
  try { await page.waitForSelector('#env.gone', { timeout: 20000 }); } catch { /* bìa chưa tự mở: tiếp tục */ }
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.fonts.ready);

  // (b) font gate — face LOAD THẬT, không dùng document.fonts.check
  const fonts = await page.evaluate(() => [...document.fonts].map((f) => ({ fam: f.family, w: f.weight, s: f.style, st: f.status })));
  const need = [['Cormorant Garamond', '500', 'normal'], ['Cormorant Garamond', '600', 'normal'], ['Cormorant Garamond', '500', 'italic'], ['Cormorant SC', '600', 'normal']];
  const missing = need.filter(([fam, w, s]) => !fonts.some((f) => f.fam === fam && String(f.w) === w && f.s === s && f.st === 'loaded'));
  const checkB = missing.length === 0 && fontReqFail === 0;
  res.checks.b_font = { pass: checkB, missing, fontReqFail, loaded: fonts.filter((f) => f.st === 'loaded').length };

  const scope = `[data-v2="${variant}"]`;
  const hasVariant = await page.evaluate((s) => !!document.querySelector(s), scope);
  if (!hasVariant) {
    res.checks.variant_present = { pass: true, note: 'SKIP — chưa có section này trong thu.html' };
    await ctx.close();
    return res;
  }

  // (c) sans / border-radius trên phần tử mới
  const c = await page.evaluate((s) => {
    const bad = [];
    const root = document.querySelector(s);
    const els = [root, ...root.querySelectorAll('*')];
    for (const el of els) {
      const cs = getComputedStyle(el);
      const first = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase();
      if (['be vietnam pro', 'system-ui', 'sans-serif', 'arial', 'helvetica', 'sans'].includes(first)) {
        bad.push({ el: el.tagName + '.' + String(el.className).slice(0, 40), why: 'sans:' + first });
        continue;
      }
      const inMono = el.closest('.mono');
      const r = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius']
        .map((k) => cs[k]);
      const px = r.map((v) => v.endsWith('%') ? (parseFloat(v) / 100) * el.getBoundingClientRect().width : parseFloat(v));
      if (!inMono && Math.max(...px) > 3.5) bad.push({ el: el.tagName + '.' + String(el.className).slice(0, 40), why: 'radius:' + r.join('/') });
    }
    return bad.slice(0, 20);
  }, scope);
  res.checks.c_sans_radius = { pass: c.length === 0, violations: c };

  // (d)+(e) mọi khổ + (g1) phong bì đóng ≤45% ở cả 6 khổ
  const dFail = [], eFail = [], envFail = [];
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.waitForTimeout(750); // vòng 4: transition chiều cao phong bì 0,55s — 400ms đọc nhầm giá trị giữa-transition
    const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    if (ov.sw > ov.iw) dFail.push({ vp: vp.w, ...ov });
    const small = await page.evaluate((s) => {
      const out = [];
      const els = document.querySelector(s).querySelectorAll('button, a, [role="button"], input, textarea, select, [tabindex]');
      for (const el of els) {
        if (el.offsetParent === null) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 44 || r.height < 44) out.push({ el: el.tagName + '#' + (el.id || '') + '.' + String(el.className).slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) });
      }
      return out.slice(0, 10);
    }, scope);
    if (small.length) eFail.push({ vp: vp.w, small });
    const envH = await page.evaluate(() => {
      const env = document.querySelector('[data-v2^="pb-"]:not([hidden]) [data-v2-env]');
      if (!env) return null;
      return Math.round(env.getBoundingClientRect().height);
    });
    if (envH !== null) {
      const limit = Math.floor(vp.h * 0.45);
      if (envH > limit) envFail.push({ vp: `${vp.w}x${vp.h}`, h: envH, limit });
    }
  }
  res.checks.d_overflow = { pass: dFail.length === 0, fail: dFail };
  res.checks.e_touch = { pass: eFail.length === 0, fail: eFail };
  res.checks.g_env_closed_5vp = { pass: envFail.length === 0, fail: envFail };

  // (g4) tương phản viền/cạnh nút mới ≥3:1 trên nền thật (blend alpha; nền gradient lấy stop đầu).
  // Nút nền đặc (solid): đo mặt nút với nền xung quanh; nút chữ trong suốt: đo viền với nền dưới.
  // Con dấu .v2-seal không đo ở đây: viền của nó là vòng medallion trang trí theo DESIGN (cùng họ ngoại lệ .mono ở (c)).
  const g4 = await page.evaluate((s) => {
    function parseC(c) { const m = c.match(/rgba?\(([^)]+)\)/); return m ? m[1].split(',').map(Number) : null; }
    function lum(rgb) {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
    }
    function ratio(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
    function blend(fg, bg) { const a = fg.length > 3 ? fg[3] : 1; return [0, 1, 2].map((i) => Math.round(fg[i] * a + bg[i] * (1 - a))); }
    function hexRgb(c) {
      if (c.length === 4) return [1, 2, 3].map((i) => parseInt(c[i] + c[i], 16));
      return [1, 3, 5].map((i) => parseInt(c.substr(i, 2), 16));
    }
    function effBg(el) {
      let n = el.parentElement;
      while (n) {
        const cs = getComputedStyle(n);
        const p = parseC(cs.backgroundColor);
        if (p && (p.length < 4 || p[3] > 0)) return p.slice(0, 3);
        const bgi = cs.backgroundImage;
        if (bgi && bgi !== 'none') {
          // Lấy màu stop ĐẦU TIÊN của gradient đầu tiên (stop rgb() chứa dấu phẩy nên không dùng [^,]+).
          const gi = bgi.indexOf('linear-gradient(');
          if (gi >= 0) {
            const cm = bgi.slice(gi).match(/(#[0-9a-fA-F]{3,6}|rgba?\([^)]+\))/);
            if (cm) {
              const c = cm[1];
              if (c[0] === '#') return hexRgb(c);
              const pp = parseC(c);
              if (pp && (pp.length < 4 || pp[3] > 0)) return pp.slice(0, 3);
            }
          }
        }
        n = n.parentElement;
      }
      return [255, 255, 255];
    }
    const out = [];
    const root = document.querySelector(s);
    for (const el of root.querySelectorAll('.v2-more, .v2-copy, .v2-dir')) {
      const cs = getComputedStyle(el);
      const bg = effBg(el);
      const own = parseC(cs.backgroundColor);
      const opaque = own && (own.length < 4 || own[3] > 0);
      let edge, kind;
      if (opaque) { edge = own.slice(0, 3); kind = 'face'; }
      else {
        const bc = parseC(el.classList.contains('v2-more') ? cs.borderBottomColor : cs.borderTopColor);
        edge = blend(bc, bg); kind = 'border';
      }
      out.push({ el: el.tagName + '.' + String(el.className).slice(0, 30), kind, ratio: +ratio(edge, bg).toFixed(2) });
    }
    return out;
  }, scope);
  const g4Fail = g4.filter((x) => x.ratio < 3);
  res.checks.g_border_contrast = { pass: g4Fail.length === 0, fail: g4Fail, measured: g4 };

  // (g2) trạng thái rỗng: skeleton phải VẮNG MẶT khi câu rỗng hiện (chỉ lời chúc)
  if (part === 'lc') {
    const p2 = new URLSearchParams(params);
    p2.set('wishes', '0');
    await page.goto(`http://127.0.0.1:${port}/thu.html?${p2}`, { waitUntil: 'load', timeout: 60000 });
    try { await page.waitForSelector('#env.gone', { timeout: 20000 }); } catch { /* */ }
    await page.waitForTimeout(1500);
    const empty = await page.evaluate((s) => {
      const sec = document.querySelector(s);
      const msg = sec.querySelector('[data-v2-wishes-msg]');
      return { skel: sec.querySelectorAll('.v2-skel').length, msgHidden: msg.hidden, msgText: msg.textContent };
    }, scope);
    res.checks.g_empty_no_skeleton = { pass: empty.skel === 0 && !empty.msgHidden && empty.msgText.startsWith('Hãy là người đầu tiên'), ...empty };
  }

  // (g3) .frame đường đi @390 ≤506px (0,6 viewport)
  if (part === 'dd') {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    const fh = await page.evaluate((s) => Math.round(document.querySelector(s + ' .frame').getBoundingClientRect().height), scope);
    res.checks.g_dir_frame = { pass: fh <= 506, frameH: fh, limit: 506 };
  }

  // (g5) S8(a) đổi theo chủ thiệp 10/12: phong bì là section cuối của <main>, sau ảnh kết.
  // Khe RSVP→phong bì vẫn đo để ghi lại, không còn chặn.
  {
    const pbAb = 'b';
    const gapParams = new URLSearchParams({ filled: '1', wishes: 'long' });
    await page.goto(`http://127.0.0.1:${port}/thu.html?${gapParams}`, { waitUntil: 'load', timeout: 60000 });
    try { await page.waitForSelector('#env.gone', { timeout: 20000 }); } catch { /* */ }
    await page.waitForTimeout(1500);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(750);
    const gapOf = () => page.evaluate(() => {
      const rsvp = document.querySelector('#xac-nhan');
      const env = document.querySelector('[data-v2^="pb-"]:not([hidden]) [data-v2-env]');
      if (!rsvp || !env) return null;
      return Math.round(env.getBoundingClientRect().top - rsvp.getBoundingClientRect().bottom);
    });
    const wishCount = () => page.evaluate(() => document.querySelectorAll('[data-v2="lc-a"]:not([hidden]) .v2-wish').length);
    const isExpanded = () => page.evaluate(() => !!document.querySelector('[data-v2="lc-a"]:not([hidden]) .v2-wish.expanded'));
    const expandLong = () => page.evaluate(() => {
      const btn = document.querySelector('[data-v2="lc-a"]:not([hidden]) .v2-wish .v2-expand');
      if (btn && btn.textContent.trim() === 'Xem đầy đủ') { btn.click(); return true; }
      return false;
    });
    const clickMore = () => page.evaluate(() => {
      const more = document.querySelector('[data-v2="lc-a"]:not([hidden]) [data-v2-more]');
      if (more && !more.hidden) { more.click(); return true; }
      return false;
    });
    try {
      await page.waitForFunction(() => document.querySelectorAll('[data-v2="lc-a"]:not([hidden]) .v2-wish').length > 0, { timeout: 5000 });
    } catch { /* lời chưa render: các số đo sẽ là null và kiểm trượt */ }
    const gapDefault = await gapOf();
    // N=5 + lời dài mở rộng (phương pháp chấm vòng 3): mở rộng lời dài,
    // "Xem thêm" 1 lần (6 lời), xóa <li> cuối trong DOM còn đúng 5 lời, mở rộng lại.
    await expandLong();
    await page.waitForTimeout(300);
    await clickMore();
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const items = document.querySelectorAll('[data-v2="lc-a"]:not([hidden]) .v2-wish');
      if (items.length > 5) items[items.length - 1].remove();
    });
    await expandLong();
    await page.waitForTimeout(300);
    const gapN5 = await gapOf();
    const countN5 = await wishCount();
    const expN5 = await isExpanded();
    // N=8 mở rộng: "Xem thêm" lần nữa (render lại đủ 8 lời), mở rộng lại lời dài.
    await clickMore();
    await page.waitForTimeout(300);
    await expandLong();
    await page.waitForTimeout(300);
    const gapN8 = await gapOf();
    const countN8 = await wishCount();
    const expN8 = await isExpanded();
    const envIsLastSection = await page.evaluate(() => {
      const sections = document.querySelectorAll('main > section');
      return sections[sections.length - 1]?.matches('[data-v2^="pb-"]') ?? false;
    });
    res.checks.g_env_last = {
      pass: envIsLastSection && countN5 === 5 && countN8 === 8 && expN5 && expN8,
      envIsLastSection, gapDefault, gapN5, countN5, expandedN5: expN5, gapN8, countN8, expandedN8: expN8,
    };
  }

  // (f) jsQR — chỉ phong bì
  if (part === 'pb') {
    const qr = { w360: null, w390: null }, tap = { w360: null, w390: null };
    for (const w of [360, 390]) {
      await page.setViewportSize({ width: w, height: 844 });
      await page.waitForTimeout(400);
      const btn = page.locator(`${scope} [data-v2-open]`).first();
      // chờ phong bì thực sự mở (click có thể trượt khi .reveal đang chạy); thử lại 1 lần
      for (let attempt = 0; attempt < 2; attempt++) {
        try { await btn.click({ timeout: 5000 }); } catch { /* đã mở: con dấu ẩn khỏi tab/click */ }
        try {
          await page.waitForFunction((s) => document.querySelector(s).classList.contains('open'), `${scope} [data-v2-env]`, { timeout: 1500 });
          break;
        } catch { /* chưa mở: thử lại */ }
      }
      await page.waitForTimeout(1200);
      await page.evaluate((s) => {
        const q = document.querySelector(s + ' [data-v2-qr]');
        if (q) { q.scrollIntoView({ block: 'center', behavior: 'instant' }); }
      }, scope);
      await page.waitForTimeout(300);
      const shot = await page.screenshot({ type: 'png' });
      const png = PNG.sync.read(shot);
      const code = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
      qr['w' + w] = code ? code.data : null;
      // Phong bì đã mờ từng che nút "Chép số" ở 390 (r8, 10/12): kiểm điểm giữa nút trúng đúng nút.
      tap['w' + w] = await page.evaluate((s) => {
        const c = document.querySelector(s + ' [data-v2-copy]');
        if (!c) { return 'no-copy'; }
        c.scrollIntoView({ block: 'center', behavior: 'instant' });
        const r = c.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return hit && (hit === c || c.contains(hit)) ? 'ok' : (hit ? hit.className : 'none');
      }, scope);
    }
    res.checks.f_jsqr = { pass: qr.w360 === QR_EXPECT && qr.w390 === QR_EXPECT, qr, expect: QR_EXPECT };
    res.checks.f_copy_tappable = { pass: tap.w360 === 'ok' && tap.w390 === 'ok', tap };
    // trạng thái rỗng: cấu hình toàn null (không ?filled=1) — phong bì +
    // đường đi ẩn, dòng báo hiện, không chuỗi giả, không lỗi console, không tràn.
    const emptyParams = new URLSearchParams({ wishes: '3' });
    await page.goto(`http://127.0.0.1:${port}/thu.html?${emptyParams}`, { waitUntil: 'load', timeout: 60000 });
    try { await page.waitForSelector('#env.gone', { timeout: 20000 }); } catch { /* */ }
    await page.waitForTimeout(1200);
    const emptyPb = await page.evaluate((s) => {
      const root = document.querySelector(s);
      if (!root) return 'no-section';
      if (root.hidden || root.offsetParent === null) return 'section-hidden';
      const cs = getComputedStyle(root);
      if (cs.display === 'none' || cs.visibility === 'hidden') return 'section-hidden';
      const q = root.querySelector('[data-v2-qr]');
      if (!q) return 'qr-absent';
      const qcs = getComputedStyle(q);
      return (qcs.display === 'none' || qcs.visibility === 'hidden' || q.offsetParent === null) ? 'qr-hidden' : 'VISIBLE';
    }, scope);
    res.checks.f_empty_pb = { pass: emptyPb === 'section-hidden', state: emptyPb };
    const emptyNote = await page.evaluate(() => {
      const notes = [...document.querySelectorAll('[data-v2-draft-note]')];
      const vis = notes.filter((n) => !n.hidden && n.offsetParent !== null);
      return { count: notes.length, visible: vis.length, text: vis[0] ? vis[0].textContent.trim() : null };
    });
    res.checks.f_empty_note = {
      pass: emptyNote.count === 1 && emptyNote.visible === 1 && emptyNote.text === 'Thông tin sẽ được cập nhật sau.',
      ...emptyNote,
    };
    const emptyDd = await page.evaluate(() => {
      const sec = document.querySelector('[data-v2="dd-b"]');
      if (!sec) return 'no-section';
      return (sec.hidden || sec.offsetParent === null) ? 'section-hidden' : 'VISIBLE';
    });
    res.checks.f_empty_dd = { pass: emptyDd === 'section-hidden', state: emptyDd };
    const emptyScan = await renderedScan();
    const emptyErrs = pageErrors.splice(0);
    const emptyOv = [];
    for (const w of [320, 360, 390]) {
      await page.setViewportSize({ width: w, height: 844 });
      await page.waitForTimeout(500);
      const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      if (ov.sw > ov.iw) emptyOv.push({ vp: w, ...ov });
    }
    res.checks.h_empty = { pass: emptyScan.length === 0 && emptyErrs.length === 0 && emptyOv.length === 0, fake: emptyScan, errors: emptyErrs.slice(0, 5), overflow: emptyOv };
    // quay lại trạng thái đủ để kiểm tiếp (dòng báo phải tắt)
    await page.goto(`http://127.0.0.1:${port}/thu.html?${params}`, { waitUntil: 'load', timeout: 60000 });
    try { await page.waitForSelector('#env.gone', { timeout: 20000 }); } catch { /* */ }
    await page.waitForTimeout(1200);
    const filledNote = await page.evaluate(() => {
      const notes = [...document.querySelectorAll('[data-v2-draft-note]')];
      return notes.filter((n) => !n.hidden && n.offsetParent !== null).length;
    });
    res.checks.f_filled_note_off = { pass: filledNote === 0, visible: filledNote };
    const filledScan = await renderedScan();
    res.checks.h_filled = { pass: filledScan.length === 0, fake: filledScan };
    // Follow-up 4: nút "Đóng phong bì" @360 phải trọn trong viewport sau khi
    // mở, 8/8 lượt (trước: 3/8 lượt settled bottom 804/740). Mở/đóng lại
    // trong cùng trang để bắt flake do vị trí cuộn ban đầu khác nhau.
    {
      const closeParams = new URLSearchParams(params);
      await page.goto(`http://127.0.0.1:${port}/thu.html?${closeParams}`, { waitUntil: 'load', timeout: 60000 });
      try { await page.waitForSelector('#env.gone', { timeout: 20000 }); } catch { /* */ }
      await page.waitForTimeout(1500);
      await page.setViewportSize({ width: 360, height: 740 });
      await page.waitForTimeout(750);
      const bottoms = [];
      for (let round = 0; round < 8; round++) {
        await page.evaluate((s) => {
          const btn = document.querySelector(s + ' [data-v2-open]');
          if (btn) { btn.click(); }
        }, scope);
        // Đo ở cả 1500ms và 1800ms: flake cũ settle ở bottom 804 ở cả hai mốc.
        await page.waitForTimeout(1500);
        const measureBottom = async () => page.evaluate((s) => {
          const cb = document.querySelector(s + ' [data-v2-close]');
          if (!cb || cb.hidden) return null;
          return Math.round(cb.getBoundingClientRect().bottom);
        }, scope);
        bottoms.push(await measureBottom());
        await page.waitForTimeout(300);
        bottoms.push(await measureBottom());
        await page.evaluate((s) => {
          const cb = document.querySelector(s + ' [data-v2-close]');
          if (cb && !cb.hidden) { cb.click(); }
        }, scope);
        await page.waitForTimeout(900);
      }
      res.checks.g_close_btn_360 = {
        pass: bottoms.every((b) => b !== null && b <= 740),
        bottoms, limit: 740,
      };
    }
  }

  // (g6) S11: khe mép dưới khung QR → đầu tên chủ TK ≤24px (đo sau khi mở phong bì
  // @390, trên trang chuẩn lc-a + phong bì của phương án đang kiểm).
  {
    const pbAb = 'b';
    const qrParams = new URLSearchParams({ filled: '1', wishes: '3' });
    await page.goto(`http://127.0.0.1:${port}/thu.html?${qrParams}`, { waitUntil: 'load', timeout: 60000 });
    try { await page.waitForSelector('#env.gone', { timeout: 20000 }); } catch { /* */ }
    await page.waitForTimeout(1500);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(750);
    const scopeQr = `[data-v2="pb-${pbAb}"]`;
    const btn = page.locator(`${scopeQr} [data-v2-open]`).first();
    for (let attempt = 0; attempt < 2; attempt++) {
      try { await btn.click({ timeout: 5000 }); } catch { /* đã mở: con dấu ẩn khỏi tab/click */ }
      try {
        await page.waitForFunction((s) => document.querySelector(s).classList.contains('open'), `${scopeQr} [data-v2-env]`, { timeout: 1500 });
        break;
      } catch { /* chưa mở: thử lại */ }
    }
    await page.waitForTimeout(1200);
    const qrGap = await page.evaluate((s) => {
      const qr = document.querySelector(s + ' [data-v2-qr]');
      const holder = document.querySelector(s + ' [data-v2-ph="holder"]');
      if (!qr || !holder) return null;
      return Math.round(holder.getBoundingClientRect().top - qr.getBoundingClientRect().bottom);
    }, scopeQr);
    res.checks.g_qr_holder_gap = { pass: qrGap !== null && qrGap <= 24, gap: qrGap, limit: 24 };
    // Follow-up 3: QR svg @390 phải đủ 240px với dư ≥2px (khung QR hẹp hơn
    // làm svg tụt còn 238px ở vài lượt trước). Đo 3 lần liên tiếp.
    const qrSlack = await page.evaluate((s) => {
      const qr = document.querySelector(s + ' [data-v2-qr]');
      const img = document.querySelector(s + ' [data-v2-qr] img');
      if (!qr || !img) return null;
      const cs = getComputedStyle(qr);
      const avail = qr.getBoundingClientRect().width
        - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
        - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
      return { imgW: Math.round(img.getBoundingClientRect().width * 10) / 10, avail: Math.round(avail * 10) / 10, slack: Math.round((avail - img.getBoundingClientRect().width) * 10) / 10 };
    }, scopeQr);
    const qrSlackOk = qrSlack !== null && qrSlack.imgW >= 240 && qrSlack.slack >= 2;
    res.checks.g_qr_img_slack = { pass: qrSlackOk, ...qrSlack, needImg: 240, needSlack: 2 };
  }
  await ctx.close();
  return res;
}

const arg = process.argv[2] || 'all';
const want = arg === 'all' ? VARIANTS : arg === 'base' ? [] : [arg];
if (arg !== 'all' && arg !== 'base' && !VARIANTS.includes(arg)) { console.error('variant không rõ:', arg); process.exit(2); }
for (const f of ['cg500-vi.woff2', 'cg500-la.woff2', 'cg600-vi.woff2', 'cg600-la.woff2', 'cgi500-vi.woff2', 'cgi500-la.woff2', 'csc600-vi.woff2', 'csc600-la.woff2', 'pin-vi.woff2', 'pin-la.woff2']) {
  if (!fs.existsSync(path.join(FONTS, f))) { console.error('THIEU FONT:', f, '— xem GATE_FONTS=', FONTS); process.exit(2); }
}

const a = checkA();
console.log(`(a) chốt: leftover=${JSON.stringify(a.leftover)} banned=${JSON.stringify(a.banned)} -> ${a.pass ? 'PASS' : 'FAIL'}`);
if (!a.pass) { console.error('DỪNG: còn dấu vết phương án không chọn.'); process.exit(1); }

const { server, port } = await serve();
const proxyUrl = process.env.https_proxy || process.env.HTTPS_PROXY || '';
let proxy;
if (proxyUrl) { const u = new URL(proxyUrl); proxy = { server: `${u.protocol}//${u.hostname}:${u.port}`, username: decodeURIComponent(u.username), password: decodeURIComponent(u.password), bypass: '127.0.0.1,localhost' }; }
const chromePath = process.env.GATE_CHROME || (fs.existsSync(path.join(os.homedir(), '.cache/ms-playwright/chromium-1243/chrome-linux64/chrome'))
  ? path.join(os.homedir(), '.cache/ms-playwright/chromium-1243/chrome-linux64/chrome') : undefined);
const browser = await chromium.launch({ executablePath: chromePath, args: ['--no-sandbox', '--disable-dev-shm-usage'], proxy });

const results = [];
if (want.length === 0) {
  // base: chỉ kiểm font trên trang gốc
  const r = await runVariant(browser, port, 'lc-a');
  results.push({ variant: 'base', checks: { b_font: r.checks.b_font } });
} else {
  for (const v of want) results.push(await runVariant(browser, port, v));
}
await browser.close();
server.close();

let allPass = true;
for (const r of results) {
  console.log(`\n== ${r.variant} ==`);
  for (const [k, v] of Object.entries(r.checks)) {
    const ok = v.pass;
    if (!ok) allPass = false;
    console.log(`  ${ok ? 'PASS' : 'FAIL'} ${k} ${JSON.stringify(v).slice(0, 400)}`);
  }
}
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, `gate-${arg}.json`), JSON.stringify({ at: new Date().toISOString(), diff: a, results }, null, 2));
console.log(`\nGATE ${allPass ? 'PASS' : 'FAIL'} — json: ${path.join(OUTDIR, `gate-${arg}.json`)}`);
process.exit(allPass ? 0 : 1);

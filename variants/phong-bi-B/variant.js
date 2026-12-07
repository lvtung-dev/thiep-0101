// Phong-bi B: phong bi NGANG kieu thu tay — NAP DOI: nap tren + nap
// duoi gap nhau o giua, dau sap dat dung diem gap; mo thi hai nap truot
// ra hai phia. Tam thiep mang QR "rut ra" tu trong phong bi.
// Ly do hinh dang: ngang nhu thu tay gui buu dien, khac han dang dung
// cua A (chi 1 nap tren chu V); tam thiep rut ra lam QR noi bat hon.
// Vi tri: ngay sau #xac-nhan, truoc .closing — giong A de so sanh cong bang.
(function () {
  'use strict';
  var PLACEHOLDERS = {
    bankName: 'Ngân hàng Giữ Chỗ',
    accountName: 'Tên Giữ Chỗ',
    accountNumber: '0000000000',
    qrPayload: 'PLACEHOLDER-QR'
  };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // G5: chưa có QR thật (qrPayload còn giữ chỗ) thì KHÔNG render phong bì.
  var HAS_REAL_QR = PLACEHOLDERS.qrPayload.indexOf('PLACEHOLDER') !== 0;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text !== undefined && text !== null) { n.textContent = text; }
    return n;
  }
  function drawQR(canvas, text) {
    var qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    var n = qr.getModuleCount(), quiet = 4, size = canvas.width;
    var cell = size / (n + quiet * 2);
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fbf7f0';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#2a1f19';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(Math.round((c + quiet) * cell), Math.round((r + quiet) * cell), Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
  }

  // Nâng cấp #message hiện có (chạy cả khi phong bì bị ẩn vì giữ chỗ).
  var msg = document.getElementById('message');
  if (msg) {
    msg.rows = 4;
    msg.setAttribute('enterkeyhint', 'send');
    msg.style.minHeight = '96px';
    var fixH = function () { msg.style.height = 'auto'; msg.style.height = Math.max(96, msg.scrollHeight) + 'px'; };
    msg.addEventListener('input', fixH);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fixH, { once: true });
    } else { fixH(); }
  }
  if (!HAS_REAL_QR) {
    // G5: không render khối phong bì — kiểm DOM: .pb-b/.pb-b-env absent.
    window.__pbB = { placeholders: PLACEHOLDERS, hiddenForPlaceholder: true };
    return;
  }

  var closing = document.querySelector('.closing');
  var sec = el('section', 'pb-b');
  sec.setAttribute('aria-label', 'Phong bì');

  var btn = el('button', 'pb-b-env');
  btn.type = 'button';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'pb-b-card');
  btn.setAttribute('aria-label', 'Mở phong bì');
  var body = el('div', 'pb-b-body');
  body.appendChild(el('div', 'pb-b-flap pb-b-flap-top'));
  body.appendChild(el('div', 'pb-b-flap pb-b-flap-bottom'));
  body.appendChild(el('div', 'pb-b-seal'));
  var label = el('p', 'pb-b-label', 'Một món quà nhỏ');
  label.appendChild(el('span', 'pb-b-hint', 'Chạm để mở'));
  body.appendChild(label);
  btn.appendChild(body);
  sec.appendChild(btn);

  var card = el('div', 'pb-b-card');
  card.id = 'pb-b-card';
  card.appendChild(el('p', 'pb-b-lead', 'Bạn đến dự đã là món quà.'));
  // S11: QR trước, tên NH/chủ TK ngay dưới QR (cách ≤24px), số TK nhỏ
  // (14px ≤ 0,875 × 19px cỡ tên) đặt sau tên, rồi mới nút chép.
  var qr = document.createElement('canvas');
  qr.className = 'pb-b-qr';
  qr.width = 480;
  qr.height = 480;
  qr.setAttribute('role', 'img');
  qr.setAttribute('aria-label', 'Mã QR giữ chỗ, chưa phải mã thật');
  qr.setAttribute('data-draft', 'true');
  card.appendChild(qr);
  var bank = el('p', 'pb-b-bank', PLACEHOLDERS.bankName);
  bank.setAttribute('data-draft', 'true');
  card.appendChild(bank);
  var acct = el('p', 'pb-b-acct', PLACEHOLDERS.accountName);
  acct.setAttribute('data-draft', 'true');
  card.appendChild(acct);
  var num = el('p', 'pb-b-num', PLACEHOLDERS.accountNumber);
  num.setAttribute('data-draft', 'true');
  card.appendChild(num);
  var copy = el('button', 'pb-b-copy', 'Sao chép số');
  copy.type = 'button';
  card.appendChild(copy);
  var copied = el('p', 'pb-b-copied');
  copied.setAttribute('role', 'status');
  card.appendChild(copied);
  card.appendChild(el('p', 'pb-b-howto', 'Quét mã, hoặc chép số rồi chuyển khoản.'));
  var close = el('button', 'pb-b-close', 'Đóng lại');
  close.type = 'button';
  card.appendChild(close);
  sec.appendChild(card);
  closing.parentNode.insertBefore(sec, closing);

  drawQR(qr, PLACEHOLDERS.qrPayload);

  var open = false;
  function setOpen(v) {
    open = v;
    btn.setAttribute('aria-expanded', String(v));
    if (v) {
      sec.classList.add('open');
      // S9: thẻ chỉ dùng opacity/transform (không transition max-height).
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { if (open) { sec.classList.add('card-in'); } });
      });
      // Thu gọn ô đỏ trống sau khi mở xong: chỉ giữ thẻ QR + thông tin.
      setTimeout(function () {
        if (!open) { return; }
        sec.classList.add('env-hidden');
        var r = close.getBoundingClientRect();
        if (r.bottom > window.innerHeight - 8) {
          window.scrollBy({ top: r.bottom - window.innerHeight + 16, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      }, reduceMotion ? 0 : 650);
      setTimeout(function () { if (open) { close.focus({ preventScroll: true }); } }, reduceMotion ? 0 : 650);
    } else {
      sec.classList.remove('card-in');
      sec.classList.remove('env-hidden');
      setTimeout(function () { if (!open) { sec.classList.remove('open'); } }, reduceMotion ? 0 : 350);
      btn.focus();
    }
  }
  btn.addEventListener('click', function () { setOpen(!open); });
  close.addEventListener('click', function () { setOpen(false); btn.focus(); });
  sec.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && open) { setOpen(false); btn.focus(); }
  });

  copy.addEventListener('click', function () {
    var done = function () { copied.textContent = 'Đã chép'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(PLACEHOLDERS.accountNumber).then(done, function () {
        copied.textContent = 'Không chép tự động được — chạm giữ số để chọn.';
      });
    } else {
      copied.textContent = 'Không chép tự động được — chạm giữ số để chọn.';
    }
  });
  window.__pbB = { placeholders: PLACEHOLDERS, hiddenForPlaceholder: false };
})();

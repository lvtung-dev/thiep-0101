// Phong-bi A: phong bi DUNG kieu bia thiep — nap tam giac mo xuong
// (rotateX), QR hien trong than phong bi khi mo.
// Ly do hinh dang: dung nhu thiep moi, nap tam giac la dang phong bi
// co dien, nguoi lon tuoi nhan ra ngay. Vi tri: ngay sau #xac-nhan,
// truoc .closing — khach doc xong RSVP moi gap, khong chen vao hero/bia.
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
    // G5: không render khối phong bì — kiểm DOM: .pb-a/.pb-a-env absent.
    window.__pbA = { placeholders: PLACEHOLDERS, hiddenForPlaceholder: true };
    return;
  }

  var rsvp = document.getElementById('xac-nhan');
  var closing = document.querySelector('.closing');
  var sec = el('section', 'pb-a');
  sec.setAttribute('aria-label', 'Phong bì');

  var btn = el('button', 'pb-a-env');
  btn.type = 'button';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'pb-a-card');
  btn.setAttribute('aria-label', 'Mở phong bì');
  var body = el('div', 'pb-a-body');
  body.appendChild(el('div', 'pb-a-flap'));
  body.appendChild(el('div', 'pb-a-seal'));
  var label = el('p', 'pb-a-label', 'Một món quà nhỏ');
  label.appendChild(el('span', 'pb-a-hint', 'Chạm để mở'));
  body.appendChild(label);
  btn.appendChild(body);
  sec.appendChild(btn);

  var card = el('div', 'pb-a-card');
  card.id = 'pb-a-card';
  card.appendChild(el('p', 'pb-a-lead', 'Bạn đến dự đã là món quà.'));
  // S11: QR trước, tên NH/chủ TK ngay dưới QR (cách ≤24px), số TK nhỏ
  // (14px ≤ 0,875 × 19px cỡ tên) đặt sau tên, rồi mới nút chép.
  var qr = document.createElement('canvas');
  qr.className = 'pb-a-qr';
  qr.width = 480;
  qr.height = 480;
  qr.setAttribute('role', 'img');
  qr.setAttribute('aria-label', 'Mã QR giữ chỗ, chưa phải mã thật');
  qr.setAttribute('data-draft', 'true');
  card.appendChild(qr);
  var bank = el('p', 'pb-a-bank', PLACEHOLDERS.bankName);
  bank.setAttribute('data-draft', 'true');
  card.appendChild(bank);
  var acct = el('p', 'pb-a-acct', PLACEHOLDERS.accountName);
  acct.setAttribute('data-draft', 'true');
  card.appendChild(acct);
  var num = el('p', 'pb-a-num', PLACEHOLDERS.accountNumber);
  num.setAttribute('data-draft', 'true');
  card.appendChild(num);
  var copy = el('button', 'pb-a-copy', 'Sao chép số');
  copy.type = 'button';
  card.appendChild(copy);
  var copied = el('p', 'pb-a-copied');
  copied.setAttribute('role', 'status');
  card.appendChild(copied);
  card.appendChild(el('p', 'pb-a-howto', 'Quét mã, hoặc chép số rồi chuyển khoản.'));
  var close = el('button', 'pb-a-close', 'Đóng lại');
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
  window.__pbA = { placeholders: PLACEHOLDERS, hiddenForPlaceholder: false };
})();

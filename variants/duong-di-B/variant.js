// Duong-di B: the ghim RIENG cho tung y (Cong, Xe may, O to, Goi) + ban
// do thu nho (khung dia chi + nut mo ban do, khong iframe). Ly do: khach
// chi can 1 y thi doc dung the do, khong phai quet ca doan chu; ban do
// thu nho giu bo cuc dia diem ma khong nang trang.
(function () {
  'use strict';
  var PLACEHOLDERS = {
    gateNote: 'Cổng chính, mặt đường Võ Thị Liễu',
    motoNote: 'Gửi trong sân, miễn phí',
    carNote: 'Gửi bãi ngoài, miễn phí',
    phone: '0900000000',
    gateCoords: '10.000000,106.000000',
    mapsDirUrl: 'https://www.google.com/maps/dir/?api=1&destination=10.000000,106.000000'
  };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text !== undefined && text !== null) { n.textContent = text; }
    return n;
  }
  function pin(key, text) {
    var d = el('div', 'dd-b-pin');
    d.appendChild(el('b', null, key + ': '));
    d.appendChild(el('span', null, text));
    d.setAttribute('data-draft', 'true');
    return d;
  }

  var venue = document.getElementById('dia-diem');
  var actions = venue.querySelector('.venue-actions');

  // Chỉ giữ MỘT nút chỉ đường — ẩn nút "Chỉ đường" cũ của thu.html (link
  // search theo tên địa điểm), chỉ còn nút "Mở Google Maps" mới (link dir
  // theo tọa độ cổng). Đúng cách DD-A đã làm ở vòng 2.
  var oldDir = actions ? actions.querySelector('a.btn.solid') : null;
  if (oldDir && oldDir.textContent.indexOf('Chỉ đường') !== -1) {
    oldDir.style.display = 'none';
    oldDir.setAttribute('data-hidden-by-variant', 'true');
  }

  var block = el('div', 'dd-b');
  block.setAttribute('role', 'region');
  block.setAttribute('aria-label', 'Duong di');
  var grid = el('div', 'dd-b-grid');
  grid.appendChild(pin('Cổng', 'Vào cổng chính mặt đường.'));
  grid.appendChild(pin('Xe máy', 'Gửi trong sân, miễn phí.'));
  grid.appendChild(pin('Ô tô', 'Gửi bãi ngoài, miễn phí.'));
  var callPin = el('div', 'dd-b-pin');
  callPin.appendChild(el('b', null, 'Gọi: '));
  var tel = el('a', null, PLACEHOLDERS.phone);
  tel.href = 'tel:' + PLACEHOLDERS.phone;
  tel.setAttribute('data-draft', 'true');
  var span = el('span');
  span.appendChild(tel);
  span.appendChild(document.createTextNode(' hỏi đường.'));
  callPin.appendChild(span);
  callPin.setAttribute('data-draft', 'true');
  grid.appendChild(callPin);
  block.appendChild(grid);
  actions.insertAdjacentElement('afterend', block);

  // S15: bỏ khối bản đồ thu nhỏ (tên + địa chỉ trùng với đầu khối #dia-diem
  // đã có sẵn) — đó là phần làm khối cao 544px / ~13 dòng. Nút chỉ đường
  // chuyển xuống hàng nút chung cùng "Gọi hỏi đường".
  var extra = el('div', 'dd-b-actions');
  var dir = el('a', 'btn solid', 'Mở Google Maps');
  dir.href = PLACEHOLDERS.mapsDirUrl;
  dir.target = '_blank';
  dir.rel = 'noopener';
  dir.setAttribute('data-draft', 'true');
  extra.appendChild(dir);
  var callBtn = el('a', 'btn', 'Gọi hỏi đường');
  callBtn.href = 'tel:' + PLACEHOLDERS.phone;
  callBtn.setAttribute('data-draft', 'true');
  extra.appendChild(callBtn);
  block.insertAdjacentElement('afterend', extra);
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
  window.__ddB = { placeholders: PLACEHOLDERS };
})();
